package com.bizsecure.portal.module.auth.application.service;

import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;

@Service
public class TokenGenerationService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int TOKEN_LENGTH = 32; // 32 bytes = 256 bits
    private static final int EXPIRATION_HOURS = 24; // 24 hours expiration

    /**
     * Generate a secure random token for password reset
     * @return Base64 encoded secure random token
     */
    public String generateResetToken() {
        byte[] tokenBytes = new byte[TOKEN_LENGTH];
        SECURE_RANDOM.nextBytes(tokenBytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(tokenBytes);
    }

    /**
     * Calculate token expiration time
     * @return LocalDateTime representing when the token expires
     */
    public LocalDateTime calculateExpirationTime() {
        return LocalDateTime.now().plusHours(EXPIRATION_HOURS);
    }

    /**
     * Check if a token is expired
     * @param expirationTime the token expiration time
     * @return true if the token is expired
     */
    public boolean isTokenExpired(LocalDateTime expirationTime) {
        return LocalDateTime.now().isAfter(expirationTime);
    }
}





