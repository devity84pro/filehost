
/**
 * Voltzy Backend - Next.js Custom Server
 * 
 * Features:
 * - Next.js Rendering for Frontend
 * - Streaming Uploads to B2 (10GB+)
 * - MongoDB Metadata Storage
 * - Real-time Analytics Logging
 * - Admin Dashboard & Dynamic Whitelist
 * - Automatic Expiration & Garbage Collection
 * - HIGH SCALE ARCHITECTURE: In-Memory Buffering for Stats
 */

require('dotenv').config();
const express = require('express');
const next = require('next');
const mongoose = require('mongoose');
const { S3Client, GetObjectCommand, HeadObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { Upload } = require('@aws-sdk/lib-storage');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const crypto = require('crypto');
const Busboy = require('busboy');
const axios = require('axios');
const path = require('path');

// --- Configuration ---
const dev = process.env.NODE_ENV !== 'production';
const nextApp = next({ dev });
const handle = nextApp.getRequestHandler();
const PORT = process.env.PORT || 3000;

// The Super Admin Email - Sourced from .env
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;

if (!ADMIN_EMAIL) {
  console.warn("⚠️ WARNING: ADMIN_EMAIL is not set in .env. Super Admin features may be inaccessible.");
}

// --- MongoDB Schemas ---
const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  apiKey: { type: String, required: true, unique: true },
  role: { type: String, enum: ['user', 'staff', 'superadmin'], default: 'user' },
  username: { type: String },
  contactMethod: { type: String },
  description: { type: String },
  createdAt: { type: Date, default: Date.now }
});

const WhitelistSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  addedAt: { type: Date, default: Date.now }
});

const ApplicationSchema = new mongoose.Schema({
  email: { type: String, required: true },
  description: String,
  contactMethod: String,
  username: String,
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

const FileSchema = new mongoose.Schema({
  ownerEmail: { type: String, required: true, index: true }, // Linked to User
  shortId: { type: String, unique: true, required: true },
  originalName: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  s3Key: { type: String, required: true },
  downloads: { type: Number, default: 0 },
  uploadedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, index: true }, // Can be null (Unlimited) or Date
  // Embed Spoofing Metadata
  embed: {
    title: String,
    description: String,
    color: String
  }
});

const UsageLogSchema = new mongoose.Schema({
  ownerEmail: { type: String, required: true, index: true },
  date: { type: Date, required: true }, 
  requests: { type: Number, default: 0 },
  bandwidthBytes: { type: Number, default: 0 },
});
UsageLogSchema.index({ ownerEmail: 1, date: 1 }, { unique: true });

// Global Configuration Schema
const SystemConfigSchema = new mongoose.Schema({
    maxFileSizeGB: { type: Number, default: 10 },
    maxTotalStorageGB: { type: Number, default: 20 }, // Default 20GB Cap
    retentionDays: { type: Number, default: 30 },
    singleton: { type: Boolean, default: true, unique: true } // Ensures only one doc
});

// Prevent overwrite during hot reload
const User = mongoose.models.User || mongoose.model('User', UserSchema);
const Whitelist = mongoose.models.Whitelist || mongoose.model('Whitelist', WhitelistSchema);
const Application = mongoose.models.Application || mongoose.model('Application', ApplicationSchema);
const FileModel = mongoose.models.File || mongoose.model('File', FileSchema);
const UsageLog = mongoose.models.UsageLog || mongoose.model('UsageLog', UsageLogSchema);
const SystemConfig = mongoose.models.SystemConfig || mongoose.model('SystemConfig', SystemConfigSchema);

// --- B2 Client Setup ---
let b2Endpoint = process.env.B2_ENDPOINT;
if (b2Endpoint && !b2Endpoint.startsWith('http')) {
  b2Endpoint = `https://${b2Endpoint}`;
}

const s3 = new S3Client({
  endpoint: b2Endpoint,
  region: process.env.B2_REGION,
  credentials: {
    accessKeyId: process.env.B2_KEY_ID,
    secretAccessKey: process.env.B2_APPLICATION_KEY,
  },
});

// --- HIGH SCALE BUFFERING SYSTEM ---
let downloadBuffer = {}; // { shortId: count }
let bandwidthBuffer = {}; // { email: bytes }
let requestBuffer = {}; // { email: count }

const flushStatsToDB = async () => {
    // 1. Flush Downloads to FileModel
    const downloadsToUpdate = { ...downloadBuffer };
    downloadBuffer = {}; // Reset immediately
    
    if (Object.keys(downloadsToUpdate).length > 0) {
        const ops = Object.keys(downloadsToUpdate).map(shortId => ({
            updateOne: {
                filter: { shortId },
                update: { $inc: { downloads: downloadsToUpdate[shortId] } }
            }
        }));
        
        try {
            await FileModel.bulkWrite(ops, { ordered: false });
        } catch(e) { console.error("Buffer Flush Error (Files):", e.message); }
    }

    // 2. Flush Bandwidth/Requests to UsageLogs
    const bwToUpdate = { ...bandwidthBuffer };
    const reqToUpdate = { ...requestBuffer };
    bandwidthBuffer = {};
    requestBuffer = {};

    const users = new Set([...Object.keys(bwToUpdate), ...Object.keys(reqToUpdate)]);
    if (users.size > 0) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const ops = Array.from(users).map(email => ({
            updateOne: {
                filter: { ownerEmail: email, date: today },
                update: { 
                    $inc: { 
                        bandwidthBytes: bwToUpdate[email] || 0,
                        requests: reqToUpdate[email] || 0
                    } 
                },
                upsert: true
            }
        }));

        try {
            await UsageLog.bulkWrite(ops, { ordered: false });
        } catch(e) { console.error("Buffer Flush Error (Usage):", e.message); }
    }
};


