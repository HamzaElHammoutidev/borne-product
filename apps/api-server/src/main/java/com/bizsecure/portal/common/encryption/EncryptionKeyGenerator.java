package com.bizsecure.portal.common.encryption;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.util.Base64;

/**
 * Utility class to generate secure encryption keys for production use
 * Run this as a standalone application to generate keys
 */
@Component
public class EncryptionKeyGenerator implements CommandLineRunner {
    
    private final EncryptionService encryptionService;
    
    public EncryptionKeyGenerator(EncryptionService encryptionService) {
        this.encryptionService = encryptionService;
    }
    
    @Override
    public void run(String... args) throws Exception {
        if (args.length > 0 && "generate-key".equals(args[0])) {
            generateAndPrintKey();
        }
    }
    
    /**
     * Generates a secure random encryption key
     */
    public static String generateSecureKey() {
        SecureRandom secureRandom = new SecureRandom();
        byte[] keyBytes = new byte[32]; // 256 bits
        secureRandom.nextBytes(keyBytes);
        return Base64.getEncoder().encodeToString(keyBytes);
    }
    
    /**
     * Generates a secure random encryption key with custom length
     */
    public static String generateSecureKey(int keyLengthBytes) {
        SecureRandom secureRandom = new SecureRandom();
        byte[] keyBytes = new byte[keyLengthBytes];
        secureRandom.nextBytes(keyBytes);
        return Base64.getEncoder().encodeToString(keyBytes);
    }
    
    /**
     * Generates and prints a new encryption key
     */
    private void generateAndPrintKey() {
        System.out.println("==========================================");
        System.out.println("ENCRYPTION KEY GENERATOR");
        System.out.println("==========================================");
        System.out.println();
        System.out.println("Generated secure encryption key:");
        System.out.println(generateSecureKey());
        System.out.println();
        System.out.println("Add this to your environment variables:");
        System.out.println("ENCRYPTION_MASTER_KEY=<generated-key>");
        System.out.println("REACT_APP_ENCRYPTION_MASTER_KEY=<generated-key>");
        System.out.println();
        System.out.println("IMPORTANT: Store this key securely and never commit it to version control!");
        System.out.println("==========================================");
    }
    
    /**
     * Main method for standalone key generation
     */
    public static void main(String[] args) {
        System.out.println("==========================================");
        System.out.println("ENCRYPTION KEY GENERATOR");
        System.out.println("==========================================");
        System.out.println();
        System.out.println("Generated secure encryption key:");
        System.out.println(generateSecureKey());
        System.out.println();
        System.out.println("Add this to your environment variables:");
        System.out.println("ENCRYPTION_MASTER_KEY=<generated-key>");
        System.out.println("REACT_APP_ENCRYPTION_MASTER_KEY=<generated-key>");
        System.out.println();
        System.out.println("IMPORTANT: Store this key securely and never commit it to version control!");
        System.out.println("==========================================");
    }
}
