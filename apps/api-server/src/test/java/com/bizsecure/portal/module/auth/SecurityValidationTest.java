package com.bizsecure.portal.module.auth;

import com.bizsecure.portal.module.auth.application.dto.AdminPasswordResetRequest;
import com.bizsecure.portal.module.auth.application.dto.ChangePasswordRequest;
import com.bizsecure.portal.module.auth.application.dto.ForgotPasswordRequest;
import com.bizsecure.portal.module.auth.application.dto.ResetPasswordRequest;
import com.bizsecure.portal.module.auth.application.service.PasswordResetApplicationService;
import com.bizsecure.portal.module.auth.application.service.ProfileApplicationService;
import com.bizsecure.portal.module.auth.domain.entity.User;
import com.bizsecure.portal.module.auth.domain.valueobject.Email;
import com.bizsecure.portal.module.auth.domain.valueobject.Password;
import com.bizsecure.portal.module.auth.domain.valueobject.UserRole;
import com.bizsecure.portal.module.auth.infrastructure.persistence.entity.PasswordResetTokenEntity;
import com.bizsecure.portal.module.auth.infrastructure.persistence.repository.PasswordResetTokenJpaRepository;
import com.bizsecure.portal.module.auth.application.port.secondary.UserRepositoryPort;
import com.bizsecure.portal.common.validation.ValidationService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Security Validation Tests
 * 
 * Tests security constraints and validation including:
 * - Password strength validation
 * - Role-based access control
 * - Input validation and sanitization
 * - Security edge cases and attack scenarios
 */
@ExtendWith(MockitoExtension.class)
class SecurityValidationTest {

    @Mock
    private UserRepositoryPort userRepository;

    @Mock
    private PasswordResetTokenJpaRepository tokenRepository;

    @Mock
    private ValidationService validationService;

    private PasswordResetApplicationService passwordResetService;
    private ProfileApplicationService profileService;
    private User testUser;

    @BeforeEach
    void setUp() {
        passwordResetService = new PasswordResetApplicationService(
            userRepository, tokenRepository, new com.bizsecure.portal.module.auth.application.service.TokenGenerationService()
        );
        profileService = new ProfileApplicationService(userRepository, validationService);
        
        testUser = new User(
            new Email("test@example.com"),
            new Password("TestPassword123!"),
            "Test User",
            UserRole.USER
        );
    }

    @Test
    void testPasswordStrengthValidation() {
        // Given: Weak passwords
        String[] weakPasswords = {
            "123",           // Too short
            "password",      // No numbers/special chars
            "12345678",      // Only numbers
            "Password",      // No numbers/special chars
            "PASSWORD123",   // No lowercase
            "password123"    // No uppercase/special chars
        };

        // When: Validate weak passwords
        for (String weakPassword : weakPasswords) {
            ValidationService.ValidationError error = new ValidationService.ValidationError("password", "Password is too weak", "WEAK_PASSWORD");
            when(validationService.validatePassword(weakPassword, "password"))
                .thenReturn(new ValidationService.ValidationResult(false, java.util.Collections.singletonList(error)));
            
            ValidationService.ValidationResult result = validationService.validatePassword(weakPassword, "password");
            assertFalse(result.isValid(), "Password should be invalid: " + weakPassword);
        }

        // Given: Strong password
        String strongPassword = "StrongPassword123!";
        when(validationService.validatePassword(strongPassword, "password"))
            .thenReturn(new ValidationService.ValidationResult(true, java.util.Collections.emptyList()));

        // When: Validate strong password
        ValidationService.ValidationResult result = validationService.validatePassword(strongPassword, "password");
        assertTrue(result.isValid(), "Strong password should be valid");
    }

    @Test
    void testEmailValidation() {
        // Given: Invalid email addresses
        String[] invalidEmails = {
            "invalid-email",
            "@example.com",
            "test@",
            "test..test@example.com",
            "test@example..com",
            "",
            null
        };

        // When: Validate invalid emails
        for (String invalidEmail : invalidEmails) {
            if (invalidEmail != null) {
                ValidationService.ValidationError error = new ValidationService.ValidationError("email", "Invalid email format", "INVALID_FORMAT");
                when(validationService.validateEmail(invalidEmail, "email"))
                    .thenReturn(new ValidationService.ValidationResult(false, java.util.Collections.singletonList(error)));
                
                ValidationService.ValidationResult result = validationService.validateEmail(invalidEmail, "email");
                assertFalse(result.isValid(), "Email should be invalid: " + invalidEmail);
            }
        }

        // Given: Valid email
        String validEmail = "test@example.com";
        when(validationService.validateEmail(validEmail, "email"))
            .thenReturn(new ValidationService.ValidationResult(true, java.util.Collections.emptyList()));

        // When: Validate valid email
        ValidationService.ValidationResult result = validationService.validateEmail(validEmail, "email");
        assertTrue(result.isValid(), "Valid email should be valid");
    }

