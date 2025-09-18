/**
 * Integration tests for the encryption service to ensure it doesn't break the app
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import clientEncryptionService from '../encryptionService';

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

// Mock global objects
global.btoa = vi.fn((str) => Buffer.from(str, 'binary').toString('base64'));
global.atob = vi.fn((str) => Buffer.from(str, 'base64').toString('binary'));
global.TextEncoder = vi.fn(() => ({
  encode: vi.fn((str) => new Uint8Array(Buffer.from(str, 'utf8'))),
}));
global.TextDecoder = vi.fn(() => ({
  decode: vi.fn((arr) => Buffer.from(arr).toString('utf8')),
}));

Object.defineProperty(global, 'crypto', {
  value: mockCrypto,
  writable: true,
});

describe('EncryptionService Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Setup default mock implementations
    mockCrypto.subtle.importKey.mockResolvedValue({});
    mockCrypto.subtle.deriveKey.mockResolvedValue({});
    mockCrypto.subtle.encrypt.mockResolvedValue(new ArrayBuffer(32));
    mockCrypto.subtle.decrypt.mockResolvedValue(new ArrayBuffer(16));
  });

  it('should initialize without throwing errors', () => {
    expect(() => {
      // This should not throw any errors during initialization
      const service = clientEncryptionService;
      expect(service).toBeDefined();
    }).not.toThrow();
  });

  it('should handle encryption without breaking the app', async () => {
    const testData = 'test data';
    
    // Mock successful encryption
    mockCrypto.subtle.encrypt.mockResolvedValue(new ArrayBuffer(32));
    
    const result = await clientEncryptionService.encryptClientData(testData);
    
    expect(result).toBeDefined();
    expect(typeof result).toBe('string');
  });

  it('should handle decryption without breaking the app', async () => {
    const testData = 'encrypted data';
    
    // Mock successful decryption
    const mockDecrypted = new ArrayBuffer(10);
    const mockDecryptedView = new Uint8Array(mockDecrypted);
    mockDecryptedView[0] = 65; // 'A'
    mockCrypto.subtle.decrypt.mockResolvedValue(mockDecrypted);
    
    const result = await clientEncryptionService.decryptClientData(testData);
    
    expect(result).toBeDefined();
  });

  it('should handle client object encryption without breaking the app', async () => {
    const testClient = {
      id: '123',
      name: 'Test Client',
      email: 'test@example.com',
    };
    
    // Mock successful encryption
    mockCrypto.subtle.encrypt.mockResolvedValue(new ArrayBuffer(32));
    
    const result = await clientEncryptionService.encryptClient(testClient);
    
    expect(result).toBeDefined();
    expect(result.id).toBe(testClient.id); // Non-sensitive fields should remain unchanged
  });

  it('should handle client object decryption without breaking the app', async () => {
    const testClient = {
      id: '123',
      name: 'encrypted_name',
      email: 'encrypted_email',
    };
    
    // Mock successful decryption
    const mockDecrypted = new ArrayBuffer(10);
    const mockDecryptedView = new Uint8Array(mockDecrypted);
    mockDecryptedView[0] = 65; // 'A'
    mockCrypto.subtle.decrypt.mockResolvedValue(mockDecrypted);
    
    const result = await clientEncryptionService.decryptClient(testClient);
    
    expect(result).toBeDefined();
    expect(result.id).toBe(testClient.id); // Non-sensitive fields should remain unchanged
  });

  it('should handle errors gracefully without breaking the app', async () => {
    // Mock encryption failure
    mockCrypto.subtle.encrypt.mockRejectedValue(new Error('Encryption failed'));
    
    await expect(clientEncryptionService.encryptClientData('test')).rejects.toThrow('Failed to encrypt client data');
  });

  it('should check browser compatibility without breaking the app', () => {
    // Test with crypto available
    expect(clientEncryptionService.constructor.isSupported()).toBe(true);
    
    // Test without crypto
    const originalCrypto = global.crypto;
    // @ts-ignore
    delete global.crypto;
    
    expect(clientEncryptionService.constructor.isSupported()).toBe(false);
    
    // Restore crypto
    Object.defineProperty(global, 'crypto', {
      value: originalCrypto,
      writable: true,
    });
  });
});
