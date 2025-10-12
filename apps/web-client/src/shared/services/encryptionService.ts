/**
 * Client-side encryption/decryption service for sensitive client data
 * Uses Web Crypto API for AES-GCM encryption/decryption
 */

interface EncryptionConfig {
  algorithm: string;
  keyLength: number;
  ivLength: number;
  tagLength: number;
  keyDerivationAlgorithm: string;
  keyDerivationIterations: number;
  saltLength: number;
}

interface EncryptedData {
  salt: Uint8Array;
  iv: Uint8Array;
  encryptedData: Uint8Array;
}

class ClientEncryptionService {
  private readonly config: EncryptionConfig;
  private readonly masterKey: string;
  private cryptoKey: CryptoKey | null = null;

  constructor() {
    this.config = {
      algorithm: 'AES-GCM',
      keyLength: 256,
      ivLength: 12,
      tagLength: 16,
      keyDerivationAlgorithm: 'PBKDF2',
      keyDerivationIterations: 100000,
      saltLength: 16,
    };
    
    // In production, this should come from environment variables or secure key management
    this.masterKey = import.meta.env.VITE_ENCRYPTION_MASTER_KEY || 'default-master-key-change-in-production';
    
    // Only warn in production mode about missing encryption key
    if (this.masterKey === 'default-master-key-change-in-production' && import.meta.env.PROD) {
      console.warn('⚠️ PRODUCTION WARNING: Using default encryption master key! Set VITE_ENCRYPTION_MASTER_KEY environment variable!');
    }
  }

  /**
   * Derive a crypto key from master key and salt (matches server implementation)
   */
  private async deriveKeyFromSalt(salt: Uint8Array): Promise<CryptoKey> {
    try {
      // Import the master key as a raw key
      const keyData = new TextEncoder().encode(this.masterKey);
      const importedKey = await crypto.subtle.importKey(
        'raw',
        keyData,
        { name: this.config.keyDerivationAlgorithm },
        false,
        ['deriveKey']
      );

      // Derive the actual encryption key using PBKDF2 with the provided salt
      return await crypto.subtle.deriveKey(
        {
          name: this.config.keyDerivationAlgorithm,
          salt: salt,
          iterations: this.config.keyDerivationIterations,
          hash: 'SHA-256',
        },
        importedKey,
        { name: this.config.algorithm, length: this.config.keyLength },
        false,
        ['encrypt', 'decrypt']
      );
    } catch (error) {
      console.error('Failed to derive crypto key:', error);
      throw new Error('Failed to derive encryption key');
    }
  }

  /**
   * Encrypts sensitive client data for transmission to server (matches server format)
   */
  async encryptClientData(plaintext: string): Promise<string> {
    if (!plaintext || plaintext.trim() === '') {
      return plaintext;
    }

    try {
      // Generate random salt and IV (matches server implementation)
      const salt = crypto.getRandomValues(new Uint8Array(this.config.saltLength));
      const iv = crypto.getRandomValues(new Uint8Array(this.config.ivLength));
      
      // Derive key from master key and salt
      const cryptoKey = await this.deriveKeyFromSalt(salt);
      
      // Encrypt the data
      const encodedData = new TextEncoder().encode(plaintext);
      const encryptedData = await crypto.subtle.encrypt(
        {
          name: this.config.algorithm,
          iv: iv,
          tagLength: this.config.tagLength * 8,
        },
        cryptoKey,
        encodedData
      );

      // Combine salt + iv + encrypted data (matches server format)
      const combined = new Uint8Array(salt.length + iv.length + encryptedData.byteLength);
      combined.set(salt, 0);
      combined.set(iv, salt.length);
      combined.set(new Uint8Array(encryptedData), salt.length + iv.length);

      // Return base64 encoded result
      return btoa(String.fromCharCode(...combined));
    } catch (error) {
      console.error('🔐 Failed to encrypt client data:', error);
      throw new Error('Failed to encrypt client data');
    }
  }

