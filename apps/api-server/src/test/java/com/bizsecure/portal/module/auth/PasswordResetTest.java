package com.bizsecure.portal.module.auth;

import com.bizsecure.portal.module.auth.application.dto.ForgotPasswordRequest;
import com.bizsecure.portal.module.auth.application.dto.ResetPasswordRequest;
import com.bizsecure.portal.module.auth.application.service.PasswordResetApplicationService;
import com.bizsecure.portal.module.auth.application.service.TokenGenerationService;
import com.bizsecure.portal.module.auth.domain.entity.User;
import com.bizsecure.portal.module.auth.domain.valueobject.Email;
import com.bizsecure.portal.module.auth.domain.valueobject.Password;
import com.bizsecure.portal.module.auth.domain.valueobject.UserRole;
import com.bizsecure.portal.module.auth.infrastructure.persistence.entity.PasswordResetTokenEntity;
import com.bizsecure.portal.module.auth.infrastructure.persistence.repository.PasswordResetTokenJpaRepository;
import com.bizsecure.portal.module.auth.application.port.secondary.UserRepositoryPort;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Tests for Password Reset Functionality (Phase 2)
 * 
 * Tests the password reset functionality including:
 * - Token generation and validation
 * - Password reset request flow
 * - Token-based password reset
 * - Security constraints and validation
 */
@ExtendWith(MockitoExtension.class)
class PasswordResetTest {

    @Mock
    private UserRepositoryPort userRepository;

    @Mock
    private PasswordResetTokenJpaRepository tokenRepository;

    private TokenGenerationService tokenGenerationService;
    private PasswordResetApplicationService passwordResetService;
    private User testUser;

    @BeforeEach
    void setUp() {
        tokenGenerationService = new TokenGenerationService();
        passwordResetService = new PasswordResetApplicationService(
            userRepository, tokenRepository, tokenGenerationService
        );

        testUser = new User(
            new Email("test@example.com"),
            new Password("OldPassword123!"),
            "Test User",
            UserRole.USER
        );
    }

    @Test
    void testTokenGeneration() {
        // Given: Token generation service
        // When: Generate a token
        String token1 = tokenGenerationService.generateResetToken();
        String token2 = tokenGenerationService.generateResetToken();

        // Then: Tokens should be different and valid
        assertNotNull(token1);
        assertNotNull(token2);
        assertNotEquals(token1, token2);
        assertTrue(token1.length() > 0);
        assertTrue(token2.length() > 0);
    }

    @Test
    void testTokenExpiration() {
        // Given: Token generation service
        // When: Calculate expiration time
        LocalDateTime expiration = tokenGenerationService.calculateExpirationTime();
        LocalDateTime now = LocalDateTime.now();

        // Then: Expiration should be 24 hours from now
        assertTrue(expiration.isAfter(now));
        assertTrue(expiration.isBefore(now.plusHours(25)));
    }

    @Test
    void testRequestPasswordReset_Success() {
        // Given: Active user
        when(userRepository.findByEmail(any(Email.class))).thenReturn(Optional.of(testUser));
        when(tokenRepository.save(any(PasswordResetTokenEntity.class))).thenReturn(new PasswordResetTokenEntity());

        ForgotPasswordRequest request = new ForgotPasswordRequest("test@example.com");

        // When: Request password reset
        assertDoesNotThrow(() -> passwordResetService.requestPasswordReset(request));

        // Then: Token should be generated and saved
        verify(userRepository).findByEmail(any(Email.class));
        verify(tokenRepository).deleteTokensByUserId(testUser.getId());
        verify(tokenRepository).save(any(PasswordResetTokenEntity.class));
    }

    @Test
    void testRequestPasswordReset_UserNotFound() {
        // Given: User not found
        when(userRepository.findByEmail(any(Email.class))).thenReturn(Optional.empty());

        ForgotPasswordRequest request = new ForgotPasswordRequest("nonexistent@example.com");

        // When: Request password reset
        // Then: Should throw exception
        assertThrows(IllegalArgumentException.class, 
            () -> passwordResetService.requestPasswordReset(request));
    }

    @Test
    void testRequestPasswordReset_InactiveUser() {
        // Given: Inactive user
        testUser.deactivate();
        when(userRepository.findByEmail(any(Email.class))).thenReturn(Optional.of(testUser));

        ForgotPasswordRequest request = new ForgotPasswordRequest("test@example.com");

        // When: Request password reset
        // Then: Should throw exception
        assertThrows(IllegalArgumentException.class, 
            () -> passwordResetService.requestPasswordReset(request));
    }

    @Test
    void testRequestPasswordReset_LockedUser() {
        // Given: Locked user
        testUser.lock();
        when(userRepository.findByEmail(any(Email.class))).thenReturn(Optional.of(testUser));

        ForgotPasswordRequest request = new ForgotPasswordRequest("test@example.com");

        // When: Request password reset
        // Then: Should throw exception
        assertThrows(IllegalArgumentException.class, 
            () -> passwordResetService.requestPasswordReset(request));
    }