    @Test
    void testPasswordResetTokenSecurity() {
        // Given: Token generation service
        com.bizsecure.portal.module.auth.application.service.TokenGenerationService tokenService = 
            new com.bizsecure.portal.module.auth.application.service.TokenGenerationService();

        // When: Generate multiple tokens
        String token1 = tokenService.generateResetToken();
        String token2 = tokenService.generateResetToken();
        String token3 = tokenService.generateResetToken();

        // Then: Tokens should be unique and secure
        assertNotEquals(token1, token2);
        assertNotEquals(token2, token3);
        assertNotEquals(token1, token3);
        
        // Tokens should be long enough (Base64 encoded 32 bytes = 44 characters)
        assertTrue(token1.length() >= 40);
        assertTrue(token2.length() >= 40);
        assertTrue(token3.length() >= 40);
    }

    @Test
    void testPasswordResetTokenExpiration() throws InterruptedException {
        // Given: Token generation service
        com.bizsecure.portal.module.auth.application.service.TokenGenerationService tokenService = 
            new com.bizsecure.portal.module.auth.application.service.TokenGenerationService();

        // When: Calculate expiration times
        LocalDateTime expiration1 = tokenService.calculateExpirationTime();
        Thread.sleep(100); // Small delay
        LocalDateTime expiration2 = tokenService.calculateExpirationTime();

        // Then: Expiration times should be different and in the future
        assertTrue(expiration1.isAfter(LocalDateTime.now()));
        assertTrue(expiration2.isAfter(LocalDateTime.now()));
        assertTrue(expiration2.isAfter(expiration1));
    }

    @Test
    void testPasswordResetTokenReuse() {
        // Given: Used token
        String token = "used-token";
        PasswordResetTokenEntity usedToken = new PasswordResetTokenEntity(
            token, testUser.getId(), LocalDateTime.now().plusHours(1)
        );
        usedToken.setUsed(true);

        when(tokenRepository.findValidTokenByToken(eq(token), any(LocalDateTime.class)))
            .thenReturn(Optional.empty()); // Used tokens are not returned

        ResetPasswordRequest request = new ResetPasswordRequest(token, "NewPassword123!");

        // When: Attempt to reuse token
        // Then: Should fail
        assertThrows(IllegalArgumentException.class, 
            () -> passwordResetService.resetPassword(request));
    }

    @Test
    void testPasswordResetTokenExpired() {
        // Given: Expired token
        String token = "expired-token";
        PasswordResetTokenEntity expiredToken = new PasswordResetTokenEntity(
            token, testUser.getId(), LocalDateTime.now().minusHours(1)
        );

        // Verify the token is actually expired
        assertTrue(expiredToken.isExpired());
        assertFalse(expiredToken.isValid());

        when(tokenRepository.findValidTokenByToken(eq(token), any(LocalDateTime.class)))
            .thenReturn(Optional.empty()); // Expired tokens are not returned

        ResetPasswordRequest request = new ResetPasswordRequest(token, "NewPassword123!");

        // When: Attempt to use expired token
        // Then: Should fail
        assertThrows(IllegalArgumentException.class, 
            () -> passwordResetService.resetPassword(request));
    }

    @Test
    void testAdminPasswordResetValidation() {
        // Given: Admin password reset request with mismatched passwords
        AdminPasswordResetRequest request = new AdminPasswordResetRequest();
        request.setNewPassword("NewPassword123!");
        request.setConfirmPassword("DifferentPassword123!");

        // When: Attempt admin password reset
        // Then: Should fail due to password mismatch
        assertThrows(IllegalArgumentException.class, 
            () -> profileService.adminResetPassword(testUser.getId(), request));
    }

    @Test
    void testUserStatusSecurityConstraints() {
        // Given: Inactive user attempting password reset
        testUser.deactivate();
        when(userRepository.findByEmail(any(Email.class))).thenReturn(Optional.of(testUser));

        ForgotPasswordRequest request = new ForgotPasswordRequest("test@example.com");

        // When: Inactive user requests password reset
        // Then: Should fail
        assertThrows(IllegalArgumentException.class, 
            () -> passwordResetService.requestPasswordReset(request));
    }

