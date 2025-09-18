/**
 * Tests for the client-side encryption service
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import clientEncryptionService, { ClientEncryptionService } from '../encryptionService';

// Mock Web Crypto API
const mockCrypto = {
  getRandomValues: vi.fn((arr) => {
    for (let i = 0; i < arr.length; i++) {
      arr[i] = Math.floor(Math.random() * 256);
    }
    return arr;
  }),
  subtle: {
    importKey: vi.fn(),
    deriveKey: vi.fn(),
    encrypt: vi.fn(),
    decrypt: vi.fn(),
  },
};

// Mock btoa and atob
global.btoa = vi.fn((str) => Buffer.from(str, 'binary').toString('base64'));
global.atob = vi.fn((str) => Buffer.from(str, 'base64').toString('binary'));

// Mock TextEncoder and TextDecoder
global.TextEncoder = vi.fn(() => ({
  encode: vi.fn((str) => new Uint8Array(Buffer.from(str, 'utf8'))),
}));

global.TextDecoder = vi.fn(() => ({
  decode: vi.fn((arr) => Buffer.from(arr).toString('utf8')),
}));

// Mock crypto
Object.defineProperty(global, 'crypto', {
  value: mockCrypto,
  writable: true,
});

describe('ClientEncryptionService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Setup default mock implementations
    mockCrypto.subtle.importKey.mockResolvedValue({});
    mockCrypto.subtle.deriveKey.mockResolvedValue({});
    mockCrypto.subtle.encrypt.mockResolvedValue(new ArrayBuffer(32));
    mockCrypto.subtle.decrypt.mockResolvedValue(new ArrayBuffer(16));
  });

  describe('isSupported', () => {
    it('should return true when Web Crypto API is available', () => {
      expect(ClientEncryptionService.isSupported()).toBe(true);
    });

    it('should return false when Web Crypto API is not available', () => {
      // @ts-ignore
      delete global.crypto;
      expect(ClientEncryptionService.isSupported()).toBe(false);
      
      // Restore crypto for other tests
      Object.defineProperty(global, 'crypto', {
        value: mockCrypto,
        writable: true,
      });
    });
  });

  describe('encryptClientData', () => {
    it('should encrypt plaintext data', async () => {
      const plaintext = 'Test client data';
      const result = await clientEncryptionService.encryptClientData(plaintext);
      
      expect(result).toBeDefined();
      expect(result).not.toBe(plaintext);
      expect(typeof result).toBe('string');
    });

    it('should return empty string for empty input', async () => {
      const result = await clientEncryptionService.encryptClientData('');
      expect(result).toBe('');
    });

    it('should return null for null input', async () => {
      const result = await clientEncryptionService.encryptClientData(null as any);
      expect(result).toBe(null);
    });

    it('should handle special characters', async () => {
      const plaintext = 'Test with special chars: @#$%^&*()_+-=[]{}|;:,.<>?';
      const result = await clientEncryptionService.encryptClientData(plaintext);
      
      expect(result).toBeDefined();
      expect(result).not.toBe(plaintext);
    });
  });

  describe('decryptClientData', () => {
    it('should decrypt encrypted data', async () => {
      const plaintext = 'Test client data';
      
      // Mock the encryption/decryption flow
      const mockEncrypted = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28]);
      const mockDecrypted = new ArrayBuffer(plaintext.length);
      const mockDecryptedView = new Uint8Array(mockDecrypted);
      for (let i = 0; i < plaintext.length; i++) {
        mockDecryptedView[i] = plaintext.charCodeAt(i);
      }
      
      mockCrypto.subtle.decrypt.mockResolvedValue(mockDecrypted);
      
      // Mock btoa to return a base64 string
      (global.btoa as any).mockReturnValue('dGVzdA==');
      
      const result = await clientEncryptionService.decryptClientData('dGVzdA==');
      
      expect(result).toBeDefined();
    });

    it('should return empty string for empty input', async () => {
      const result = await clientEncryptionService.decryptClientData('');
      expect(result).toBe('');
    });

    it('should return null for null input', async () => {
      const result = await clientEncryptionService.decryptClientData(null as any);
      expect(result).toBe(null);
    });
  });

  describe('encryptClient', () => {
    it('should encrypt all sensitive fields of a client object', async () => {
      const client = {
        id: '123',
        name: 'John Doe',
        email: 'john@example.com',
        phone: '+1234567890',
        address: '123 Main St',
        ice: 'ICE123',
        rc: 'RC456',
        createdAt: '2024-01-01',
      };

      const result = await clientEncryptionService.encryptClient(client);
      
      expect(result.id).toBe(client.id);
      expect(result.createdAt).toBe(client.createdAt);
      expect(result.name).not.toBe(client.name);
      expect(result.email).not.toBe(client.email);
      expect(result.phone).not.toBe(client.phone);
      expect(result.address).not.toBe(client.address);
      expect(result.ice).not.toBe(client.ice);
      expect(result.rc).not.toBe(client.rc);
    });

    it('should handle null client', async () => {
      const result = await clientEncryptionService.encryptClient(null);
      expect(result).toBe(null);
    });

    it('should handle client with missing fields', async () => {
      const client = {
        id: '123',
        name: 'John Doe',
        // Missing other fields
      };

      const result = await clientEncryptionService.encryptClient(client);
      
      expect(result.id).toBe(client.id);
      expect(result.name).not.toBe(client.name);
    });
  });

  describe('decryptClient', () => {
    it('should decrypt all sensitive fields of a client object', async () => {
      const encryptedClient = {
        id: '123',
        name: 'encrypted_name',
        email: 'encrypted_email',
        phone: 'encrypted_phone',
        address: 'encrypted_address',
        ice: 'encrypted_ice',
        rc: 'encrypted_rc',
        createdAt: '2024-01-01',
      };

      // Mock decryption to return original values
      mockCrypto.subtle.decrypt.mockImplementation((_, __, data) => {
        const mockDecrypted = new ArrayBuffer(10);
        const mockDecryptedView = new Uint8Array(mockDecrypted);
        mockDecryptedView[0] = 65; // 'A'
        mockDecryptedView[1] = 66; // 'B'
        mockDecryptedView[2] = 67; // 'C'
        return Promise.resolve(mockDecrypted);
      });

      const result = await clientEncryptionService.decryptClient(encryptedClient);
      
      expect(result.id).toBe(encryptedClient.id);
      expect(result.createdAt).toBe(encryptedClient.createdAt);
      expect(result.name).toBeDefined();
      expect(result.email).toBeDefined();
      expect(result.phone).toBeDefined();
      expect(result.address).toBeDefined();
      expect(result.ice).toBeDefined();
      expect(result.rc).toBeDefined();
    });

    it('should handle null client', async () => {
      const result = await clientEncryptionService.decryptClient(null);
      expect(result).toBe(null);
    });
  });

  describe('encryptClientList', () => {
    it('should encrypt a list of clients', async () => {
      const clients = [
        { id: '1', name: 'Client 1', email: 'client1@example.com' },
        { id: '2', name: 'Client 2', email: 'client2@example.com' },
      ];

      const result = await clientEncryptionService.encryptClientList(clients);
      
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('1');
      expect(result[0].name).not.toBe('Client 1');
      expect(result[1].id).toBe('2');
      expect(result[1].name).not.toBe('Client 2');
    });

    it('should handle empty array', async () => {
      const result = await clientEncryptionService.encryptClientList([]);
      expect(result).toEqual([]);
    });

    it('should handle null array', async () => {
      const result = await clientEncryptionService.encryptClientList(null as any);
      expect(result).toBe(null);
    });
  });

  describe('decryptClientList', () => {
    it('should decrypt a list of clients', async () => {
      const encryptedClients = [
        { id: '1', name: 'encrypted1', email: 'encrypted1@example.com' },
        { id: '2', name: 'encrypted2', email: 'encrypted2@example.com' },
      ];

      // Mock decryption
      mockCrypto.subtle.decrypt.mockImplementation((_, __, data) => {
        const mockDecrypted = new ArrayBuffer(10);
        const mockDecryptedView = new Uint8Array(mockDecrypted);
        mockDecryptedView[0] = 65; // 'A'
        return Promise.resolve(mockDecrypted);
      });

      const result = await clientEncryptionService.decryptClientList(encryptedClients);
      
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('1');
      expect(result[1].id).toBe('2');
    });

    it('should handle empty array', async () => {
      const result = await clientEncryptionService.decryptClientList([]);
      expect(result).toEqual([]);
    });

    it('should handle null array', async () => {
      const result = await clientEncryptionService.decryptClientList(null as any);
      expect(result).toBe(null);
    });
  });

  describe('error handling', () => {
    it('should handle encryption errors gracefully', async () => {
      mockCrypto.subtle.encrypt.mockRejectedValue(new Error('Encryption failed'));
      
      await expect(clientEncryptionService.encryptClientData('test')).rejects.toThrow('Failed to encrypt client data');
    });

    it('should handle decryption errors gracefully', async () => {
      mockCrypto.subtle.decrypt.mockRejectedValue(new Error('Decryption failed'));
      
      await expect(clientEncryptionService.decryptClientData('invalid')).rejects.toThrow('Failed to decrypt client data');
    });
  });
});
