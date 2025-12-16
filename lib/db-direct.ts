
import mongoose from 'mongoose';

// Simple Mongoose Singleton for Server Components
const MONGODB_URI = process.env.MONGODB_URI!;

if (!MONGODB_URI) {
  throw new Error('Please define the MONGODB_URI environment variable inside .env');
}

let cached = (globalThis as any).mongoose;

if (!cached) {
  cached = (globalThis as any).mongoose = { conn: null, promise: null };
}

async function connectToDB() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongoose) => {
      return mongoose;
    });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}

// Re-define File Schema strictly for Reading in Server Components
// This avoids complex shared module logic between CommonJS server.js and Next.js
// We only need the fields required for the download page
const FileSchema = new mongoose.Schema({
  shortId: { type: String, unique: true, required: true },
  originalName: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  s3Key: { type: String, required: true },
  downloads: { type: Number, default: 0 },
  uploadedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, index: true },
  embed: {
    title: String,
    description: String,
    color: String
  }
});

// Prevent model overwrite error in dev hot reloading
export const FileModel = mongoose.models.File || mongoose.model('File', FileSchema);

export { connectToDB };
