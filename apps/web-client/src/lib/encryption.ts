/**
 * Simple encryption utilities for invoice data
 * These are basic obfuscation functions, not military-grade encryption
 */

/**
 * Simple encryption function (base64 encoding with URI encoding)
 * @param data - The data to encrypt
 * @returns Encrypted string
 */
export const encryptData = (data: string): string => {
  try {
    return btoa(encodeURIComponent(data));
  } catch (error) {
    console.error('Error encrypting data:', error);
    return data; // Return original data if encryption fails
  }
};

/**
 * Simple decryption function (base64 decoding with URI decoding)
 * @param encryptedData - The encrypted data to decrypt
 * @returns Decrypted string
 */
export const decryptData = (encryptedData: string): string => {
  try {
    return decodeURIComponent(atob(encryptedData));
  } catch (error) {
    console.error('Error decrypting data:', error);
    return encryptedData; // Return original data if decryption fails
  }
};

/**
 * Check if a string is likely encrypted (simple heuristic)
 * @param data - The data to check
 * @returns True if data appears to be encrypted
 */
export const isEncrypted = (data: string): boolean => {
  try {
    // Try to decode - if it works, it's likely encrypted
    atob(data);
    return true;
  } catch {
    return false;
  }
};

export default {
  encryptData,
  decryptData,
  isEncrypted,
};