// --- GARBAGE COLLECTOR (Cleanup Expired Files) ---
const cleanupExpiredFiles = async () => {
    try {
        const now = new Date();
        
        // Only find files that HAVE an expiresAt date AND that date is in the past
        const expiredFiles = await FileModel.find({ 
            expiresAt: { $exists: true, $ne: null, $lt: now } 
        }).limit(50); // Process in batches
        
        if (expiredFiles.length > 0) {
            console.log(`🗑️  GC: Found ${expiredFiles.length} expired files. Cleaning up...`);
            
            for (const file of expiredFiles) {
                try {
                    // 1. Delete from S3/B2
                    await s3.send(new DeleteObjectCommand({
                        Bucket: process.env.B2_BUCKET_NAME,
                        Key: file.s3Key
                    }));
                    // 2. Delete from DB
                    await FileModel.deleteOne({ _id: file._id });
                    console.log(`   - Deleted ${file.shortId} (${file.originalName})`);
                } catch (err) {
                    console.error(`   ! Failed to delete ${file.shortId}:`, err.message);
                }
            }
        }
    } catch (err) {
        console.error("GC Error:", err);
    }
};

// --- HELPER: CHECK GLOBAL STORAGE CAP ---
const checkGlobalStorageLimit = async (config) => {
    const limitBytes = config.maxTotalStorageGB * 1024 * 1024 * 1024;
    
    // Aggregate sum of all file sizes
    const result = await FileModel.aggregate([
        { $group: { _id: null, totalSize: { $sum: "$size" } } }
    ]);
    
    const currentTotal = result.length > 0 ? result[0].totalSize : 0;
    
    if (currentTotal >= limitBytes) {
        throw new Error(`System Storage Full (${(currentTotal/1024/1024/1024).toFixed(1)}GB / ${config.maxTotalStorageGB}GB). Please contact admin.`);
    }
};