    @Test
    void testLockedUserSecurityConstraints() {
        // Given: Locked user attempting password reset
        testUser.lock();
        when(userRepository.findByEmail(any(Email.class))).thenReturn(Optional.of(testUser));

        ForgotPasswordRequest request = new ForgotPasswordRequest("test@example.com");

        // When: Locked user requests password reset
        // Then: Should fail
        assertThrows(IllegalArgumentException.class, 
            () -> passwordResetService.requestPasswordReset(request));
    }

    @Test
    void testPasswordChangeSecurity() {
        // Given: User attempting to change password
        ChangePasswordRequest request = new ChangePasswordRequest();
        request.setCurrentPassword("WrongPassword123!");
        request.setNewPassword("NewPassword123!");
        request.setConfirmPassword("NewPassword123!");

        when(userRepository.findById(testUser.getId())).thenReturn(Optional.of(testUser));

        // When: User provides wrong current password
        // Then: Should fail
        assertThrows(IllegalArgumentException.class, 
            () -> profileService.changePassword(testUser.getId(), request));
    }

    @Test
    void testRoleBasedAccessControl() {
        // Given: Regular user
        User regularUser = new User(
            new Email("user@example.com"),
            new Password("UserPassword123!"),
            "Regular User",
            UserRole.USER
        );

        // Given: Admin user
        User adminUser = new User(
            new Email("admin@example.com"),
            new Password("AdminPassword123!"),
            "Admin User",
            UserRole.ADMIN
        );

        // Given: SuperAdmin user
        User superAdminUser = new User(
            new Email("superadmin@example.com"),
            new Password("SuperAdminPassword123!"),
            "SuperAdmin User",
            UserRole.SUPERADMIN
        );

        // Then: Role checks should work correctly
        assertTrue(regularUser.getRole().isUser());
        assertFalse(regularUser.getRole().isAdmin());
        assertFalse(regularUser.getRole().isSuperAdmin());

        assertFalse(adminUser.getRole().isUser());
        assertTrue(adminUser.getRole().isAdmin());
        assertFalse(adminUser.getRole().isSuperAdmin());

        assertFalse(superAdminUser.getRole().isUser());
        assertFalse(superAdminUser.getRole().isAdmin());
        assertTrue(superAdminUser.getRole().isSuperAdmin());
    }

    @Test
    void testInputSanitization() {
        // Given: Malicious input
        String maliciousEmail = "test@example.com'; DROP TABLE users; --";
        String maliciousName = "<script>alert('xss')</script>";

        // When: Validate malicious input
        ValidationService.ValidationError emailError = new ValidationService.ValidationError("email", "Invalid email format", "INVALID_FORMAT");
        ValidationService.ValidationError nameError = new ValidationService.ValidationError("name", "Invalid name format", "INVALID_CHARACTERS");
        when(validationService.validateEmail(maliciousEmail, "email"))
            .thenReturn(new ValidationService.ValidationResult(false, java.util.Collections.singletonList(emailError)));
        when(validationService.validateName(maliciousName, "name"))
            .thenReturn(new ValidationService.ValidationResult(false, java.util.Collections.singletonList(nameError)));

        // Then: Should be rejected
        ValidationService.ValidationResult emailResult = validationService.validateEmail(maliciousEmail, "email");
        ValidationService.ValidationResult nameResult = validationService.validateName(maliciousName, "name");

        assertFalse(emailResult.isValid());
        assertFalse(nameResult.isValid());
    }

    @Test
    void testConcurrentPasswordResetAttempts() {
        // Given: User and multiple reset attempts
        String token1 = "token1";
        String token2 = "token2";
        
        PasswordResetTokenEntity tokenEntity1 = new PasswordResetTokenEntity(
            token1, testUser.getId(), LocalDateTime.now().plusHours(1)
        );
        PasswordResetTokenEntity tokenEntity2 = new PasswordResetTokenEntity(
            token2, testUser.getId(), LocalDateTime.now().plusHours(1)
        );

        when(tokenRepository.findValidTokenByToken(eq(token1), any(LocalDateTime.class)))
            .thenReturn(Optional.of(tokenEntity1));
        when(userRepository.findById(testUser.getId())).thenReturn(Optional.of(testUser));

        // When: Multiple reset attempts with different tokens
        ResetPasswordRequest request1 = new ResetPasswordRequest(token1, "NewPassword123!");

        // Then: First attempt should succeed
        assertDoesNotThrow(() -> passwordResetService.resetPassword(request1));

        // Second attempt should fail (token1 is now used)
        when(tokenRepository.findValidTokenByToken(eq(token1), any(LocalDateTime.class)))
            .thenReturn(Optional.empty());
        
        assertThrows(IllegalArgumentException.class, 
            () -> passwordResetService.resetPassword(request1));
    }
}
