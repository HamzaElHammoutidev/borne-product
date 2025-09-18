package com.bizsecure.portal.common.encryption;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.security.spec.KeySpec;
import java.util.Base64;

@Service
public class EncryptionService {
    
    private static final Logger logger = LoggerFactory.getLogger(EncryptionService.class);
    
    private final EncryptionConfig config;
    private final String masterKey;
    private final SecureRandom secureRandom;
    
    @Autowired
    public EncryptionService(EncryptionConfig config, 
                           @Value("${bizsecure.encryption.master-key:default-master-key-change-in-production}") String masterKey) {
        this.config = config;
        this.masterKey = masterKey;
        this.secureRandom = new SecureRandom();
        
        if ("default-master-key-change-in-production".equals(masterKey)) {
            logger.warn("Using default encryption master key! Change bizsecure.encryption.master-key in production!");
        }
    }
    
    /**
     * Encrypts sensitive client data using AES-GCM
     */
    public String encryptClientData(String plaintext) {
        if (plaintext == null || plaintext.trim().isEmpty()) {
            return plaintext;
        }
        
        try {
            // Generate random salt and IV
            byte[] salt = generateSalt();
            byte[] iv = generateIV();
            
            // Derive key from master key and salt
            SecretKey key = deriveKey(masterKey, salt);
            
            // Initialize cipher for encryption
            Cipher cipher = Cipher.getInstance(config.getTransformation());
            GCMParameterSpec gcmSpec = new GCMParameterSpec(config.getTagLength() * 8, iv);
            cipher.init(Cipher.ENCRYPT_MODE, key, gcmSpec);
            
            // Encrypt the data
            byte[] encryptedData = cipher.doFinal(plaintext.getBytes(StandardCharsets.UTF_8));
            
            // Combine salt + iv + encrypted data
            byte[] combined = new byte[salt.length + iv.length + encryptedData.length];
            System.arraycopy(salt, 0, combined, 0, salt.length);
            System.arraycopy(iv, 0, combined, salt.length, iv.length);
            System.arraycopy(encryptedData, 0, combined, salt.length + iv.length, encryptedData.length);
            
            return Base64.getEncoder().encodeToString(combined);
            
        } catch (Exception e) {
            logger.error("Failed to encrypt client data", e);
            throw new EncryptionException("Failed to encrypt client data", e);
        }
    }
    
    /**
     * Decrypts sensitive client data using AES-GCM
     */
    public String decryptClientData(String encryptedData) {
        if (encryptedData == null || encryptedData.trim().isEmpty()) {
            return encryptedData;
        }
        
        try {
            // Decode base64
            byte[] combined = Base64.getDecoder().decode(encryptedData);
            
            // Extract salt, IV, and encrypted data
            byte[] salt = new byte[config.getSaltLength()];
            byte[] iv = new byte[config.getIvLength()];
            byte[] encrypted = new byte[combined.length - salt.length - iv.length];
            
            System.arraycopy(combined, 0, salt, 0, salt.length);
            System.arraycopy(combined, salt.length, iv, 0, iv.length);
            System.arraycopy(combined, salt.length + iv.length, encrypted, 0, encrypted.length);
            
            // Derive key from master key and salt
            SecretKey key = deriveKey(masterKey, salt);
            
            // Initialize cipher for decryption
            Cipher cipher = Cipher.getInstance(config.getTransformation());
            GCMParameterSpec gcmSpec = new GCMParameterSpec(config.getTagLength() * 8, iv);
            cipher.init(Cipher.DECRYPT_MODE, key, gcmSpec);
            
            // Decrypt the data
            byte[] decryptedData = cipher.doFinal(encrypted);
            
            return new String(decryptedData, StandardCharsets.UTF_8);
            
        } catch (Exception e) {
            logger.error("Failed to decrypt client data", e);
            throw new EncryptionException("Failed to decrypt client data", e);
        }
    }
    
    /**
     * Generates a random salt for key derivation
     */
    private byte[] generateSalt() {
        byte[] salt = new byte[config.getSaltLength()];
        secureRandom.nextBytes(salt);
        return salt;
    }
    
    /**
     * Generates a random IV for encryption
     */
    private byte[] generateIV() {
        byte[] iv = new byte[config.getIvLength()];
        secureRandom.nextBytes(iv);
        return iv;
    }
    
    /**
     * Derives a secret key from the master key and salt using PBKDF2
     */
    private SecretKey deriveKey(String masterKey, byte[] salt) throws Exception {
        KeySpec spec = new PBEKeySpec(masterKey.toCharArray(), salt, 
                                    config.getKeyDerivationIterations(), config.getKeyLength());
        javax.crypto.SecretKeyFactory factory = javax.crypto.SecretKeyFactory.getInstance(config.getKeyDerivationAlgorithm());
        byte[] keyBytes = factory.generateSecret(spec).getEncoded();
        return new SecretKeySpec(keyBytes, config.getAlgorithm());
    }
    
    /**
     * Generates a new master key for production use
     */
    public String generateMasterKey() {
        try {
            KeyGenerator keyGenerator = KeyGenerator.getInstance(config.getAlgorithm());
            keyGenerator.init(config.getKeyLength());
            SecretKey key = keyGenerator.generateKey();
            return Base64.getEncoder().encodeToString(key.getEncoded());
        } catch (NoSuchAlgorithmException e) {
            logger.error("Failed to generate master key", e);
            throw new EncryptionException("Failed to generate master key", e);
        }
    }
    
    /**
     * Custom exception for encryption operations
     */
    public static class EncryptionException extends RuntimeException {
        public EncryptionException(String message, Throwable cause) {
            super(message, cause);
        }
    }
}