nextApp.prepare().then(async () => {
  const app = express();
  
  // Important for correct IP logging behind Cloudflare/Render
  app.set('trust proxy', 1);

  // --- Middleware ---
  app.use((req, res, next) => {
    // Skip JSON parsing for upload route to let Busboy handle the stream
    if (req.path === '/api/files/upload') {
      next();
    } else {
      express.json()(req, res, next);
    }
  });

  const requireAuth = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing API Key' });
    }
    const apiKey = authHeader.split(' ')[1];
    const user = await User.findOne({ apiKey });
    if (!user) {
      return res.status(401).json({ error: 'Invalid API Key' });
    }
    req.user = user;
    next();
  };

  // Allows access to Dashboard data (Staff + SuperAdmin)
  const requireAdmin = async (req, res, next) => {
    await requireAuth(req, res, async () => {
      if (req.user.role !== 'staff' && req.user.role !== 'superadmin') {
        return res.status(403).json({ error: 'Admin access required' });
      }
      next();
    });
  };

  // Allows access to critical functions (System Config, Role Management) (SuperAdmin ONLY)
  const requireSuperAdmin = async (req, res, next) => {
    await requireAuth(req, res, async () => {
        if (req.user.role !== 'superadmin') {
            return res.status(403).json({ error: 'Super Admin access required' });
        }
        next();
    });
  };

  // --- Helpers ---
  const generateId = () => crypto.randomBytes(3).toString('hex');
  const generateApiKey = () => 'vz_' + crypto.randomBytes(24).toString('hex');
  // Dynamic Config Helper
  const getConfig = async () => {
      let config = await SystemConfig.findOne({ singleton: true });
      if (!config) {
          config = new SystemConfig({ singleton: true, maxFileSizeGB: 10, maxTotalStorageGB: 20, retentionDays: 30 });
          await config.save();
      }
      return config;
  };

  // --- API Routes ---

  // 1. Auth: Login
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) return res.status(400).json({ error: 'Email required' });

      const emailLower = email.toLowerCase();
      const isSuperAdminEmail = ADMIN_EMAIL && emailLower === ADMIN_EMAIL.toLowerCase();
      
      // Check Whitelist OR Admin
      const isWhitelisted = await Whitelist.findOne({ email: emailLower });

      if (!isWhitelisted && !isSuperAdminEmail) {
        return res.status(403).json({ error: 'Access denied. Invite only.' });
      }

      let user = await User.findOne({ email: emailLower });
      if (!user) {
        user = new User({ 
            email: emailLower, 
            apiKey: generateApiKey(),
            role: isSuperAdminEmail ? 'superadmin' : 'user'
        });
        await user.save();
      } else if (isSuperAdminEmail && user.role !== 'superadmin') {
          // Auto-promote hardcoded admin if database is out of sync
          user.role = 'superadmin';
          await user.save();
      }

      res.json({ email: user.email, apiKey: user.apiKey, isAdmin: user.role !== 'user', role: user.role });
    } catch (err) {
      console.error('Login Error:', err);
      res.status(500).json({ error: 'Login failed' });
    }
  });

  // 1.5 Auth: Apply
  app.post('/api/auth/apply', async (req, res) => {
    console.log('Apply', req.body);
    try {
      const { email, description, contactMethod, username } = req.body;
      const existingApp = await Application.findOne({ email, status: 'pending' });
      if (existingApp) return res.status(400).json({ error: 'Application already pending' });

      await Application.create({ email, description, contactMethod, username });
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Application failed' });
    }
  });

  app.post('/api/auth/key/rotate', requireAuth, async (req, res) => {
    try {
      const newKey = generateApiKey();
      req.user.apiKey = newKey;
      await req.user.save();
      res.json({ apiKey: newKey });
    } catch (err) {
      res.status(500).json({ error: 'Failed to rotate key' });
    }
  });

  // --- SYSTEM CONFIG ROUTES ---

  app.get('/api/config', async (req, res) => {
      try {
          const config = await getConfig();
          res.json({ 
              maxFileSizeGB: config.maxFileSizeGB, 
              maxTotalStorageGB: config.maxTotalStorageGB,
              retentionDays: config.retentionDays 
          });
      } catch (err) {
          res.status(500).json({ error: 'Failed to fetch config' });
      }
  });

  app.post('/api/admin/config', requireSuperAdmin, async (req, res) => {
      try {
          const { maxFileSizeGB, maxTotalStorageGB, retentionDays } = req.body;
          if (maxFileSizeGB < 1 || retentionDays < 1) {
              return res.status(400).json({ error: 'Values must be positive' });
          }
          const config = await getConfig();
          config.maxFileSizeGB = maxFileSizeGB;
          config.maxTotalStorageGB = maxTotalStorageGB || 20;
          config.retentionDays = retentionDays;
          await config.save();
          res.json({ 
              maxFileSizeGB: config.maxFileSizeGB, 
              maxTotalStorageGB: config.maxTotalStorageGB,
              retentionDays: config.retentionDays 
          });
      } catch (err) {
          res.status(500).json({ error: 'Failed to update config' });
      }
  });

  // --- ADMIN ROUTES ---

  // Get Admin Dashboard Data
  app.get('/api/admin/users', requireAdmin, async (req, res) => {
    try {
        const [users, applications] = await Promise.all([
            User.find({}).select('email createdAt role username contactMethod description').sort({ createdAt: -1 }),
            Application.find({}).sort({ createdAt: -1 })
        ]);
        
        // Combine users and applications data
        const usersData = users.map(user => ({
            email: user.email,
            contactMethod: user.contactMethod || '-',
            username: user.username || '-',
            state: user.role === 'superadmin' ? 'superadmin' : user.role === 'staff' ? 'staff' : 'active',
            description: user.description || '-',
            joinDate: user.createdAt ? user.createdAt.toISOString() : new Date().toISOString()
        }));
        
        const applicationsData = applications.map(app => ({
            email: app.email,
            contactMethod: app.contactMethod || '-',
            username: app.username || '-',
            state: app.status || 'pending',
            description: app.description || '-',
            joinDate: app.createdAt ? app.createdAt.toISOString() : new Date().toISOString(),
            applicationId: app._id.toString()
        }));
        
        // Merge and deduplicate by email (prioritize user data over application)
        const combined = [...usersData];
        applicationsData.forEach(app => {
            const existing = combined.findIndex(u => u.email === app.email);
            if (existing === -1) {
                combined.push(app);
            } else {
                // Merge application data into existing user entry
                if (app.contactMethod !== '-') {
                    combined[existing].contactMethod = app.contactMethod;
                }
                if (app.username !== '-') {
                    combined[existing].username = app.username;
                }
                if (app.description !== '-') {
                    combined[existing].description = app.description;
                }
                if (app.state === 'pending' || app.state === 'rejected') {
                    combined[existing].state = app.state;
                }
                // Include applicationId if it exists
                if (app.applicationId) {
                    combined[existing].applicationId = app.applicationId;
                }
            }
        });
        
        res.json({ users: combined });
    } catch (err) {
        console.error('Users data failed:', err);
        res.status(500).json({ error: 'Failed to fetch users data' });
    }
  });

  app.get('/api/admin/data', requireAdmin, async (req, res) => {
    try {
        const [users, files, applications, whitelist, logs] = await Promise.all([
            User.find({}),
            FileModel.find({}),
            Application.find({ status: 'pending' }).sort({ createdAt: -1 }),
            Whitelist.find({}),
            UsageLog.find({})
        ]);

        const totalBandwidth = logs.reduce((acc, l) => acc + l.bandwidthBytes, 0);
        const totalStorage = files.reduce((acc, f) => acc + f.size, 0);

        res.json({
            stats: {
                totalUsers: users.length,
                totalFiles: files.length,
                totalBandwidth,
                totalStorage
            },
            applications,
            users: users.map(u => ({ email: u.email, createdAt: u.createdAt, role: u.role })),
            whitelist: whitelist.map(w => w.email)
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Admin data failed' });
    }
  });

  // Approve Application
  app.post('/api/admin/approve', requireAdmin, async (req, res) => {
      try {
          const { applicationId } = req.body;
          const application = await Application.findById(applicationId);
          if (!application) return res.status(404).json({ error: 'Not found' });

          const emailLower = application.email.toLowerCase();

          // Add to whitelist
          await Whitelist.findOneAndUpdate({ email: emailLower }, { email: emailLower }, { upsert: true });

          // Create or update User with application data
          const existingUser = await User.findOne({ email: emailLower });
          if (!existingUser) {
              await User.create({ 
                  email: emailLower, 
                  apiKey: generateApiKey(), 
                  role: 'user',
                  username: application.username,
                  contactMethod: application.contactMethod,
                  description: application.description
              });
          } else {
              // Update existing user with application data if not already set
              if (application.username && !existingUser.username) {
                  existingUser.username = application.username;
              }
              if (application.contactMethod && !existingUser.contactMethod) {
                  existingUser.contactMethod = application.contactMethod;
              }
              if (application.description && !existingUser.description) {
                  existingUser.description = application.description;
              }
              await existingUser.save();
          }

          // Delete the application from applications collection
          await Application.findByIdAndDelete(applicationId);

          res.json({ success: true });
      } catch (err) {
          console.error('Approval failed:', err);
          res.status(500).json({ error: 'Approval failed' });
      }
  });

  // Reject Application
  app.post('/api/admin/reject', requireAdmin, async (req, res) => {
    try {
        const { applicationId } = req.body;
        await Application.findByIdAndUpdate(applicationId, { status: 'rejected' });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Rejection failed' });
    }
  });

  // Invite & Update Role (Admin can invite users/staff)
  app.post('/api/admin/invite', requireAdmin, async (req, res) => {
      try {
          const { email, role } = req.body;
          if (!email) return res.status(400).json({ error: 'Email required' });

          const emailLower = email.toLowerCase();

          // Restrict role creation: Only SuperAdmin can create Staff/SuperAdmin
          if (role !== 'user' && req.user.role !== 'superadmin') {
              return res.status(403).json({ error: 'Only Super Admin can appoint staff' });
          }

          await Whitelist.findOneAndUpdate({ email: emailLower }, { email: emailLower }, { upsert: true });

          const user = await User.findOne({ email: emailLower });
          if (user) {
              // Update existing user role
              if (req.user.role === 'superadmin') {
                user.role = role || 'user';
                await user.save();
              }
          } else {
              // Create new user
              await User.create({ 
                  email: emailLower, 
                  apiKey: generateApiKey(), 
                  role: role || 'user' 
              });
          }

          res.json({ success: true });
      } catch (err) {
          res.status(500).json({ error: 'Invite failed' });
      }
  });

  // Update Role Endpoint (Strict SuperAdmin Only)
  app.post('/api/admin/role', requireSuperAdmin, async (req, res) => {
    try {
        const { email, role } = req.body;
        if (!email || !role) return res.status(400).json({ error: 'Missing fields' });

        if (email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
            return res.status(400).json({ error: 'Cannot modify system owner' });
        }

        const user = await User.findOne({ email: email.toLowerCase() });
        if (!user) return res.status(404).json({ error: 'User not found' });

        user.role = role;
        await user.save();
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Role update failed' });
    }
  });

  // --- FILE ROUTES ---

  app.post('/api/files/upload', requireAuth, async (req, res) => {
    try {
        const config = await getConfig();
        
        // 1. SAFETY CHECK: Check Global Storage Limit before processing
        await checkGlobalStorageLimit(config);

        const maxSizeBytes = config.maxFileSizeGB * 1024 * 1024 * 1024;

        const busboy = new Busboy({ 
            headers: req.headers,
            limits: { fileSize: maxSizeBytes } 
        });
        let uploadPromise = null;
        let fileData = {};
        let fileTooLarge = false;
        
        // Store metadata fields
        const embedMetadata = {
            title: null,
            description: null,
            color: null
        };

        busboy.on('field', (fieldname, val) => {
            if (fieldname === 'embedTitle') embedMetadata.title = val;
            if (fieldname === 'embedDesc') embedMetadata.description = val;
            if (fieldname === 'embedColor') embedMetadata.color = val;
        });

        busboy.on('file', (fieldname, fileStream, info) => {
          const shortId = generateId();
          const s3Key = `${shortId}/${info.filename}`;
          fileData = { shortId, originalName: info.filename, mimeType: info.mimeType, s3Key };

          // OPTIMIZATION: Increased queueSize and partSize for faster uploads
          const parallelUpload = new Upload({
            client: s3,
            params: { Bucket: process.env.B2_BUCKET_NAME, Key: s3Key, Body: fileStream, ContentType: info.mimeType },
            queueSize: 8, // Increased concurrency (default 4)
            partSize: 1024 * 1024 * 50, // 50MB chunks (default 5MB)
          });

          // Handle stream limit error
          fileStream.on('limit', () => {
              fileTooLarge = true;
          });

          uploadPromise = parallelUpload.done();
        });

        busboy.on('finish', async () => {
          if (fileTooLarge) return res.status(400).json({ error: `File exceeds limit of ${config.maxFileSizeGB}GB` });
          if (!uploadPromise) return res.status(400).json({ error: 'No file uploaded' });
          
          try {
            await uploadPromise;
            const headParams = { Bucket: process.env.B2_BUCKET_NAME, Key: fileData.s3Key };
            const meta = await s3.send(new HeadObjectCommand(headParams)); 
            
            if (meta.ContentLength > maxSizeBytes) {
                 return res.status(400).json({ error: `File exceeds limit of ${config.maxFileSizeGB}GB` });
            }

            // --- RETENTION LOGIC ---
            // If user is Staff or SuperAdmin: UNLIMITED RETENTION (expiresAt = null)
            // If user is Regular User: 30 Day Retention
            const isBackstage = req.user.role === 'staff' || req.user.role === 'superadmin';
            const expiresAt = isBackstage 
                ? null 
                : new Date(Date.now() + config.retentionDays * 24 * 60 * 60 * 1000);

            const newFile = new FileModel({
              ownerEmail: req.user.email,
              shortId: fileData.shortId,
              originalName: fileData.originalName,
              mimeType: fileData.mimeType,
              size: meta.ContentLength || 0,
              s3Key: fileData.s3Key,
              expiresAt: expiresAt, // Updated Logic
              embed: embedMetadata
            });
            await newFile.save();
            res.json({
              success: true,
              file: {
                id: newFile.shortId,
                url: `https://${req.get('host')}/d/${newFile.shortId}`,
                name: newFile.originalName,
                size: newFile.size,
                uploadedAt: newFile.uploadedAt,
                downloads: 0,
                embed: newFile.embed
              }
            });
          } catch (err) {
            console.error('Upload Error:', err);
            res.status(500).json({ error: 'Upload failed' });
          }
        });
        req.pipe(busboy);
    } catch (e) {
        res.status(500).json({ error: e.message || "Init failed" });
    }
  });

  app.post('/api/files/pull', requireAuth, async (req, res) => {
    try {
      const config = await getConfig();
      
      // 1. SAFETY CHECK: Check Global Storage Limit
      await checkGlobalStorageLimit(config);

      const maxSizeBytes = config.maxFileSizeGB * 1024 * 1024 * 1024;
      
      const { url, embedTitle, embedDesc, embedColor } = req.body;

      const shortId = generateId();
      const headRes = await axios.head(url);
      
      const contentLength = parseInt(headRes.headers['content-length'] || 0);
      if (contentLength > maxSizeBytes) {
          return res.status(400).json({ error: `File exceeds limit of ${config.maxFileSizeGB}GB` });
      }

      let filename = path.basename(url.split('?')[0]);
      if (!filename || filename.length > 100) filename = `file-${shortId}`;
      if (!filename.includes('.')) filename += '.bin';
      const s3Key = `${shortId}/${filename}`;
      const contentType = headRes.headers['content-type'] || 'application/octet-stream';

      const response = await axios({ method: 'get', url: url, responseType: 'stream' });
      // OPTIMIZATION: Increased queueSize and partSize for faster remote pulls
      const parallelUpload = new Upload({
        client: s3,
        params: { Bucket: process.env.B2_BUCKET_NAME, Key: s3Key, Body: response.data, ContentType: contentType },
        queueSize: 8,
        partSize: 1024 * 1024 * 50
      });
      await parallelUpload.done();

      // --- RETENTION LOGIC ---
      const isBackstage = req.user.role === 'staff' || req.user.role === 'superadmin';
      const expiresAt = isBackstage 
          ? null 
          : new Date(Date.now() + config.retentionDays * 24 * 60 * 60 * 1000);

      const newFile = new FileModel({
        ownerEmail: req.user.email,
        shortId,
        originalName: filename,
        mimeType: contentType,
        size: contentLength, 
        s3Key,
        expiresAt: expiresAt, // Updated Logic
        embed: { title: embedTitle, description: embedDesc, color: embedColor }
      });
      await newFile.save();
      res.json({
          success: true,
          file: {
              id: shortId,
              name: filename,
              size: contentLength,
              uploadedAt: newFile.uploadedAt,
              downloads: 0,
              embed: newFile.embed
          }
      });
    } catch (err) {
      res.status(500).json({ error: err.message || 'Pull failed' });
    }
  });

  app.get('/api/files', requireAuth, async (req, res) => {
    try {
      const files = await FileModel.find({ ownerEmail: req.user.email })
        .sort({ uploadedAt: -1 })
        .select('shortId originalName size downloads uploadedAt mimeType expiresAt embed');
      const mappedFiles = files.map(f => ({
        id: f.shortId,
        name: f.originalName,
        size: f.size,
        downloads: f.dowloads,
        uploadedAt: f.uplnoadedAt,
        expiresAt: f.expiresAt,
        mimeType: f.mimeType,
        url: `https://${req.get('host')}/d/${f.shortId}`,
        embed: f.embed
      }));
      res.json({ files: mappedFiles });
    } catch (err) {
      res.status(500).json({ error: 'Failed to list files' });
    }
  });

  app.get('/api/file/:id', async (req, res) => {
    try {
      const file = await FileModel.findOne({ shortId: req.params.id });
      if (!file) return res.status(404).json({ error: 'File not found' });
      
      // Enforce Expiration (Only if expiresAt is set)
      if (file.expiresAt && new Date() > file.expiresAt) {
          return res.status(410).json({ error: 'File expired' });
      }

      res.json({
        id: file.shortId,
        name: file.originalName,
        size: file.size,
        downloads: file.downloads,
        uploadedAt: file.uploadedAt,
        expiresAt: file.expiresAt || 'Never', // UI Friendly
        mimeType: file.mimeType,
        url: `https://${req.get('host')}/d/${file.shortId}`,
        embed: file.embed
      });
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  });

  app.get('/api/analytics', requireAuth, async (req, res) => {
    try {
        const last30Days = new Date();
        last30Days.setDate(last30Days.getDate() - 30);
        const logs = await UsageLog.find({ ownerEmail: req.user.email, date: { $gte: last30Days } }).sort({ date: 1 });
        const totalBandwidth = logs.reduce((acc, log) => acc + log.bandwidthBytes, 0);
        const totalRequests = logs.reduce((acc, log) => acc + log.requests, 0);
        const files = await FileModel.find({ ownerEmail: req.user.email }).select('size');
        const totalStorage = files.reduce((acc, f) => acc + f.size, 0);

        res.json({
            chartData: logs.map(log => ({
                date: log.date.toISOString().split('T')[0],
                requests: log.requests,
                bandwidth: parseFloat((log.bandwidthBytes / (1024 * 1024)).toFixed(2))
            })),
            totals: { bandwidth: totalBandwidth, requests: totalRequests, storage: totalStorage }
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch analytics' });
    }
  });

  app.get('/api/download/:id', async (req, res) => {
    try {
      const file = await FileModel.findOne({ shortId: req.params.id });
      if (!file) return res.status(404).json({ error: 'File not found' });

      // Enforce Expiration (Only if expiresAt is set)
      if (file.expiresAt && new Date() > file.expiresAt) {
          return res.status(410).json({ error: 'File has expired and is no longer available.' });
      }

      // 1B VISIT OPTIMIZATION:
      // Do not write to DB synchronously. Update In-Memory Buffer.
      downloadBuffer[file.shortId] = (downloadBuffer[file.shortId] || 0) + 1;
      
      // Buffer Usage Log
      bandwidthBuffer[file.ownerEmail] = (bandwidthBuffer[file.ownerEmail] || 0) + file.size;
      requestBuffer[file.ownerEmail] = (requestBuffer[file.ownerEmail] || 0) + 1;

      // Get Signed URL
      const command = new GetObjectCommand({ Bucket: process.env.B2_BUCKET_NAME, Key: file.s3Key });
      const url = await getSignedUrl(s3, command, { expiresIn: 3600 });
      
      // Instant Redirect
      res.redirect(url);
    } catch (err) {
      res.status(500).json({ error: 'Download failed' });
    }
  });

  app.get('/api/file/:id/view', async (req, res) => {
    try {
      const file = await FileModel.findOne({ shortId: req.params.id });
      if (!file) return res.status(404).json({ error: 'File not found' });
      
      // Enforce Expiration (Only if expiresAt is set)
      if (file.expiresAt && new Date() > file.expiresAt) {
          return res.status(410).json({ error: 'File expired' });
      }

      const command = new GetObjectCommand({ Bucket: process.env.B2_BUCKET_NAME, Key: file.s3Key });
      const url = await getSignedUrl(s3, command, { expiresIn: 3600 });
      res.redirect(url);
    } catch (err) {
      res.status(500).json({ error: 'Preview failed' });
    }
  });

  app.all('*', (req, res) => handle(req, res));

  // Initialize DB & Start
  mongoose.connect(process.env.MONGODB_URI)
    .then(async () => {
      console.log('Connected to MongoDB');
      
      // Init GC
      setInterval(cleanupExpiredFiles, 60 * 60 * 1000); // Run every hour
      cleanupExpiredFiles(); // Run on startup

      // Init High-Performance Stat Flusher (Runs every 10 seconds)
      setInterval(flushStatsToDB, 10000);

      app.listen(PORT, () => console.log(`Voltzy Server running on port ${PORT}`));
    })
    .catch(err => {
      console.error('MongoDB error:', err);
      process.exit(1);
    });
});