  /**
   * Decrypts sensitive client data received from server (matches server format)
   */
  async decryptClientData(encryptedData: string): Promise<string> {
    if (!encryptedData || encryptedData.trim() === '') {
      return encryptedData;
    }

    try {
      // Decode base64
      const combined = Uint8Array.from(atob(encryptedData), c => c.charCodeAt(0));
      
      // Extract salt, IV, and encrypted data (matches server format)
      const salt = combined.slice(0, this.config.saltLength);
      const iv = combined.slice(this.config.saltLength, this.config.saltLength + this.config.ivLength);
      const encrypted = combined.slice(this.config.saltLength + this.config.ivLength);
      
      // Derive key from master key and salt
      const cryptoKey = await this.deriveKeyFromSalt(salt);
      
      // Decrypt the data
      const decryptedData = await crypto.subtle.decrypt(
        {
          name: this.config.algorithm,
          iv: iv,
          tagLength: this.config.tagLength * 8,
        },
        cryptoKey,
        encrypted
      );

      // Return decoded string
      return new TextDecoder().decode(decryptedData);
    } catch (error) {
      // Silently check if the data might already be unencrypted (fallback for development/testing)
      // This prevents console spam when backend data is not encrypted
      try {
        // Quick validation: if it's valid JSON or plain text, it's likely unencrypted
        if (typeof encryptedData === 'string' && encryptedData.length > 0) {
          // Try parsing as JSON (most backend data)
          try {
            JSON.parse(encryptedData);
            return encryptedData; // Valid JSON = unencrypted data
          } catch {
            // Not JSON, check if it's printable text
            if (!/[^\x20-\x7E\n\r\t]/.test(encryptedData)) {
              return encryptedData; // Printable ASCII = likely unencrypted
            }
          }
        }
      } catch {
        // Ignore validation errors
      }
      
      // Only log errors for data that's definitely supposed to be encrypted
      if (import.meta.env.DEV && localStorage.getItem('debug_encryption') === 'true') {
        console.error('Failed to decrypt client data:', error);
      }
      
      throw new Error('Failed to decrypt client data');
    }
  }

  /**
   * Check if data is likely unencrypted (simple heuristic)
   */
  private isLikelyUnencrypted(data: string): boolean {
    try {
      // Try to decode as base64
      const decoded = atob(data);
      
      // If it's valid base64 but too short to contain salt + iv + encrypted data
      // (salt: 16 bytes + iv: 12 bytes + minimum encrypted data: ~20 bytes = ~48 bytes minimum)
      if (decoded.length < 48) {
        return true;
      }
      
      // If it contains readable text characters, it's likely unencrypted
      const hasReadableText = /[a-zA-Z0-9\s@._-]/.test(data) && data.length < 100;
      if (hasReadableText) {
        return true;
      }
      
      return false;
    } catch {
      // If it's not valid base64, it's likely unencrypted
      return true;
    }
  }

  /**
   * Encrypts a client object's sensitive fields
   */
  async encryptClient(client: any): Promise<any> {
    if (!client) return client;

    // console.log('🔐 Starting encryption of client data:', client);

    const encryptedClient = { ...client };
    
    try {
      // Encrypt sensitive fields
      if (client.name) {
        encryptedClient.name = await this.encryptClientData(client.name);
      }
      if (client.email) {
        encryptedClient.email = await this.encryptClientData(client.email);
      }
      if (client.phone) {
        encryptedClient.phone = await this.encryptClientData(client.phone);
      }
      if (client.address) {
        encryptedClient.address = await this.encryptClientData(client.address);
      }
      if (client.ice) {
        encryptedClient.ice = await this.encryptClientData(client.ice);
      }
      if (client.rc) {
        encryptedClient.rc = await this.encryptClientData(client.rc);
      }

      // console.log('🔐 Final encrypted client:', encryptedClient);
      return encryptedClient;
    } catch (error) {
      console.error('🔐 Error during client encryption:', error);
      throw error;
    }
  }

  /**
   * Decrypts a client object's sensitive fields
   */
  async decryptClient(client: any): Promise<any> {
    if (!client) return client;

    const decryptedClient = { ...client };
    
    // Decrypt sensitive fields with error handling
    try {
      if (client.name) {
        decryptedClient.name = await this.decryptClientData(client.name);
      }
      if (client.email) {
        decryptedClient.email = await this.decryptClientData(client.email);
      }
      if (client.phone) {
        decryptedClient.phone = await this.decryptClientData(client.phone);
      }
      if (client.address) {
        decryptedClient.address = await this.decryptClientData(client.address);
      }
      if (client.ice) {
        decryptedClient.ice = await this.decryptClientData(client.ice);
      }
      if (client.rc) {
        decryptedClient.rc = await this.decryptClientData(client.rc);
      }
    } catch (error) {
      console.warn('Failed to decrypt some client fields, using original values:', error);
      // Return the original client if decryption fails
      return client;
    }

    return decryptedClient;
  }

  /**
   * Decrypts an array of client objects
   */
  async decryptClientList(clients: any[]): Promise<any[]> {
    if (!clients || !Array.isArray(clients)) {
      return clients;
    }

    try {
      return Promise.all(clients.map(client => this.decryptClient(client)));
    } catch (error) {
      console.warn('Failed to decrypt client list, returning original data:', error);
      return clients;
    }
  }

  /**
   * Encrypts an array of client objects
   */
  async encryptClientList(clients: any[]): Promise<any[]> {
    if (!clients || !Array.isArray(clients)) {
      return clients;
    }

    return Promise.all(clients.map(client => this.encryptClient(client)));
  }

  /**
   * Check if the encryption service is available (Web Crypto API support)
   */
  static isSupported(): boolean {
    return typeof window !== 'undefined' && 
           'crypto' in window && 
           'subtle' in window.crypto;
  }
}

// Create and export a singleton instance
const clientEncryptionService = new ClientEncryptionService();

export default clientEncryptionService;
export { ClientEncryptionService };
