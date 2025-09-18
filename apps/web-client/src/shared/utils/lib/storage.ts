// Secure storage utility for state persistence
// This implements an encrypted localStorage wrapper with fallbacks

/**
 * Storage options configuration
 */
interface StorageOptions {
  // Whether to encrypt the data before storing it
  encrypt?: boolean;
  // Expiration time in milliseconds
  expiry?: number;
  // Storage type: 'local', 'session', or 'memory'
  storageType?: 'local' | 'session' | 'memory';
}

/**
 * Stored item metadata
 */
interface StoredItem<T> {
  value: T;
  timestamp: number;
  expiry?: number;
  version: string;
}

const APP_VERSION = '1.0.0'; // This should match your application version
const STORAGE_PREFIX = 'bizsecure_';

/**
 * Simple encryption/decryption for stored data
 * Note: This is not military-grade encryption, but provides basic obfuscation
 */
const cryptoUtils = {
  // Simple encryption for localStorage (not meant to be secure, just to obfuscate)
  encrypt: (data: string): string => {
    return btoa(encodeURIComponent(data));
  },

  // Decrypt the obfuscated data
  decrypt: (encryptedData: string): string => {
    try {
      return decodeURIComponent(atob(encryptedData));
    } catch (e) {
      console.error('Failed to decrypt data', e);
      return '';
    }
  }
};

/**
 * Storage interface implementation
 */
const storage = {
  /**
   * Set an item in storage with metadata
   */
  setItem: <T>(key: string, value: T, options: StorageOptions = {}): void => {
    try {
      const { encrypt = false, expiry, storageType = 'local' } = options;
      
      const item: StoredItem<T> = {
        value,
        timestamp: Date.now(),
        expiry: expiry ? Date.now() + expiry : undefined,
        version: APP_VERSION
      };
      
      const serialized = JSON.stringify(item);
      const dataToStore = encrypt ? cryptoUtils.encrypt(serialized) : serialized;
      const prefixedKey = `${STORAGE_PREFIX}${key}`;
      
      if (storageType === 'memory') {
        // Store in memory (will be lost on refresh)
        (window as any)[prefixedKey] = dataToStore;
      } else if (storageType === 'session') {
        // Store in sessionStorage (lost when tab is closed)
        sessionStorage.setItem(prefixedKey, dataToStore);
      } else {
        // Store in localStorage (persistent)
        localStorage.setItem(prefixedKey, dataToStore);
      }
    } catch (error) {
      console.error(`Error setting item ${key} in storage:`, error);
    }
  },

  /**
   * Get an item from storage with validation
   */
  getItem: <T>(key: string, options: StorageOptions = {}): T | null => {
    try {
      const { encrypt = false, storageType = 'local' } = options;
      const prefixedKey = `${STORAGE_PREFIX}${key}`;
      
      let serializedData: string | null = null;
      
      // Try to get from the specified storage type
      if (storageType === 'memory') {
        serializedData = (window as any)[prefixedKey] || null;
      } else if (storageType === 'session') {
        serializedData = sessionStorage.getItem(prefixedKey);
      } else {
        serializedData = localStorage.getItem(prefixedKey);
      }
      
      // Handle case where data doesn't exist
      if (!serializedData) {
        return null;
      }
      
      // Decrypt if necessary
      const decryptedData = encrypt ? cryptoUtils.decrypt(serializedData) : serializedData;
      
      // Parse the data
      const item: StoredItem<T> = JSON.parse(decryptedData);
      
      // Check if data has expired
      if (item.expiry && item.expiry < Date.now()) {
        // Data has expired, remove it
        storage.removeItem(key, options);
        return null;
      }
      
      return item.value;
    } catch (error) {
      console.error(`Error getting item ${key} from storage:`, error);
      return null;
    }
  },

  /**
   * Remove an item from storage
   */
  removeItem: (key: string, options: StorageOptions = {}): void => {
    try {
      const { storageType = 'local' } = options;
      const prefixedKey = `${STORAGE_PREFIX}${key}`;
      
      if (storageType === 'memory') {
        delete (window as any)[prefixedKey];
      } else if (storageType === 'session') {
        sessionStorage.removeItem(prefixedKey);
      } else {
        localStorage.removeItem(prefixedKey);
      }
    } catch (error) {
      console.error(`Error removing item ${key} from storage:`, error);
    }
  },

  /**
   * Clear all items with our prefix from storage
   */
  clear: (options: StorageOptions = {}): void => {
    try {
      const { storageType = 'local' } = options;
      
      if (storageType === 'local' || storageType === 'session') {
        const storage = storageType === 'local' ? localStorage : sessionStorage;
        
        // Only remove items with our prefix
        Object.keys(storage).forEach(key => {
          if (key.startsWith(STORAGE_PREFIX)) {
            storage.removeItem(key);
          }
        });
      }
      
      // For memory storage, we'd need to clean window properties
      if (storageType === 'memory' || storageType === 'local') {
        Object.keys(window).forEach(key => {
          if (typeof key === 'string' && key.startsWith(STORAGE_PREFIX)) {
            delete (window as any)[key];
          }
        });
      }
    } catch (error) {
      console.error('Error clearing storage:', error);
    }
  }
};

export default storage; 