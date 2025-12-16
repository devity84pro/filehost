// In-memory fallback for environments where localStorage is blocked (e.g., sandboxed iframes)
const memoryStorage = new Map<string, string>();

// Helper to safely check and use localStorage
const safeStorage = {
  getItem: (key: string): string | null => {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      // SecurityError or restricted access
      return memoryStorage.get(key) || null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      // Fallback to memory
      memoryStorage.set(key, value);
    }
  },
  removeItem: (key: string): void => {
    try {
      window.localStorage.removeItem(key);
    } catch (e) {
      memoryStorage.delete(key);
    }
  }
};

export default safeStorage;
