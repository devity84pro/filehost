
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { FileMetadata, UploadProgress, User, AdminData, AnalyticsData, SystemConfig, Role, EmbedMetadata, UserTableData } from '../types';
import { MAX_FILE_SIZE_BYTES } from '../constants';
import { formatBytes, formatDate } from '../services/utils';
import { Button } from './Button';
import { api } from '../services/api';
import { Menu, Transition } from '@headlessui/react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import dynamic from 'next/dynamic';
import { ThemeToggler } from './ThemeToggler';
import { 
    EllipsisVerticalIcon, 
    ArrowDownTrayIcon,
    FolderIcon,
    Cog6ToothIcon,
    ChartBarIcon,
    ShieldCheckIcon,
    CheckIcon,
    XMarkIcon,
    ServerStackIcon,
    UserGroupIcon,
    CommandLineIcon,
    ArrowUpTrayIcon,
    CloudArrowUpIcon,
    SparklesIcon,
    EyeIcon,
    ShieldExclamationIcon,
    ArrowRightIcon,
    LinkIcon,
    ClipboardDocumentCheckIcon
} from '@heroicons/react/20/solid';
import { Fragment } from 'react';
import { Logo } from './Logo';

// LAZY LOAD HEAVY CHARTING LIB
const AnalyticsChart = dynamic(() => import('./AnalyticsChart'), {
  loading: () => <div className="h-64 flex items-center justify-center text-neutral-600 font-mono text-xs">LOADING CHART ENGINE...</div>
});

interface DashboardProps {
  user: User;
  onUserUpdate: (user: User) => void;
}

type Tab = 'users' | 'files' | 'analytics' | 'settings' | 'docs' | 'admin';

const FileIcon = ({ file }: { file: FileMetadata }) => {
  const { mimeType, name, id } = file;

  if (mimeType.startsWith('image/')) {
    return (
      <img 
        src={`/api/file/${id}/view`} 
        alt={name} 
        loading="lazy"
        className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-300" 
      />
    );
  }

  // Icons based on File Type
  let iconPath = "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"; // Default file
  
  return (
    <div className="w-full h-full flex items-center justify-center bg-neutral-100 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 transition-colors duration-200">
      <svg className="w-5 h-5 text-neutral-600 dark:text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={iconPath} />
      </svg>
    </div>
  );
};

// Animation Variants
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05
    }
  }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { type: "tween", ease: [0.25, 0.1, 0.25, 1.0], duration: 0.3 } }
};

const tabContentVariants: Variants = {
  hidden: { opacity: 0, y: 5, filter: 'blur(4px)' },
  visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1.0] } },
  exit: { opacity: 0, y: -5, filter: 'blur(4px)', transition: { duration: 0.2 } }
};

const CodeBlock = ({ label, code }: { label: string, code: string }) => (
    <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-bold text-neutral-500 uppercase">{label}</span>
            <button 
                onClick={() => navigator.clipboard.writeText(code)}
                className="text-[10px] text-primary-500 hover:text-primary-400 transition-colors font-mono"
            >
                COPY
            </button>
        </div>
        <div className="bg-neutral-950 border border-neutral-800 p-3 rounded-md overflow-x-auto">
            <pre className="text-xs font-mono text-neutral-300 whitespace-pre-wrap break-all">{code}</pre>
        </div>
    </div>
);

// --- DROP ZONE COMPONENT ---
const DropZone = ({ 
    active, 
    onRemoteClick, 
    onFileClick,
    fileCount = 0 
}: { 
    active: boolean; 
    onRemoteClick: () => void; 
    onFileClick: () => void;
    fileCount?: number 
}) => {
    return (
        <div className={`relative w-full h-full min-h-[600px] flex flex-col items-center justify-center rounded-3xl transition-all duration-300 ${active ? 'bg-white/90 dark:bg-black/90 border-[3px] border-dashed border-primary-600 backdrop-blur-md' : 'bg-transparent border-0'}`}>
            
            {/* Active Drag Overlay Markers */}
            {active && (
                <>
                    <div className="absolute top-0 left-0 w-8 h-8 border-t-[3px] border-l-[3px] rounded-tl-xl m-4 border-primary-500"></div>
                    <div className="absolute top-0 right-0 w-8 h-8 border-t-[3px] border-r-[3px] rounded-tr-xl m-4 border-primary-500"></div>
                    <div className="absolute bottom-0 left-0 w-8 h-8 border-b-[3px] border-l-[3px] rounded-bl-xl m-4 border-primary-500"></div>
                    <div className="absolute bottom-0 right-0 w-8 h-8 border-b-[3px] border-r-[3px] rounded-br-xl m-4 border-primary-500"></div>
                </>
            )}

            <motion.div 
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex flex-col items-center z-10 p-8 max-w-2xl text-center"
            >
                {/* LOGO: Static, Large, Centered */}
                <div className="mb-8">
                     <Logo className="w-20 h-20 md:w-24 md:h-24 opacity-100" />
                </div>

                {/* HEADING: Matches Rootz Typography */}
                <h2 className="text-3xl md:text-5xl font-bold text-neutral-900 dark:text-white mb-8 tracking-tight leading-tight">
                    {active ? (
                        <span className="text-primary-400">Release to upload</span>
                    ) : (
                        "Fast, secure and effortless file sharing."
                    )}
                </h2>
                
                {/* FILE COUNT INDICATOR */}
                {active && fileCount > 0 && (
                     <div className="bg-primary-950/50 border border-primary-900/50 rounded-full px-4 py-1 mb-8 flex items-center gap-2">
                         <FolderIcon className="w-4 h-4 text-primary-400" />
                         <span className="text-primary-200 text-sm font-medium">{fileCount} items detected</span>
                     </div>
                )}
                
                {/* ACTION BUTTONS: Matches Rootz Layout */}
                {!active && (
                    <div className="flex flex-row gap-4 mb-12">
                        <button 
                            onClick={onRemoteClick} 
                            className="inline-flex items-center justify-center gap-2 whitespace-nowrap px-3 transition-all duration-300 disabled:pointer-events-none disabled:opacity-50 cursor-pointer focus:outline-none focus:ring-0 bg-neutral-200 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700 text-black dark:text-white font-medium text-sm focus:shadow-none active:scale-95 rounded-xl py-2.5 min-w-[140px]"
                        >
                            Remote Upload
                        </button>
                        <button 
                            onClick={onFileClick} 
                            className="inline-flex items-center justify-center gap-2 whitespace-nowrap px-3 transition-all duration-300 disabled:pointer-events-none disabled:opacity-50 cursor-pointer focus:outline-none focus:ring-0 bg-neutral-800 dark:bg-neutral-200 hover:bg-neutral-900 dark:hover:bg-neutral-300 text-white dark:text-black font-medium text-sm focus:shadow-none active:scale-95 rounded-xl py-2.5 min-w-[140px]"
                        >
                            Upload File
                        </button>
                    </div>
                )}

                {/* FOOTER TEXT */}
                {!active && (
                    <div className="space-y-1">
                        <p className="text-neutral-600 dark:text-neutral-500 text-sm">
                            Built by creators, for creators. Shaped by user feedback.
                        </p>
                        <a href="/docs" className="text-neutral-600 dark:text-neutral-500 hover:text-neutral-900 dark:hover:text-white text-sm flex items-center justify-center gap-1 transition-colors">
                            Read the FAQ <ArrowRightIcon className="w-3 h-3" />
                        </a>
                    </div>
                )}
            </motion.div>
        </div>
    );
};

