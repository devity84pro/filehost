
import { FileMetadata, User, Application, AdminStats, AdminData, AnalyticsData, SystemConfig, Role, EmbedMetadata, UserTableData } from '../types';

const API_BASE = '/api';

export const api = {
  
  async login(email: string): Promise<User | null> {
    const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
    });
    
    if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Login failed');
    }
    
    return await res.json();
  },

  async applyForAccess(data: { email: string, description: string, contactMethod: string, username: string }): Promise<void> {
    console.log(data);
    const res = await fetch(`${API_BASE}/auth/apply`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
      });
      if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || 'Application failed');
      }
  },

  async rotateKey(currentKey: string): Promise<string> {
    const res = await fetch(`${API_BASE}/auth/key/rotate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${currentKey}` }
    });
    if (!res.ok) throw new Error('Failed to rotate key');
    const data = await res.json();
    return data.apiKey;
  },

  async listFiles(apiKey: string): Promise<FileMetadata[]> {
      const res = await fetch(`${API_BASE}/files`, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${apiKey}` }
      });
      if (!res.ok) return [];
      const data = await res.json();
      return data.files || [];
  },

  async getFile(id: string): Promise<FileMetadata | null> {
    const res = await fetch(`${API_BASE}/file/${id}`);
    if (!res.ok) return null;
    return await res.json();
  },

  async fetchAnalytics(apiKey: string): Promise<AnalyticsData | null> {
      const res = await fetch(`${API_BASE}/analytics`, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${apiKey}` }
      });
      if (!res.ok) return null;
      return await res.json();
  },

  async fetchSystemConfig(apiKey?: string): Promise<SystemConfig> {
      const headers: HeadersInit = {};
      if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;
      
      const res = await fetch(`${API_BASE}/config`, { headers });
      if (!res.ok) throw new Error('Failed to fetch config');
      return await res.json();
  },

  async updateSystemConfig(config: SystemConfig, apiKey: string): Promise<SystemConfig> {
      const res = await fetch(`${API_BASE}/admin/config`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
          body: JSON.stringify(config)
      });
      if (!res.ok) throw new Error('Update failed');
      return await res.json();
  },

  async uploadFile(file: File, apiKey: string, embed?: EmbedMetadata, onProgress?: (progress: number) => void): Promise<FileMetadata> {
    const formData = new FormData();
    
    // Add Metadata fields BEFORE the file to ensure busboy sees them
    if (embed?.title) formData.append('embedTitle', embed.title);
    if (embed?.description) formData.append('embedDesc', embed.description);
    if (embed?.color) formData.append('embedColor', embed.color);
    
    formData.append('file', file);

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_BASE}/files/upload`);
      xhr.setRequestHeader('Authorization', `Bearer ${apiKey}`);
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          onProgress((event.loaded / event.total) * 100);
        }
      };
      xhr.onload = () => {
        if (xhr.status === 200) {
          try { resolve(JSON.parse(xhr.responseText).file); } catch (e) { reject(new Error('Invalid response')); }
        } else { 
            let msg = 'Upload failed';
            try { msg = JSON.parse(xhr.responseText).error || msg; } catch(e){}
            reject(new Error(msg)); 
        }
      };
      xhr.onerror = () => reject(new Error('Network error'));
      xhr.send(formData);
    });
  },

  async pullFile(url: string, apiKey: string, embed?: EmbedMetadata): Promise<FileMetadata> {
    const payload: any = { url };
    if (embed?.title) payload.embedTitle = embed.title;
    if (embed?.description) payload.embedDesc = embed.description;
    if (embed?.color) payload.embedColor = embed.color;

    const res = await fetch(`${API_BASE}/files/pull`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
        body: JSON.stringify(payload)
    });
    if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Pull failed');
    }
    const data = await res.json();
    return data.file;
  },

  // --- Admin Methods ---

  async fetchUsersData(apiKey: string): Promise<{ users: UserTableData[] } | null> {
      const res = await fetch(`${API_BASE}/admin/users`, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${apiKey}` }
      });
      if (!res.ok) return null;
      return await res.json();
  },

  async fetchAdminData(apiKey: string): Promise<AdminData | null> {
      const res = await fetch(`${API_BASE}/admin/data`, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${apiKey}` }
      });
      if (!res.ok) return null;
      return await res.json();
  },

  async approveApplication(applicationId: string, apiKey: string): Promise<void> {
      const res = await fetch(`${API_BASE}/admin/approve`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
          body: JSON.stringify({ applicationId })
      });
      if (!res.ok) {
          const error = await res.json().catch(() => ({ error: 'Failed to approve application' }));
          throw new Error(error.error || 'Failed to approve application');
      }
  },

  async rejectApplication(applicationId: string, apiKey: string): Promise<void> {
      const res = await fetch(`${API_BASE}/admin/reject`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
          body: JSON.stringify({ applicationId })
      });
      if (!res.ok) {
          const error = await res.json().catch(() => ({ error: 'Failed to reject application' }));
          throw new Error(error.error || 'Failed to reject application');
      }
  },

  async manualInvite(email: string, role: Role, apiKey: string): Promise<void> {
      const res = await fetch(`${API_BASE}/admin/invite`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
          body: JSON.stringify({ email, role })
      });
      if (!res.ok) throw new Error('Invite failed');
  },

  async updateUserRole(email: string, role: Role, apiKey: string): Promise<void> {
      const res = await fetch(`${API_BASE}/admin/role`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
          body: JSON.stringify({ email, role })
      });
      if (!res.ok) throw new Error('Failed to update role');
  }
};