    @Test
    void testResetPassword_Success() {
        // Given: Valid token and user
        String token = "valid-token";
        PasswordResetTokenEntity tokenEntity = new PasswordResetTokenEntity(
            token, testUser.getId(), LocalDateTime.now().plusHours(1)
        );
        
        when(tokenRepository.findValidTokenByToken(eq(token), any(LocalDateTime.class)))
            .thenReturn(Optional.of(tokenEntity));
        when(userRepository.findById(testUser.getId())).thenReturn(Optional.of(testUser));

        ResetPasswordRequest request = new ResetPasswordRequest(token, "NewPassword123!");

        // When: Reset password
        assertDoesNotThrow(() -> passwordResetService.resetPassword(request));

        // Then: Password should be updated and token marked as used
        verify(userRepository).findById(testUser.getId());
        verify(userRepository).save(any(User.class));
        verify(tokenRepository).markTokenAsUsed(token);
    }

    @Test
    void testResetPassword_InvalidToken() {
        // Given: Invalid token
        when(tokenRepository.findValidTokenByToken(anyString(), any(LocalDateTime.class)))
            .thenReturn(Optional.empty());

        ResetPasswordRequest request = new ResetPasswordRequest("invalid-token", "NewPassword123!");

        // When: Reset password
        // Then: Should throw exception
        assertThrows(IllegalArgumentException.class, 
            () -> passwordResetService.resetPassword(request));
    }

    @Test
    void testResetPassword_ExpiredToken() {
        // Given: Expired token
        String token = "expired-token";
        PasswordResetTokenEntity expiredToken = new PasswordResetTokenEntity(
            token, testUser.getId(), LocalDateTime.now().minusHours(1)
        );
        
        // Verify the token is actually expired
        assertTrue(expiredToken.isExpired());
        assertFalse(expiredToken.isValid());
        
        when(tokenRepository.findValidTokenByToken(eq(token), any(LocalDateTime.class)))
            .thenReturn(Optional.empty()); // Expired tokens are not returned by findValidTokenByToken

        ResetPasswordRequest request = new ResetPasswordRequest(token, "NewPassword123!");

        // When: Reset password
        // Then: Should throw exception
        assertThrows(IllegalArgumentException.class, 
            () -> passwordResetService.resetPassword(request));
    }

    @Test
    void testResetPassword_UsedToken() {
        // Given: Used token
        String token = "used-token";
        PasswordResetTokenEntity usedToken = new PasswordResetTokenEntity(
            token, testUser.getId(), LocalDateTime.now().plusHours(1)
        );
        usedToken.setUsed(true);
        
        when(tokenRepository.findValidTokenByToken(eq(token), any(LocalDateTime.class)))
            .thenReturn(Optional.empty()); // Used tokens are not returned by findValidTokenByToken

        ResetPasswordRequest request = new ResetPasswordRequest(token, "NewPassword123!");

        // When: Reset password
        // Then: Should throw exception
        assertThrows(IllegalArgumentException.class, 
            () -> passwordResetService.resetPassword(request));
    }

    @Test
    void testResetPassword_InactiveUser() {
        // Given: Valid token but inactive user
        String token = "valid-token";
        testUser.deactivate();
        PasswordResetTokenEntity tokenEntity = new PasswordResetTokenEntity(
            token, testUser.getId(), LocalDateTime.now().plusHours(1)
        );
        
        when(tokenRepository.findValidTokenByToken(eq(token), any(LocalDateTime.class)))
            .thenReturn(Optional.of(tokenEntity));
        when(userRepository.findById(testUser.getId())).thenReturn(Optional.of(testUser));

        ResetPasswordRequest request = new ResetPasswordRequest(token, "NewPassword123!");

        // When: Reset password
        // Then: Should throw exception
        assertThrows(IllegalArgumentException.class, 
            () -> passwordResetService.resetPassword(request));
    }

    @Test
    void testPasswordResetTokenEntity() {
        // Given: Token entity
        String token = "test-token";
        UUID userId = UUID.randomUUID();
        LocalDateTime expiresAt = LocalDateTime.now().plusHours(1);
        
        PasswordResetTokenEntity tokenEntity = new PasswordResetTokenEntity(token, userId, expiresAt);

        // Then: Entity should be valid
        assertEquals(token, tokenEntity.getToken());
        assertEquals(userId, tokenEntity.getUserId());
        assertEquals(expiresAt, tokenEntity.getExpiresAt());
        assertFalse(tokenEntity.getUsed());
        assertTrue(tokenEntity.isValid());
        assertFalse(tokenEntity.isExpired());
    }

    @Test
    void testPasswordResetTokenEntity_Expired() {
        // Given: Expired token entity
        String token = "expired-token";
        UUID userId = UUID.randomUUID();
        LocalDateTime expiresAt = LocalDateTime.now().minusHours(1);
        
        PasswordResetTokenEntity tokenEntity = new PasswordResetTokenEntity(token, userId, expiresAt);

        // Then: Entity should be expired
        assertTrue(tokenEntity.isExpired());
        assertFalse(tokenEntity.isValid());
        assertEquals(token, tokenEntity.getToken());
        assertEquals(userId, tokenEntity.getUserId());
        assertEquals(expiresAt, tokenEntity.getExpiresAt());
    }

    @Test
    void testPasswordResetTokenEntity_Used() {
        // Given: Used token entity
        String token = "used-token";
        UUID userId = UUID.randomUUID();
        LocalDateTime expiresAt = LocalDateTime.now().plusHours(1);
        
        PasswordResetTokenEntity tokenEntity = new PasswordResetTokenEntity(token, userId, expiresAt);
        tokenEntity.setUsed(true);

        // Then: Entity should be used
        assertTrue(tokenEntity.getUsed());
        assertFalse(tokenEntity.isValid());
    }
}
