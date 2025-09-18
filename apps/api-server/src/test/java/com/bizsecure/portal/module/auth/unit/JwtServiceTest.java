package com.bizsecure.portal.module.auth.unit;

import com.bizsecure.portal.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

public class JwtServiceTest {

    private JwtService jwtService;
    private UserDetails userDetails;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService();
        
        // Set test values using reflection
        ReflectionTestUtils.setField(jwtService, "secretKey", "test-secret-key-for-jwt-testing-123456789");
        ReflectionTestUtils.setField(jwtService, "jwtExpiration", 86400000L); // 24 hours
        
        // Create test user
        userDetails = User.builder()
                .username("test@example.com")
                .password("hashedPassword")
                .authorities(Collections.emptyList())
                .build();
    }

    @Test
    void testGenerateToken() {
        // When
        String token = jwtService.generateToken(userDetails);

        // Then
        assertNotNull(token);
        assertFalse(token.isEmpty());
        assertTrue(token.split("\\.").length == 3); // JWT has 3 parts separated by dots
    }

    @Test
    void testGenerateTokenWithExtraClaims() {
        // Given
        Map<String, Object> extraClaims = new HashMap<>();
        extraClaims.put("userId", "123e4567-e89b-12d3-a456-426614174000");
        extraClaims.put("role", "user");

        // When
        String token = jwtService.generateToken(userDetails, extraClaims);

        // Then
        assertNotNull(token);
        assertFalse(token.isEmpty());
        assertTrue(token.split("\\.").length == 3);
    }

    @Test
    void testExtractUsername() {
        // Given
        String token = jwtService.generateToken(userDetails);

        // When
        String extractedUsername = jwtService.extractUsername(token);

        // Then
        assertEquals("test@example.com", extractedUsername);
    }

    @Test
    void testExtractExpiration() {
        // Given
        String token = jwtService.generateToken(userDetails);

        // When
        Date expiration = jwtService.extractExpiration(token);

        // Then
        assertNotNull(expiration);
        assertTrue(expiration.after(new Date()));
    }

    @Test
    void testValidateTokenWithValidToken() {
        // Given
        String token = jwtService.generateToken(userDetails);

        // When
        Boolean isValid = jwtService.validateToken(token, userDetails);

        // Then
        assertTrue(isValid);
    }

    @Test
    void testValidateTokenWithWrongUser() {
        // Given
        String token = jwtService.generateToken(userDetails);
        UserDetails wrongUser = User.builder()
                .username("wrong@example.com")
                .password("hashedPassword")
                .authorities(Collections.emptyList())
                .build();

        // When
        Boolean isValid = jwtService.validateToken(token, wrongUser);

        // Then
        assertFalse(isValid);
    }

    @Test
    void testValidateTokenWithoutUserDetails() {
        // Given
        String token = jwtService.generateToken(userDetails);

        // When
        Boolean isValid = jwtService.validateToken(token);

        // Then
        assertTrue(isValid);
    }

    @Test
    void testValidateInvalidToken() {
        // Given
        String invalidToken = "invalid.token.here";

        // When
        Boolean isValid = jwtService.validateToken(invalidToken);

        // Then
        assertFalse(isValid);
    }

    @Test
    void testExtractUserIdFromToken() {
        // Given
        Map<String, Object> extraClaims = new HashMap<>();
        extraClaims.put("userId", "123e4567-e89b-12d3-a456-426614174000");
        String token = jwtService.generateToken(userDetails, extraClaims);

        // When
        String userId = jwtService.extractUserId(token);

        // Then
        assertEquals("123e4567-e89b-12d3-a456-426614174000", userId);
    }

    @Test
    void testExtractBusinessIdFromToken() {
        // Given
        Map<String, Object> extraClaims = new HashMap<>();
        extraClaims.put("businessId", "business-123");
        String token = jwtService.generateToken(userDetails, extraClaims);

        // When
        String businessId = jwtService.extractBusinessId(token);

        // Then
        assertEquals("business-123", businessId);
    }

    @Test
    void testExtractUserRoleFromToken() {
        // Given
        Map<String, Object> extraClaims = new HashMap<>();
        extraClaims.put("role", "admin");
        String token = jwtService.generateToken(userDetails, extraClaims);

        // When
        String role = jwtService.extractUserRole(token);

        // Then
        assertEquals("admin", role);
    }
}