export const Dashboard: React.FC<DashboardProps> = ({ user, onUserUpdate }) => {
  const [activeTab, setActiveTab] = useState<Tab>((user.role === 'staff' || user.role === 'superadmin') ? 'users' : 'files');
  const [files, setFiles] = useState<FileMetadata[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [adminData, setAdminData] = useState<AdminData | null>(null);
  const [usersData, setUsersData] = useState<{ users: UserTableData[] } | null>(null);
  const [processingApplication, setProcessingApplication] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
  const [showPullInput, setShowPullInput] = useState(false);
  const [pullUrl, setPullUrl] = useState('');
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Role>('user');
  
  // Embed Spoofing State
  const [showEmbedSettings, setShowEmbedSettings] = useState(false);
  const [embedMeta, setEmbedMeta] = useState<EmbedMetadata>({ title: '', description: '', color: '#3b82f6' });

  // Drag and Drop State
  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);
  
  // Settings State
  const [keyHidden, setKeyHidden] = useState(true);
  const [isRotating, setIsRotating] = useState(false);

  // System Config State
  const [systemConfig, setSystemConfig] = useState<SystemConfig>({ maxFileSizeGB: 10, maxTotalStorageGB: 20, retentionDays: 30 });
  const [configLoading, setConfigLoading] = useState(false);

  // Copy Feedback State
  const [justCopied, setJustCopied] = useState<string | null>(null);
  
  const handleApproveApplication = async (applicationId: string) => {
    if (!applicationId) return;
    setProcessingApplication(applicationId);
    try {
      await api.approveApplication(applicationId, user.apiKey);
      setNotification({ message: 'Application approved successfully', type: 'success' });
      // Refresh users data
      const data = await api.fetchUsersData(user.apiKey);
      setUsersData(data);
    } catch (error) {
      setNotification({ message: 'Failed to approve application', type: 'error' });
    } finally {
      setProcessingApplication(null);
    }
  };

  const handleRejectApplication = async (applicationId: string) => {
    if (!applicationId) return;
    setProcessingApplication(applicationId);
    try {
      await api.rejectApplication(applicationId, user.apiKey);
      setNotification({ message: 'Application rejected', type: 'success' });
      // Refresh users data
      const data = await api.fetchUsersData(user.apiKey);
      setUsersData(data);
    } catch (error) {
      setNotification({ message: 'Failed to reject application', type: 'error' });
    } finally {
      setProcessingApplication(null);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
        try {
            // Always fetch config first so we know file limits
            const config = await api.fetchSystemConfig(user.apiKey);
            setSystemConfig(config);

            const fetchedFiles = await api.listFiles(user.apiKey);
            setFiles(fetchedFiles);
            
            if (activeTab === 'users' && (user.role === 'staff' || user.role === 'superadmin')) {
                const data = await api.fetchUsersData(user.apiKey);
                setUsersData(data);
            }

            if (activeTab === 'analytics') {
                const fetchedAnalytics = await api.fetchAnalytics(user.apiKey);
                setAnalytics(fetchedAnalytics);
            }

            if (activeTab === 'admin' && (user.role === 'staff' || user.role === 'superadmin')) {
                 const data = await api.fetchAdminData(user.apiKey);
                 setAdminData(data);
            }
        } catch(e) {
            console.error("Init failed", e);
        }
    };
    fetchData();
  }, [user.apiKey, activeTab, user.role]);

  const showNotification = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  }, []);

  const processFile = useCallback(async (file: File) => {
    // Use dynamic limit
    const limitBytes = systemConfig.maxFileSizeGB * 1024 * 1024 * 1024;

    if (file.size > limitBytes) {
      showNotification(`File exceeds ${systemConfig.maxFileSizeGB}GB limit.`, 'error');
      return;
    }

    setIsUploading(true);
    setUploadProgress({
      fileName: file.name,
      progress: 0,
      status: 'uploading'
    });

    try {
        const newFile = await api.uploadFile(file, user.apiKey, embedMeta, (progress) => {
            setUploadProgress(prev => prev ? { ...prev, progress } : null);
        });
        
        setFiles(prev => [newFile, ...prev]);
        showNotification('File uploaded successfully');
        // Reset embed meta after upload
        setEmbedMeta({ title: '', description: '', color: '#3b82f6' });
    } catch (err: any) {
        showNotification(err.message || 'Upload failed', 'error');
        console.error(err);
    } finally {
        setIsUploading(false);
        setUploadProgress(null);
    }
  }, [systemConfig, user.apiKey, embedMeta, showNotification]);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    await processFile(file);
    event.target.value = '';
  };

  // --- GLOBAL DRAG LISTENERS ---
  useEffect(() => {
      const handleDragEnter = (e: DragEvent) => {
          e.preventDefault();
          e.stopPropagation();
          dragCounter.current += 1;
          if (e.dataTransfer && e.dataTransfer.items && e.dataTransfer.items.length > 0) {
              setIsDragging(true);
          }
      };

      const handleDragLeave = (e: DragEvent) => {
          e.preventDefault();
          e.stopPropagation();
          dragCounter.current -= 1;
          if (dragCounter.current <= 0) {
              setIsDragging(false);
              dragCounter.current = 0;
          }
      };

      const handleDragOver = (e: DragEvent) => {
          e.preventDefault();
          e.stopPropagation();
      };

      const handleDrop = async (e: DragEvent) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
          dragCounter.current = 0;

          if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
              const file = e.dataTransfer.files[0];
              await processFile(file);
              e.dataTransfer.clearData();
          }
      };

      window.addEventListener('dragenter', handleDragEnter);
      window.addEventListener('dragleave', handleDragLeave);
      window.addEventListener('dragover', handleDragOver);
      window.addEventListener('drop', handleDrop);

      return () => {
          window.removeEventListener('dragenter', handleDragEnter);
          window.removeEventListener('dragleave', handleDragLeave);
          window.removeEventListener('dragover', handleDragOver);
          window.removeEventListener('drop', handleDrop);
      };
  }, [processFile]);

  const handleApiPull = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pullUrl) return;

    showNotification(`Pulling...`);
    setShowPullInput(false);
    
    try {
        const newFile = await api.pullFile(pullUrl, user.apiKey, embedMeta);
        setFiles(prev => [newFile, ...prev]);
        showNotification('Pulled successfully');
        setPullUrl('');
        setEmbedMeta({ title: '', description: '', color: '#3b82f6' });
    } catch (err: any) {
        showNotification(err.message || 'Failed to pull file', 'error');
    }
  };

  const handleRotateKey = async () => {
    if (!confirm('Are you sure? This will invalidate your current API key immediately.')) return;
    
    setIsRotating(true);
    try {
        const newKey = await api.rotateKey(user.apiKey);
        onUserUpdate({ ...user, apiKey: newKey });
        showNotification('Key rotated');
    } catch (e) {
        showNotification('Failed to rotate key', 'error');
    } finally {
        setIsRotating(false);
    }
  };

  const handleApprove = async (id: string) => {
      if (!adminData) return;
      try {
          await api.approveApplication(id, user.apiKey);
          setAdminData({
              ...adminData,
              applications: adminData.applications.filter(a => a._id !== id)
          });
          showNotification('Approved');
      } catch (e) { showNotification('Failed', 'error'); }
  };

  const handleReject = async (id: string) => {
      if (!adminData) return;
      try {
          await api.rejectApplication(id, user.apiKey);
          setAdminData({
              ...adminData,
              applications: adminData.applications.filter(a => a._id !== id)
          });
          showNotification('Rejected');
      } catch (e) { showNotification('Failed', 'error'); }
  };

  const handleManualInvite = async (e: React.FormEvent) => {
      e.preventDefault();
      try {
          await api.manualInvite(inviteEmail, inviteRole, user.apiKey);
          showNotification(`Invited ${inviteEmail} as ${inviteRole.toUpperCase()}`);
          setInviteEmail('');
          const data = await api.fetchAdminData(user.apiKey);
          if (data) setAdminData(data);
      } catch (e) { showNotification('Invite failed', 'error'); }
  };

  const handleConfigSave = async (e: React.FormEvent) => {
      e.preventDefault();
      
      const confirmed = window.confirm(
          "WARNING: Changing these settings affects the ENTIRE system immediately.\n\n" +
          "• File Size Limit: All new uploads will be restricted to this size.\n" +
          "• Total Cap: Uploads will STOP if total storage exceeds this.\n" +
          "• Retention: New files will expire after this period.\n\n" +
          "Are you absolutely sure you want to proceed?"
      );

      if (!confirmed) return;

      setConfigLoading(true);
      try {
          const newConfig = await api.updateSystemConfig(systemConfig, user.apiKey);
          setSystemConfig(newConfig);
          showNotification('System configuration updated successfully');
      } catch (err) {
          showNotification('Failed to update config', 'error');
      } finally {
          setConfigLoading(false);
      }
  };
  
  const handlePromote = async (email: string, newRole: Role) => {
      const confirmMsg = newRole === 'superadmin' 
        ? `Make ${email} a Super Admin? They will have full control over the system.`
        : `Change ${email} role to ${newRole}?`;
        
      if (!confirm(confirmMsg)) return;
      
      try {
          await api.updateUserRole(email, newRole, user.apiKey);
          showNotification(`User updated to ${newRole}`);
           const data = await api.fetchAdminData(user.apiKey);
           if (data) setAdminData(data);
      } catch(e) {
          showNotification('Failed to update role', 'error');
      }
  };

  const copyToClipboard = (text: string, id?: string) => {
    navigator.clipboard.writeText(text);
    if (id) {
        setJustCopied(id);
        setTimeout(() => setJustCopied(null), 2000);
    } else {
        showNotification('Copied');
    }
  };

  return (
    <div className="flex flex-col md:flex-row min-h-[calc(100vh-64px)] bg-white dark:bg-black relative">
      {/* --- DRAG OVERLAY --- */}
      <AnimatePresence>
        {isDragging && (
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                // UPDATED: z-[100] to cover the Sticky Header (z-50)
                className="fixed inset-0 z-[100] bg-white/80 dark:bg-black/80 backdrop-blur-md flex items-center justify-center p-8 md:p-16"
            >
                <div className="w-full max-w-6xl h-full">
                    <DropZone 
                        active={true} 
                        onRemoteClick={() => {}} 
                        onFileClick={() => {}} 
                        fileCount={1}
                    />
                </div>
            </motion.div>
        )}
      </AnimatePresence>
      
      {/* Sidebar */}
      <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-black flex flex-col pt-6 z-20">
         <div className="px-6 mb-8 hidden md:block">
            <Logo className="w-8 h-8 opacity-80" />
         </div>
         <nav className="flex-1 px-4 space-y-1 flex md:flex-col overflow-x-auto md:overflow-visible">
            {(user.role === 'staff' || user.role === 'superadmin') && (
                <button 
                    onClick={() => setActiveTab('users')}
                    className={`relative flex items-center gap-3 px-3 py-2 text-sm font-bold tracking-tight rounded-md transition-colors w-full text-left ${activeTab === 'users' ? 'text-primary-500' : 'text-neutral-600 dark:text-neutral-500 hover:text-neutral-900 dark:hover:text-white'}`}
                >
                    {activeTab === 'users' && (
                        <motion.div 
                            layoutId="sidebar-active"
                            className="absolute inset-0 bg-primary-900/10 border border-primary-900/30 rounded-md"
                            transition={{ type: "spring", bounce: 0.1, duration: 0.4 }}
                        />
                    )}
                    <span className="relative z-10 flex items-center gap-3">
                        <UserGroupIcon className="w-4 h-4" />
                        Users
                    </span>
                </button>
            )}
            {['files', 'analytics', 'settings', 'docs'].map((tab) => (
                <button 
                    key={tab}
                    onClick={() => setActiveTab(tab as Tab)}
                    className={`relative flex items-center gap-3 px-3 py-2 text-sm font-bold tracking-tight rounded-md transition-colors w-full text-left ${activeTab === tab ? 'text-primary-500' : 'text-neutral-600 dark:text-neutral-500 hover:text-neutral-900 dark:hover:text-white'}`}
                >
                    {activeTab === tab && (
                        <motion.div 
                            layoutId="sidebar-active"
                            className="absolute inset-0 bg-primary-900/10 border border-primary-900/30 rounded-md"
                            transition={{ type: "spring", bounce: 0.1, duration: 0.4 }}
                        />
                    )}
                    <span className="relative z-10 flex items-center gap-3">
                        {tab === 'files' && <FolderIcon className="w-4 h-4" />}
                        {tab === 'analytics' && <ChartBarIcon className="w-4 h-4" />}
                        {tab === 'settings' && <Cog6ToothIcon className="w-4 h-4" />}
                        {tab === 'docs' && <CommandLineIcon className="w-4 h-4" />}
                        {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </span>
                </button>
            ))}
            {(user.role === 'staff' || user.role === 'superadmin') && (
                <button 
                    onClick={() => setActiveTab('admin')}
                    className={`relative flex items-center gap-3 px-3 py-2 text-sm font-bold tracking-tight rounded-md transition-colors w-full text-left mt-6 ${activeTab === 'admin' ? 'text-amber-500' : 'text-neutral-600 dark:text-neutral-500 hover:text-amber-600 dark:hover:text-amber-500'}`}
                >
                    {activeTab === 'admin' && (
                         <motion.div 
                            layoutId="sidebar-active"
                            className="absolute inset-0 bg-amber-950/20 border border-amber-900/30 rounded-md"
                            transition={{ type: "spring", bounce: 0.1, duration: 0.4 }}
                        />
                    )}
                    <span className="relative z-10 flex items-center gap-3">
                        <ShieldCheckIcon className="w-4 h-4" />
                        Admin
                    </span>
                </button>
            )}
         </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 relative">
        
        {/* Notification Toast */}
        <AnimatePresence>
            {notification && (
                <motion.div 
                    initial={{ opacity: 0, y: -20, filter: 'blur(5px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, y: -20, filter: 'blur(5px)' }}
                    className={`fixed top-4 right-4 z-50 px-4 py-2 rounded-md border text-sm font-mono shadow-2xl ${
                        notification.type === 'error' ? 'bg-red-100 dark:bg-red-950 border-red-300 dark:border-red-800 text-red-700 dark:text-red-200' : 'bg-primary-100 dark:bg-primary-950 border-primary-300 dark:border-primary-900 text-primary-900 dark:text-white'
                    }`}
                >
                    {notification.message}
                </motion.div>
            )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
            {activeTab === 'users' && (user.role === 'staff' || user.role === 'superadmin') && usersData && (
                <motion.div
                    variants={tabContentVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="h-full"
                >
                    <div className="p-6">
                        <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-6">Users & Applications</h2>
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse">
                                <thead>
                                    <tr className="border-b border-neutral-300 dark:border-neutral-800">
                                        <th className="text-left py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">Email</th>
                                        <th className="text-left py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">Contact Method</th>
                                        <th className="text-left py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">Username</th>
                                        <th className="text-left py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">State</th>
                                        <th className="text-left py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">Description</th>
                                        <th className="text-left py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">Join Date</th>
                                        <th className="text-left py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {usersData.users.map((userData, index) => (
                                        <tr 
                                            key={`${userData.email}-${index}`}
                                            className="border-b border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors"
                                        >
                                            <td className="py-3 px-4 text-sm text-neutral-900 dark:text-white font-mono">{userData.email}</td>
                                            <td className="py-3 px-4 text-sm text-neutral-600 dark:text-neutral-400">{userData.contactMethod || '-'}</td>
                                            <td className="py-3 px-4 text-sm text-neutral-600 dark:text-neutral-400">{userData.username || '-'}</td>
                                            <td className="py-3 px-4 text-sm">
                                                <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                                                    userData.state === 'active' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' :
                                                    userData.state === 'approved' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400' :
                                                    userData.state === 'pending' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400' :
                                                    'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                                                }`}>
                                                    {userData.state.charAt(0).toUpperCase() + userData.state.slice(1)}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 text-sm text-neutral-600 dark:text-neutral-400 max-w-xs truncate" title={userData.description || ''}>
                                                {userData.description || '-'}
                                            </td>
                                            <td className="py-3 px-4 text-sm text-neutral-600 dark:text-neutral-400">
                                                {userData.joinDate ? formatDate(new Date(userData.joinDate).toISOString()) : '-'}
                                            </td>
                                            <td className="py-3 px-4 text-sm">
                                                {userData.state === 'pending' && userData.applicationId && (
                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            onClick={() => handleApproveApplication(userData.applicationId!)}
                                                            disabled={processingApplication === userData.applicationId}
                                                            className="px-3 py-1.5 text-xs font-medium text-white bg-green-600 hover:bg-green-700 dark:bg-green-500 dark:hover:bg-green-600 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                                                        >
                                                            <CheckIcon className="w-3 h-3" />
                                                            {processingApplication === userData.applicationId ? 'Processing...' : 'Approve'}
                                                        </button>
                                                        <button
                                                            onClick={() => handleRejectApplication(userData.applicationId!)}
                                                            disabled={processingApplication === userData.applicationId}
                                                            className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                                                        >
                                                            <XMarkIcon className="w-3 h-3" />
                                                            {processingApplication === userData.applicationId ? 'Processing...' : 'Reject'}
                                                        </button>
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </motion.div>
            )}
            {activeTab === 'files' && (
                <motion.div 
                    key="files"
                    variants={tabContentVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="max-w-6xl mx-auto h-full"
                >
                    {/* Header Action Toolbar (Hidden if empty state) */}
                    {files.length > 0 && (
                        <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4 mb-8">
                            <div>
                                <h1 className="text-xl font-bold text-neutral-900 dark:text-white tracking-tight">Your Files</h1>
                                <p className="text-neutral-600 dark:text-neutral-500 text-xs font-mono mt-1">
                                    MAX UPLOAD: {systemConfig.maxFileSizeGB}GB • RETENTION: {systemConfig.retentionDays} DAYS
                                </p>
                            </div>
                            
                            <div className="flex flex-col sm:flex-row gap-2 w-full xl:w-auto">
                                <Button 
                                    variant="secondary" 
                                    onClick={() => setShowEmbedSettings(!showEmbedSettings)}
                                    className={`border border-neutral-300 dark:border-neutral-800 ${showEmbedSettings ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-900 dark:text-white' : ''}`}
                                >
                                    <SparklesIcon className="w-4 h-4 mr-2" />
                                    Embed Spoofer
                                </Button>
                                
                                {showPullInput ? (
                                    <motion.form 
                                        initial={{ opacity: 0, width: 0 }} 
                                        animate={{ opacity: 1, width: "auto" }}
                                        onSubmit={handleApiPull} 
                                        className="flex gap-2 w-full sm:w-96"
                                    >
                                        <input 
                                            type="url" 
                                            required
                                            autoFocus
                                            placeholder="https://..."
                                            className="bg-white dark:bg-black border border-neutral-300 dark:border-neutral-700 rounded-md px-3 py-2 text-sm text-neutral-900 dark:text-white w-full focus:outline-none focus:border-neutral-900 dark:focus:border-white font-mono transition-colors"
                                            value={pullUrl}
                                            onChange={(e) => setPullUrl(e.target.value)}
                                        />
                                        <Button type="submit" className="whitespace-nowrap">Pull</Button>
                                        <button 
                                            type="button"
                                            onClick={() => setShowPullInput(false)}
                                            className="text-neutral-600 dark:text-neutral-500 hover:text-neutral-900 dark:hover:text-white px-2 transition-colors"
                                        >
                                            ✕
                                        </button>
                                    </motion.form>
                                ) : (
                                    <>
                                        <Button variant="secondary" onClick={() => setShowPullInput(true)}>
                                            URL Upload
                                        </Button>
                                        <Button 
                                            onClick={() => document.getElementById('file-upload')?.click()}
                                            disabled={isUploading}
                                        >
                                            {isUploading ? 'Uploading...' : 'Upload File'}
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>
                    )}

                    {/* EMBED SPOOFER PANEL */}
                    <AnimatePresence>
                        {showEmbedSettings && (
                            <motion.div 
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden mb-6"
                            >
                                <div className="bg-neutral-100 dark:bg-neutral-900/30 border border-neutral-300 dark:border-neutral-800 rounded-lg p-6">
                                    <div className="flex items-center gap-2 mb-4">
                                        <SparklesIcon className="w-5 h-5 text-primary-500" />
                                        <h3 className="text-neutral-900 dark:text-white text-sm font-bold">Embed Spoofer / Chameleon</h3>
                                        <span className="text-[10px] bg-primary-900/30 text-primary-400 px-2 py-0.5 rounded border border-primary-900/50">STEALTH MODE</span>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-4">
                                            <div>
                                                <label className="text-[10px] font-mono text-neutral-600 dark:text-neutral-500 uppercase">Fake Title</label>
                                                <input 
                                                    type="text" 
                                                    placeholder="e.g. Nitro Gift"
                                                    value={embedMeta.title || ''}
                                                    onChange={(e) => setEmbedMeta({...embedMeta, title: e.target.value})}
                                                    className="w-full bg-white dark:bg-black border border-neutral-300 dark:border-neutral-800 rounded px-3 py-2 text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-primary-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="text-[10px] font-mono text-neutral-600 dark:text-neutral-500 uppercase">Fake Description</label>
                                                <input 
                                                    type="text" 
                                                    placeholder="e.g. Expires in 24 hours"
                                                    value={embedMeta.description || ''}
                                                    onChange={(e) => setEmbedMeta({...embedMeta, description: e.target.value})}
                                                    className="w-full bg-white dark:bg-black border border-neutral-300 dark:border-neutral-800 rounded px-3 py-2 text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-primary-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="text-[10px] font-mono text-neutral-600 dark:text-neutral-500 uppercase">Embed Color</label>
                                                <div className="flex gap-2">
                                                    <input 
                                                        type="color" 
                                                        value={embedMeta.color || '#3b82f6'}
                                                        onChange={(e) => setEmbedMeta({...embedMeta, color: e.target.value})}
                                                        className="h-9 w-12 bg-white dark:bg-black border border-neutral-300 dark:border-neutral-800 rounded cursor-pointer"
                                                    />
                                                    <input 
                                                        type="text" 
                                                        value={embedMeta.color || '#3b82f6'}
                                                        onChange={(e) => setEmbedMeta({...embedMeta, color: e.target.value})}
                                                        className="flex-1 bg-white dark:bg-black border border-neutral-300 dark:border-neutral-800 rounded px-3 py-2 text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-primary-500 font-mono"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                        
                                        {/* PREVIEW */}
                                        <div className="bg-[#313338] rounded p-4 border border-[#1e1f22]">
                                            <div className="flex gap-3">
                                                <div className="w-1 rounded-full shrink-0" style={{ backgroundColor: embedMeta.color || '#3b82f6' }}></div>
                                                <div>
                                                    <div className="flex items-center gap-1 mb-1">
                                                        <span className="text-[10px] text-neutral-400 font-bold uppercase">BOT</span>
                                                        <span className="text-xs text-white font-medium">System</span>
                                                        <span className="text-[10px] text-neutral-400">Today at 12:00 PM</span>
                                                    </div>
                                                    <div className="bg-[#2b2d31] p-3 rounded border-l-4 border-l-transparent relative max-w-sm" style={{ borderLeftColor: embedMeta.color || '#3b82f6' }}>
                                                        <h4 className="text-sm font-bold text-white mb-1">{embedMeta.title || 'FileName.exe'}</h4>
                                                        <p className="text-xs text-neutral-300">{embedMeta.description || '10.5 MB'}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Hidden Input for Click Upload */}
                    <input 
                        type="file" 
                        id="file-upload" 
                        className="hidden" 
                        onChange={handleFileUpload}
                        disabled={isUploading}
                    />

                    {/* Progress */}
                    {isUploading && uploadProgress && (
                        <motion.div 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="mb-8 border border-neutral-800 rounded-md p-4"
                        >
                            <div className="flex justify-between text-xs mb-2 text-neutral-400 font-mono">
                                <span>UPLOADING: {uploadProgress.fileName.toUpperCase()}</span>
                                <span>{Math.round(uploadProgress.progress)}%</span>
                            </div>
                            <div className="w-full bg-neutral-200 dark:bg-neutral-900 h-1 overflow-hidden">
                                <motion.div 
                                    className="bg-primary-500 h-full"
                                    initial={{ width: 0 }}
                                    animate={{ width: `${uploadProgress.progress}%` }}
                                    transition={{ ease: "linear" }}
                                />
                            </div>
                        </motion.div>
                    )}

                    {/* --- MAIN CONTENT AREA --- */}
                    {files.length === 0 ? (
                        /* EMPTY STATE: Show Massive Drop Zone (Rootz Landing Style) */
                        <div className="h-[calc(100vh-200px)] flex flex-col justify-center">
                            <DropZone 
                                active={false} 
                                onRemoteClick={() => setShowPullInput(true)} 
                                onFileClick={() => document.getElementById('file-upload')?.click()} 
                            />
                             {/* Floating Pull Input for Empty State */}
                             {showPullInput && (
                                <motion.div 
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="fixed inset-0 z-50 bg-white/80 dark:bg-black/80 flex items-center justify-center p-4"
                                >
                                    <div className="bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 p-6 rounded-2xl w-full max-w-lg">
                                        <h3 className="text-neutral-900 dark:text-white font-bold mb-4">Remote Upload</h3>
                                        <form onSubmit={handleApiPull} className="flex gap-2">
                                            <input 
                                                type="url" 
                                                required
                                                autoFocus
                                                placeholder="https://example.com/file.zip"
                                                className="flex-1 bg-white dark:bg-black border border-neutral-300 dark:border-neutral-800 rounded-md px-4 py-3 text-neutral-900 dark:text-white focus:outline-none focus:border-primary-500 font-mono text-sm"
                                                value={pullUrl}
                                                onChange={(e) => setPullUrl(e.target.value)}
                                            />
                                            <Button type="submit">Pull</Button>
                                        </form>
                                        <button onClick={() => setShowPullInput(false)} className="mt-4 text-xs text-neutral-600 dark:text-neutral-500 hover:text-neutral-900 dark:hover:text-white">Cancel</button>
                                    </div>
                                </motion.div>
                            )}
                        </div>
                    ) : (
                        /* FILE TABLE */
                        <div className="border border-neutral-300 dark:border-neutral-800 rounded-md overflow-hidden bg-white dark:bg-black">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-neutral-100 dark:bg-neutral-950 border-b border-neutral-300 dark:border-neutral-800 text-neutral-600 dark:text-neutral-500 font-mono text-xs uppercase">
                                <tr>
                                    <th className="px-4 py-3 font-normal">Name</th>
                                    <th className="px-4 py-3 font-normal w-32">Size</th>
                                    <th className="px-4 py-3 font-normal w-24">Hits</th>
                                    <th className="px-4 py-3 font-normal w-32">Date</th>
                                    <th className="px-4 py-3 font-normal w-32 text-right">Actions</th>
                                </tr>
                                </thead>
                                <motion.tbody 
                                    variants={containerVariants}
                                    initial="hidden"
                                    animate="show"
                                    className="divide-y divide-neutral-800"
                                >
                                {files.map((file) => (
                                    <motion.tr 
                                        key={file.id} 
                                        variants={itemVariants}
                                        className="hover:bg-neutral-100 dark:hover:bg-neutral-900/40 transition-colors group"
                                    >
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-sm overflow-hidden border border-neutral-300 dark:border-neutral-800 relative">
                                            <FileIcon file={file} />
                                            {file.embed && (
                                                <div className="absolute top-0 right-0 w-2 h-2 bg-primary-500 rounded-full border border-white dark:border-black" title="Embed Spoofed"></div>
                                            )}
                                        </div>
                                        <span className="text-neutral-700 dark:text-neutral-300 font-medium truncate max-w-[300px] group-hover:text-neutral-900 dark:group-hover:text-white transition-colors">{file.name}</span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-neutral-600 dark:text-neutral-500 font-mono text-xs">{formatBytes(file.size)}</td>
                                    <td className="px-4 py-3 text-neutral-600 dark:text-neutral-500 font-mono text-xs">{file.downloads}</td>
                                    <td className="px-4 py-3 text-neutral-600 dark:text-neutral-500 text-xs">{formatDate(file.uploadedAt)}</td>
                                    <td className="px-4 py-3 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <button 
                                                onClick={() => copyToClipboard(file.url, file.id)}
                                                className={`flex items-center justify-center p-2 rounded transition-all duration-200 ${justCopied === file.id ? 'bg-green-100 dark:bg-green-950/30 text-green-600 dark:text-green-400' : 'text-neutral-600 dark:text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-200 dark:hover:bg-neutral-800'}`}
                                                title="Copy Link"
                                            >
                                                {justCopied === file.id ? <CheckIcon className="w-4 h-4" /> : <LinkIcon className="w-4 h-4" />}
                                            </button>
                                            
                                            <Menu as="div" className="relative inline-block text-left">
                                                <Menu.Button className="flex items-center justify-center p-2 text-neutral-600 dark:text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors rounded hover:bg-neutral-200 dark:hover:bg-neutral-800">
                                                    <EllipsisVerticalIcon className="w-4 h-4" aria-hidden="true" />
                                                </Menu.Button>
                                                <Transition
                                                    as={Fragment}
                                                    enter="transition ease-out duration-100"
                                                    enterFrom="transform opacity-0 scale-95"
                                                    enterTo="transform opacity-100 scale-100"
                                                    leave="transition ease-in duration-75"
                                                    leaveFrom="transform opacity-100 scale-100"
                                                    leaveTo="transform opacity-0 scale-95"
                                                >
                                                    <Menu.Items className="absolute right-0 mt-2 w-48 bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 shadow-xl focus:outline-none z-50 rounded-sm">
                                                        <Menu.Item>
                                                            {({ active }) => (
                                                                <a
                                                                    href={`/d/${file.id}`}
                                                                    target="_blank"
                                                                    className={`block px-4 py-2 text-sm ${active ? 'bg-neutral-100 dark:bg-neutral-900 text-neutral-900 dark:text-white' : 'text-neutral-600 dark:text-neutral-400'}`}
                                                                >
                                                                    View / Download
                                                                </a>
                                                            )}
                                                        </Menu.Item>
                                                        <Menu.Item>
                                                            {({ active }) => (
                                                                <button
                                                                    onClick={() => {
                                                                        setFiles(prev => prev.filter(f => f.id !== file.id));
                                                                        showNotification('File deleted');
                                                                    }}
                                                                    className={`block w-full text-left px-4 py-2 text-sm ${active ? 'bg-red-950 text-red-400' : 'text-red-500'}`}
                                                                >
                                                                    Delete
                                                                </button>
                                                            )}
                                                        </Menu.Item>
                                                    </Menu.Items>
                                                </Transition>
                                            </Menu>
                                        </div>
                                    </td>
                                    </motion.tr>
                                ))}
                                </motion.tbody>
                            </table>
                        </div>
                    )}
                </motion.div>
            )}

            {/* --- SETTINGS, DOCS, ADMIN TABS REMAIN UNCHANGED BUT INCLUDED IN FILE CONTENT --- */}
            
            {activeTab === 'settings' && (
                 <motion.div 
                    key="settings"
                    variants={tabContentVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="max-w-4xl mx-auto"
                >
                    <div className="mb-8 border-b border-neutral-300 dark:border-neutral-800 pb-4">
                        <h1 className="text-xl font-bold text-neutral-900 dark:text-white tracking-tight">Settings</h1>
                    </div>

                    <div className="bg-white dark:bg-black border border-neutral-300 dark:border-neutral-800 rounded-lg mb-8">
                        <div className="p-4 border-b border-neutral-300 dark:border-neutral-800 flex justify-between items-center bg-neutral-50 dark:bg-neutral-950/50">
                            <div>
                                <h2 className="text-sm font-bold text-neutral-900 dark:text-white">API Access</h2>
                            </div>
                            <Button variant="secondary" onClick={handleRotateKey} disabled={isRotating}>
                                {isRotating ? 'Rotating...' : 'Rotate Key'}
                            </Button>
                        </div>

                        <div className="p-4">
                            <div className="bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-3 flex items-center justify-between font-mono text-sm transition-colors hover:border-neutral-400 dark:hover:border-neutral-700 rounded-md">
                                 <span className="text-neutral-700 dark:text-neutral-300 break-all mr-4">
                                    {keyHidden ? 'vz_••••••••••••••••••••••••••••••••••••••••••••••••' : user.apiKey}
                                 </span>
                                 <div className="flex gap-4 text-xs shrink-0">
                                     <button 
                                        onClick={() => setKeyHidden(!keyHidden)} 
                                        className="text-neutral-600 dark:text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors font-medium"
                                    >
                                        {keyHidden ? 'SHOW' : 'HIDE'}
                                     </button>
                                     <button 
                                        onClick={() => {
                                            copyToClipboard(user.apiKey);
                                            showNotification('API key copied to clipboard', 'success');
                                        }} 
                                        className="text-neutral-600 dark:text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors font-medium"
                                    >
                                        COPY
                                     </button>
                                 </div>
                            </div>
                            <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-500">
                                Keep this key secret. It grants full control over your account.
                            </p>
                        </div>
                    </div>
                 </motion.div>
            )}

            {activeTab === 'docs' && (
                <motion.div
                    key="docs"
                    variants={tabContentVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="max-w-4xl mx-auto"
                >
                    <div className="mb-8 border-b border-neutral-800 pb-4">
                        <h1 className="text-xl font-bold text-white tracking-tight">API Documentation</h1>
                        <p className="text-neutral-500 text-sm mt-1">
                            For a full technical breakdown, please visit the <a href="/docs" target="_blank" className="text-primary-500 hover:underline">Full Documentation Page</a>.
                        </p>
                    </div>

                    <div className="space-y-8">
                        <CodeBlock 
                            label="Upload File" 
                            code={`curl -X POST https://${window.location.host}/api/files/upload \\
  -H "Authorization: Bearer ${user.apiKey}" \\
  -F "file=@/path/to/image.png"`}
                        />

                        <CodeBlock 
                            label="Remote Pull" 
                            code={`curl -X POST https://${window.location.host}/api/files/pull \\
  -H "Authorization: Bearer ${user.apiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{"url": "https://example.com/file.mp4"}'`}
                        />
                    </div>
                </motion.div>
            )}

            {activeTab === 'analytics' && (
                 <motion.div 
                    key="analytics"
                    variants={tabContentVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="max-w-4xl mx-auto"
                >
                    <div className="mb-8 border-b border-neutral-800 pb-4">
                        <h1 className="text-xl font-bold text-white tracking-tight">Analytics</h1>
                    </div>
                    {/* LAZY LOADED CHART COMPONENT */}
                    {analytics && <AnalyticsChart analytics={analytics} />}
                 </motion.div>
            )}

            {activeTab === 'admin' && adminData && (
                <motion.div
                    key="admin"
                    variants={tabContentVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="max-w-6xl mx-auto"
                >
                    <div className="mb-8 border-b border-neutral-300 dark:border-neutral-800 pb-4">
                        <h1 className="text-xl font-bold text-amber-600 dark:text-amber-500 tracking-tight">System Administration</h1>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                        <div className="border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-black p-4 rounded-lg">
                            <h3 className="text-neutral-600 dark:text-neutral-500 text-xs font-mono uppercase">Total Bandwidth</h3>
                            <p className="text-xl font-mono text-neutral-900 dark:text-white">{formatBytes(adminData.stats.totalBandwidth)}</p>
                        </div>
                        <div className="border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-black p-4 rounded-lg">
                            <h3 className="text-neutral-600 dark:text-neutral-500 text-xs font-mono uppercase">Total Storage</h3>
                            <p className="text-xl font-mono text-neutral-900 dark:text-white">{formatBytes(adminData.stats.totalStorage)}</p>
                        </div>
                        <div className="border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-black p-4 rounded-lg">
                            <h3 className="text-neutral-600 dark:text-neutral-500 text-xs font-mono uppercase">Total Files</h3>
                            <p className="text-xl font-mono text-neutral-900 dark:text-white">{adminData.stats.totalFiles}</p>
                        </div>
                        <div className="border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-black p-4 rounded-lg">
                            <h3 className="text-neutral-600 dark:text-neutral-500 text-xs font-mono uppercase">Total Users</h3>
                            <p className="text-xl font-mono text-neutral-900 dark:text-white">{adminData.stats.totalUsers}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="space-y-8">
                            {user.role === 'superadmin' && (
                                <div className="border border-amber-300/30 dark:border-amber-900/30 bg-amber-50/50 dark:bg-amber-950/10 p-6 rounded-lg">
                                    <div className="flex items-center gap-2 mb-4">
                                        <ServerStackIcon className="w-5 h-5 text-amber-600 dark:text-amber-500" />
                                        <h2 className="text-sm font-bold text-neutral-900 dark:text-white">Global Configuration</h2>
                                    </div>
                                    <form onSubmit={handleConfigSave} className="space-y-4">
                                        <div>
                                            <label className="block text-neutral-600 dark:text-neutral-400 text-xs font-mono mb-1">Max File Size Limit (GB)</label>
                                            <input type="number" required min="1" value={systemConfig.maxFileSizeGB} onChange={(e) => setSystemConfig({ ...systemConfig, maxFileSizeGB: parseInt(e.target.value) || 0 })} className="w-full bg-white dark:bg-black border border-neutral-300 dark:border-neutral-800 px-3 py-2 text-neutral-900 dark:text-white focus:outline-none focus:border-amber-500 dark:focus:border-amber-500 rounded-md text-sm font-mono transition-colors" />
                                        </div>
                                        <div>
                                            <label className="block text-amber-600 dark:text-amber-500 text-xs font-mono mb-1 font-bold">Max Total Storage Cap (GB)</label>
                                            <input type="number" required min="1" value={systemConfig.maxTotalStorageGB || 20} onChange={(e) => setSystemConfig({ ...systemConfig, maxTotalStorageGB: parseInt(e.target.value) || 0 })} className="w-full bg-white dark:bg-black border border-amber-300/50 dark:border-amber-900/50 px-3 py-2 text-neutral-900 dark:text-white focus:outline-none focus:border-amber-500 dark:focus:border-amber-500 rounded-md text-sm font-mono transition-colors" />
                                            <p className="text-[10px] text-amber-600/80 dark:text-amber-500/80 mt-1">If total storage exceeds this, all uploads will be blocked.</p>
                                        </div>
                                        <div>
                                            <label className="block text-neutral-600 dark:text-neutral-400 text-xs font-mono mb-1">Retention Period (Days)</label>
                                            <input type="number" required min="1" value={systemConfig.retentionDays} onChange={(e) => setSystemConfig({ ...systemConfig, retentionDays: parseInt(e.target.value) || 0 })} className="w-full bg-white dark:bg-black border border-neutral-300 dark:border-neutral-800 px-3 py-2 text-neutral-900 dark:text-white focus:outline-none focus:border-amber-500 dark:focus:border-amber-500 rounded-md text-sm font-mono transition-colors" />
                                        </div>
                                        <div className="pt-2">
                                            <Button type="submit" disabled={configLoading} className="w-full bg-amber-600 dark:bg-amber-700 hover:bg-amber-700 dark:hover:bg-amber-600 text-white border-transparent">
                                                {configLoading ? 'Saving...' : 'Save Configuration'}
                                            </Button>
                                        </div>
                                    </form>
                                </div>
                            )}

                             <div className="border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-black h-fit rounded-lg overflow-hidden">
                                <div className="p-3 border-b border-neutral-300 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 flex justify-between items-center">
                                    <div className="flex items-center gap-2">
                                        <UserGroupIcon className="w-4 h-4 text-neutral-600 dark:text-neutral-400" />
                                        <h2 className="text-sm font-bold text-neutral-900 dark:text-white">User Directory</h2>
                                    </div>
                                    <span className="bg-neutral-200 dark:bg-neutral-800 text-xs px-2 py-0.5 text-neutral-600 dark:text-neutral-400 font-mono rounded">{adminData.users.length}</span>
                                </div>
                                <div className="divide-y divide-neutral-200 dark:divide-neutral-800 max-h-[400px] overflow-y-auto">
                                    {adminData.users.map(u => (
                                        <div key={u.email} className="p-3 hover:bg-neutral-50 dark:hover:bg-neutral-900/50 flex justify-between items-center group transition-colors">
                                            <div>
                                                <p className="text-neutral-900 dark:text-white text-sm font-mono">{u.email}</p>
                                                <div className="flex items-center gap-2 mt-1">
                                                     <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-sm border ${u.role === 'superadmin' ? 'border-amber-300/50 dark:border-amber-900/50 text-amber-600 dark:text-amber-500 bg-amber-50/50 dark:bg-amber-950/20' : u.role === 'staff' ? 'border-primary-300/50 dark:border-primary-900/50 text-primary-600 dark:text-primary-400 bg-primary-50/50 dark:bg-primary-950/20' : 'border-neutral-300 dark:border-neutral-800 text-neutral-600 dark:text-neutral-500'}`}>{u.role}</span>
                                                     <span className="text-neutral-500 dark:text-neutral-600 text-[10px]">{new Date(u.createdAt).toLocaleDateString()}</span>
                                                </div>
                                            </div>
                                            {user.role === 'superadmin' && u.email !== user.email && (
                                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    {u.role === 'user' && <button onClick={() => handlePromote(u.email, 'staff')} className="text-primary-600 dark:text-primary-500 hover:text-primary-700 dark:hover:text-white text-xs px-2 py-1 border border-primary-300/30 dark:border-primary-900/30 rounded bg-primary-50/50 dark:bg-primary-950/20 transition-colors">Make Staff</button>}
                                                    {u.role === 'staff' && <><button onClick={() => handlePromote(u.email, 'user')} className="text-neutral-600 dark:text-neutral-500 hover:text-neutral-900 dark:hover:text-white text-xs px-2 py-1 border border-neutral-300 dark:border-neutral-800 rounded transition-colors">Demote</button><button onClick={() => handlePromote(u.email, 'superadmin')} className="text-amber-600 dark:text-amber-500 hover:text-amber-700 dark:hover:text-white text-xs px-2 py-1 border border-amber-300/30 dark:border-amber-900/30 rounded bg-amber-50/50 dark:bg-amber-950/20 transition-colors">Promote Max</button></>}
                                                    {u.role === 'superadmin' && <button onClick={() => handlePromote(u.email, 'staff')} className="text-neutral-600 dark:text-neutral-500 hover:text-neutral-900 dark:hover:text-white text-xs px-2 py-1 border border-neutral-300 dark:border-neutral-800 rounded transition-colors">Demote</button>}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className="space-y-8">
                            <div className="border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-black p-6 rounded-lg">
                                <h2 className="text-sm font-bold text-neutral-900 dark:text-white mb-4">Add User / Staff</h2>
                                <form onSubmit={handleManualInvite} className="space-y-3">
                                    <input type="email" required value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="email@domain.com" className="bg-white dark:bg-black border border-neutral-300 dark:border-neutral-800 px-3 py-2 text-neutral-900 dark:text-white w-full focus:outline-none focus:border-amber-500 dark:focus:border-amber-500 rounded-md text-sm font-mono transition-colors" />
                                    <div className="flex gap-2">
                                        {user.role === 'superadmin' && (
                                            <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value as Role)} className="bg-white dark:bg-black border border-neutral-300 dark:border-neutral-800 px-3 py-2 text-neutral-600 dark:text-neutral-400 text-sm font-mono focus:outline-none focus:border-amber-500 dark:focus:border-amber-500 rounded-md transition-colors">
                                                <option value="user">User</option>
                                                <option value="staff">Staff</option>
                                            </select>
                                        )}
                                        <Button type="submit" className="w-full bg-amber-600 dark:bg-amber-700 hover:bg-amber-700 dark:hover:bg-amber-600 text-white border-transparent">{inviteRole === 'staff' ? 'Appoint Staff' : 'Add User'}</Button>
                                    </div>
                                    <p className="text-[10px] text-neutral-500 dark:text-neutral-600">Adding a user whitelists them and creates an account immediately.</p>
                                </form>
                            </div>
                            <div className="border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-black h-fit rounded-lg overflow-hidden">
                                <div className="p-3 border-b border-neutral-300 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 flex justify-between items-center">
                                    <h2 className="text-sm font-bold text-neutral-900 dark:text-white">Pending Applications</h2>
                                    <span className="bg-neutral-200 dark:bg-neutral-800 text-xs px-2 py-0.5 text-neutral-600 dark:text-neutral-400 font-mono rounded">{adminData.applications.length}</span>
                                </div>
                                <div className="divide-y divide-neutral-200 dark:divide-neutral-800 max-h-[400px] overflow-y-auto">
                                    {adminData.applications.length === 0 ? (
                                        <div className="p-8 text-center text-neutral-500 dark:text-neutral-600 text-xs font-mono">NO PENDING APPLICATIONS</div>
                                    ) : (
                                        adminData.applications.map(app => (
                                            <div key={app._id} className="p-4 hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors">
                                                <div className="flex justify-between items-start mb-2">
                                                    <div>
                                                        <p className="text-neutral-900 dark:text-white text-sm font-bold">{app.email}</p>
                                                        <p className="text-neutral-600 dark:text-neutral-500 text-xs font-mono">@{app.username} via {app.contactMethod}</p>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <button onClick={() => handleApprove(app._id)} className="text-green-600 dark:text-green-500 hover:text-green-700 dark:hover:text-green-400 transition-colors"><CheckIcon className="w-5 h-5"/></button>
                                                        <button onClick={() => handleReject(app._id)} className="text-red-600 dark:text-red-500 hover:text-red-700 dark:hover:text-red-400 transition-colors"><XMarkIcon className="w-5 h-5"/></button>
                                                    </div>
                                                </div>
                                                <p className="text-neutral-600 dark:text-neutral-400 text-sm bg-neutral-50 dark:bg-neutral-950 p-2 border border-neutral-300 dark:border-neutral-800 rounded">{app.description}</p>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>

      </div>
    </div>
  );
};
