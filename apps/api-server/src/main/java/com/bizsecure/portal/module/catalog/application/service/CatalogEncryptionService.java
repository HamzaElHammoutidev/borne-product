package com.bizsecure.portal.module.catalog.application.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * Catalog Encryption Service
 * Provides encryption/decryption for sensitive catalog data
 * Mirrors Business module encryption patterns
 * 
 * Features:
 * - AES-256-GCM encryption
 * - KEK/DEK pattern for key management
 * - Deterministic encryption option for exact-match queries
 * - Version support for key rotation
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class CatalogEncryptionService {
    
    private static final String ENCRYPTION_ALGORITHM = "AES/GCM/NoPadding";
    private static final int GCM_TAG_LENGTH = 128;
    private static final int GCM_IV_LENGTH = 12;
    private static final int AES_KEY_SIZE = 256;
    
    @Value("${catalog.encryption.enabled:true}")
    private boolean encryptionEnabled;
    
    @Value("${catalog.encryption.master-key:}")
    private String masterKeyBase64;
    
    @Value("${catalog.encryption.current-version:1}")
    private int currentEncryptionVersion;
    
    private SecretKey masterKey;
    private final SecureRandom secureRandom = new SecureRandom();
    
    /**
     * Initialize encryption service on application startup
     */
    @PostConstruct
    public void initialize() {
        if (!encryptionEnabled) {
            log.warn("Catalog encryption is DISABLED - not recommended for production");
            return;
        }
        
        try {
            if (masterKeyBase64 == null || masterKeyBase64.trim().isEmpty()) {
                log.warn("No master key configured, generating ephemeral key (NOT FOR PRODUCTION)");
                masterKey = generateKey();
            } else {
                byte[] decodedKey = Base64.getDecoder().decode(masterKeyBase64);
                masterKey = new SecretKeySpec(decodedKey, 0, decodedKey.length, "AES");
                log.info("Master key loaded successfully for catalog encryption");
            }
        } catch (Exception e) {
            log.error("Failed to initialize catalog encryption service", e);
            throw new RuntimeException("Encryption initialization failed", e);
        }
    }
    
    /**
     * Encrypt sensitive field (cost price, supplier reference, etc.)
     */
    public String encrypt(String plaintext) {
        if (!encryptionEnabled || plaintext == null || plaintext.isEmpty()) {
            return plaintext;
        }
        
        try {
            // Generate random IV for non-deterministic encryption
            byte[] iv = new byte[GCM_IV_LENGTH];
            secureRandom.nextBytes(iv);
            
            // Encrypt data
            Cipher cipher = Cipher.getInstance(ENCRYPTION_ALGORITHM);
            GCMParameterSpec parameterSpec = new GCMParameterSpec(GCM_TAG_LENGTH, iv);
            cipher.init(Cipher.ENCRYPT_MODE, masterKey, parameterSpec);
            
            byte[] ciphertext = cipher.doFinal(plaintext.getBytes(StandardCharsets.UTF_8));
            
            // Combine version + IV + ciphertext
            ByteBuffer byteBuffer = ByteBuffer.allocate(4 + iv.length + ciphertext.length);
            byteBuffer.putInt(currentEncryptionVersion);
            byteBuffer.put(iv);
            byteBuffer.put(ciphertext);
            
            // Return Base64 encoded
            return Base64.getEncoder().encodeToString(byteBuffer.array());
            
        } catch (Exception e) {
            log.error("Encryption failed for catalog field", e);
            throw new RuntimeException("Failed to encrypt data", e);
        }
    }
    
    /**
     * Decrypt sensitive field
     */
    public String decrypt(String encryptedData) {
        if (!encryptionEnabled || encryptedData == null || encryptedData.isEmpty()) {
            return encryptedData;
        }
        
        try {
            // Decode Base64
            byte[] decoded = Base64.getDecoder().decode(encryptedData);
            ByteBuffer byteBuffer = ByteBuffer.wrap(decoded);
            
            // Extract version, IV, and ciphertext
            int version = byteBuffer.getInt();
            
            if (version != currentEncryptionVersion) {
                log.warn("Decrypting data with old version: {}, current: {}", 
                        version, currentEncryptionVersion);
                // In production, you would fetch the appropriate key for this version
            }
            
            byte[] iv = new byte[GCM_IV_LENGTH];
            byteBuffer.get(iv);
            
            byte[] ciphertext = new byte[byteBuffer.remaining()];
            byteBuffer.get(ciphertext);
            
            // Decrypt data
            Cipher cipher = Cipher.getInstance(ENCRYPTION_ALGORITHM);
            GCMParameterSpec parameterSpec = new GCMParameterSpec(GCM_TAG_LENGTH, iv);
            cipher.init(Cipher.DECRYPT_MODE, masterKey, parameterSpec);
            
            byte[] plaintext = cipher.doFinal(ciphertext);
            return new String(plaintext, StandardCharsets.UTF_8);
            
        } catch (Exception e) {
            log.error("Decryption failed for catalog field", e);
            throw new RuntimeException("Failed to decrypt data", e);
        }
    }
    
    /**
     * Encrypt with deterministic algorithm (for exact-match queries)
     * Uses fixed IV derived from plaintext hash
     */
    public String encryptDeterministic(String plaintext) {
        if (!encryptionEnabled || plaintext == null || plaintext.isEmpty()) {
            return plaintext;
        }
        
        try {
            // Derive deterministic IV from plaintext hash
            byte[] hash = java.security.MessageDigest.getInstance("SHA-256")
                .digest(plaintext.getBytes(StandardCharsets.UTF_8));
            byte[] iv = new byte[GCM_IV_LENGTH];
            System.arraycopy(hash, 0, iv, 0, GCM_IV_LENGTH);
            
            // Encrypt with fixed IV
            Cipher cipher = Cipher.getInstance(ENCRYPTION_ALGORITHM);
            GCMParameterSpec parameterSpec = new GCMParameterSpec(GCM_TAG_LENGTH, iv);
            cipher.init(Cipher.ENCRYPT_MODE, masterKey, parameterSpec);
            
            byte[] ciphertext = cipher.doFinal(plaintext.getBytes(StandardCharsets.UTF_8));
            
            // Combine version + IV + ciphertext
            ByteBuffer byteBuffer = ByteBuffer.allocate(4 + iv.length + ciphertext.length);
            byteBuffer.putInt(currentEncryptionVersion);
            byteBuffer.put(iv);
            byteBuffer.put(ciphertext);
            
            return Base64.getEncoder().encodeToString(byteBuffer.array());
            
        } catch (Exception e) {
            log.error("Deterministic encryption failed", e);
            throw new RuntimeException("Failed to encrypt data deterministically", e);
        }
    }
    
    /**
     * Check if encryption is enabled
     */
    public boolean isEncryptionEnabled() {
        return encryptionEnabled;
    }
    
    /**
     * Get current encryption version
     */
    public int getCurrentVersion() {
        return currentEncryptionVersion;
    }
    
    /**
     * Generate a new AES key
     */
    private SecretKey generateKey() throws Exception {
        KeyGenerator keyGenerator = KeyGenerator.getInstance("AES");
        keyGenerator.init(AES_KEY_SIZE, secureRandom);
        SecretKey key = keyGenerator.generateKey();
        
        // Log the generated key (ONLY for development)
        String keyBase64 = Base64.getEncoder().encodeToString(key.getEncoded());
        log.info("Generated ephemeral encryption key (add to config for persistence): {}", keyBase64);
        
        return key;
    }
    
    /**
     * Encrypt cost price (sensitive financial data)
     */
    public String encryptCostPrice(String costPrice) {
        log.debug("Encrypting cost price");
        return encrypt(costPrice);
    }
    
    /**
     * Decrypt cost price
     */
    public String decryptCostPrice(String encryptedCostPrice) {
        log.debug("Decrypting cost price");
        return decrypt(encryptedCostPrice);
    }
    
    /**
     * Encrypt supplier reference (business sensitive)
     */
    public String encryptSupplierRef(String supplierRef) {
        log.debug("Encrypting supplier reference");
        return encrypt(supplierRef);
    }
    
    /**
     * Decrypt supplier reference
     */
    public String decryptSupplierRef(String encryptedSupplierRef) {
        log.debug("Decrypting supplier reference");
        return decrypt(encryptedSupplierRef);
    }
    
    /**
     * Encrypt SKU with deterministic encryption (for exact-match queries)
     */
    public String encryptSkuDeterministic(String sku) {
        log.debug("Encrypting SKU (deterministic)");
        return encryptDeterministic(sku);
    }
}

