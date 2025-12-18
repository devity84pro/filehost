
export type Role = 'user' | 'staff' | 'superadmin';

export interface EmbedMetadata {
  title?: string;
  description?: string;
  color?: string; // Hex code
}

export interface FileMetadata {
  id: string;
  name: string;
  size: number; // in bytes
  downloads: number;
  uploadedAt: string; // ISO date string
  expiresAt: string; // ISO date string
  mimeType: string;
  url: string;
  preview?: string; // Optional URL for image thumbnail
  embed?: EmbedMetadata; // New field for spoofing
}

export interface User {
  email: string;
  apiKey: string;
  isAdmin?: boolean; // Deprecated in favor of role, kept for compat
  role: Role;
}

export interface Application {
  _id: string;
  email: string;
  description: string;
  contactMethod: string;
  username: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface AdminStats {
  totalUsers: number;
  totalFiles: number;
  totalBandwidth: number;
  totalStorage: number;
}

export interface AdminData {
  stats: AdminStats;
  applications: Application[];
  users: { email: string; createdAt: string; role: Role }[];
  whitelist: string[];
}

export interface UserTableData {
  email: string;
  contactMethod: string | null;
  username: string | null;
  state: 'active' | 'pending' | 'approved' | 'rejected' | 'staff' | 'superadmin';
  description: string | null;
  joinDate: Date | string;
  applicationId?: string; // Optional: only present for applications
}

export interface AnalyticsData {
  chartData: {
      date: string;
      requests: number;
      bandwidth: number; // in MB
  }[];
  totals: {
      bandwidth: number;
      requests: number;
      storage: number;
  }
}

export interface SystemConfig {
  maxFileSizeGB: number;
  maxTotalStorageGB: number; // New: Global Cap
  retentionDays: number;
  singleton?: boolean;
}

export enum ViewState {
  LOGIN = 'LOGIN',
  DASHBOARD = 'DASHBOARD',
  DOWNLOAD = 'DOWNLOAD',
}

export interface UploadProgress {
  fileName: string;
  progress: number;
  status: 'uploading' | 'completed' | 'error';
}
