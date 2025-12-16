import { FileMetadata } from './types';

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024 * 1024; // 10GB
export const APP_NAME = "Voltzy";

export const MOCK_FILES: FileMetadata[] = [
  {
    id: 'loading',
    name: 'Loading...',
    size: 0,
    downloads: 0,
    uploadedAt: new Date().toISOString(),
    expiresAt: new Date().toISOString(),
    mimeType: 'application/octet-stream',
    url: '',
  }
];