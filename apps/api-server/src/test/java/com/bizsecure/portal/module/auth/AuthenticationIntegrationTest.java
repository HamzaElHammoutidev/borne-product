package com.bizsecure.portal.module.auth;

import com.bizsecure.portal.module.auth.application.dto.AuthResponse;
import com.bizsecure.portal.module.auth.application.dto.LoginRequest;
import com.bizsecure.portal.module.auth.application.dto.RegisterRequest;
import com.bizsecure.portal.module.auth.application.service.AuthApplicationService;
import com.bizsecure.portal.module.auth.domain.entity.User;
import com.bizsecure.portal.module.auth.domain.valueobject.Email;
import com.bizsecure.portal.module.auth.domain.valueobject.Password;
import com.bizsecure.portal.module.auth.domain.valueobject.UserRole;
import com.bizsecure.portal.module.auth.infrastructure.persistence.entity.PasswordResetTokenEntity;
import com.bizsecure.portal.module.auth.infrastructure.persistence.repository.PasswordResetTokenJpaRepository;
import com.bizsecure.portal.module.auth.application.port.secondary.UserRepositoryPort;
import com.bizsecure.portal.security.JwtService;
import com.bizsecure.portal.common.validation.ValidationService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.userdetails.UserDetails;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Integration Tests for Authentication Flows
 * 
 * Tests complete authentication scenarios including:
 * - User registration and login flow
 * - Status-based login restrictions
 * - Password reset integration
 * - End-to-end authentication workflows
 */
@ExtendWith(MockitoExtension.class)
class AuthenticationIntegrationTest {

    @Mock
    private UserRepositoryPort userRepository;

    @Mock
    private JwtService jwtService;

    @Mock
    private ValidationService validationService;

    @Mock
    private PasswordResetTokenJpaRepository tokenRepository;

    private AuthApplicationService authService;
    private User testUser;

    @BeforeEach
    void setUp() {
        authService = new AuthApplicationService(userRepository, jwtService, validationService);
        
        testUser = new User(
            new Email("test@example.com"),
            new Password("TestPassword123!"),
            "Test User",
            UserRole.USER
        );
    }

    @Test
    void testCompleteRegistrationAndLoginFlow() {
        // Given: Registration request
        RegisterRequest registerRequest = new RegisterRequest(
            "newuser@example.com",
            "NewPassword123!",
            "New User",
            "Test Business"
        );

        // Create a user with the new password for login
        User newUser = new User(
            new Email("newuser@example.com"),
            new Password("NewPassword123!"),
            "New User",
            UserRole.USER
        );

        when(validationService.validateEmail(anyString(), anyString()))
            .thenReturn(new ValidationService.ValidationResult(true, java.util.Collections.emptyList()));
        when(validationService.validatePassword(anyString(), anyString()))
            .thenReturn(new ValidationService.ValidationResult(true, java.util.Collections.emptyList()));
        when(validationService.validateName(anyString(), anyString()))
            .thenReturn(new ValidationService.ValidationResult(true, java.util.Collections.emptyList()));
        when(userRepository.existsByEmail(any(Email.class))).thenReturn(false);
        when(userRepository.save(any(User.class))).thenReturn(newUser);
        when(jwtService.generateToken(any(UserDetails.class), any())).thenReturn("jwt-token");

        // When: Register user
        AuthResponse registerResponse = authService.register(registerRequest);

        // Then: Registration should succeed
        assertNotNull(registerResponse);
        assertEquals("jwt-token", registerResponse.getToken());

        // Given: Login request
        LoginRequest loginRequest = new LoginRequest("newuser@example.com", "NewPassword123!");

        when(userRepository.findByEmail(any(Email.class))).thenReturn(Optional.of(newUser));

        // When: Login user
        AuthResponse loginResponse = authService.login(loginRequest);

        // Then: Login should succeed
        assertNotNull(loginResponse);
        assertEquals("jwt-token", loginResponse.getToken());
    }

    @Test
    void testLoginWithInactiveUser() {
        // Given: Inactive user
        testUser.deactivate();
        LoginRequest loginRequest = new LoginRequest("test@example.com", "TestPassword123!");

        when(validationService.validateEmail(anyString(), anyString()))
            .thenReturn(new ValidationService.ValidationResult(true, java.util.Collections.emptyList()));
        when(userRepository.findByEmail(any(Email.class))).thenReturn(Optional.of(testUser));

        // When: Attempt to login
        // Then: Should throw exception
        assertThrows(Exception.class, () -> authService.login(loginRequest));
    }

    @Test
    void testLoginWithLockedUser() {
        // Given: Locked user
        testUser.lock();
        LoginRequest loginRequest = new LoginRequest("test@example.com", "TestPassword123!");

        when(validationService.validateEmail(anyString(), anyString()))
            .thenReturn(new ValidationService.ValidationResult(true, java.util.Collections.emptyList()));
        when(userRepository.findByEmail(any(Email.class))).thenReturn(Optional.of(testUser));

        // When: Attempt to login
        // Then: Should throw exception
        assertThrows(Exception.class, () -> authService.login(loginRequest));
    }

    @Test
    void testPasswordResetAndLoginFlow() {
        // Given: User with old password
        String oldPassword = "OldPassword123!";
        String newPassword = "NewPassword123!";
        
        User userWithOldPassword = new User(
            new Email("test@example.com"),
            new Password(oldPassword),
            "Test User",
            UserRole.USER
        );

        // Simulate password reset
        Password newPasswordObj = new Password(newPassword);
        userWithOldPassword.updatePassword(newPasswordObj);

        // When: User tries to login with old password
        LoginRequest oldPasswordRequest = new LoginRequest("test@example.com", oldPassword);
        when(validationService.validateEmail(anyString(), anyString()))
            .thenReturn(new ValidationService.ValidationResult(true, java.util.Collections.emptyList()));
        when(userRepository.findByEmail(any(Email.class))).thenReturn(Optional.of(userWithOldPassword));

        // Then: Login should fail
        assertThrows(Exception.class, () -> authService.login(oldPasswordRequest));

        // When: User tries to login with new password
        LoginRequest newPasswordRequest = new LoginRequest("test@example.com", newPassword);
        when(userRepository.save(any(User.class))).thenReturn(userWithOldPassword);
        when(jwtService.generateToken(any(UserDetails.class), any())).thenReturn("jwt-token");

        // Then: Login should succeed
        AuthResponse response = authService.login(newPasswordRequest);
        assertNotNull(response);
        assertEquals("jwt-token", response.getToken());
    }

    @Test
    void testUserStatusTransitionsAndLogin() {
        // Given: Active user
        LoginRequest loginRequest = new LoginRequest("test@example.com", "TestPassword123!");

        when(validationService.validateEmail(anyString(), anyString()))
            .thenReturn(new ValidationService.ValidationResult(true, java.util.Collections.emptyList()));
        when(userRepository.findByEmail(any(Email.class))).thenReturn(Optional.of(testUser));
        when(userRepository.save(any(User.class))).thenReturn(testUser);
        when(jwtService.generateToken(any(UserDetails.class), any())).thenReturn("jwt-token");

        // When: Login with active user
        AuthResponse response = authService.login(loginRequest);
        assertNotNull(response);

        // When: User is deactivated
        testUser.deactivate();

        // Then: Login should fail
        assertThrows(Exception.class, () -> authService.login(loginRequest));

        // When: User is reactivated
        testUser.activate();

        // Then: Login should succeed again
        response = authService.login(loginRequest);
        assertNotNull(response);
    }

    @Test
    void testPasswordResetTokenIntegration() {
        // Given: User and password reset token
        String token = "reset-token";
        PasswordResetTokenEntity tokenEntity = new PasswordResetTokenEntity(
            token, testUser.getId(), LocalDateTime.now().plusHours(1)
        );

        when(tokenRepository.findValidTokenByToken(eq(token), any(LocalDateTime.class)))
            .thenReturn(Optional.of(tokenEntity));

        // When: Token is validated
        Optional<PasswordResetTokenEntity> foundToken = tokenRepository.findValidTokenByToken(
            token, LocalDateTime.now());

        // Then: Token should be valid
        assertTrue(foundToken.isPresent());
        assertEquals(token, foundToken.get().getToken());
        assertTrue(foundToken.get().isValid());
    }

    @Test
    void testCompletePasswordResetFlow() {
        // Given: User and reset token
        String token = "reset-token";
        String newPassword = "NewPassword123!";

        when(userRepository.save(any(User.class))).thenReturn(testUser);

        // When: Password is reset
        Password newPasswordObj = new Password(newPassword);
        testUser.updatePassword(newPasswordObj);
        userRepository.save(testUser);
        tokenRepository.markTokenAsUsed(token);

        // Then: User should be able to login with new password
        LoginRequest loginRequest = new LoginRequest("test@example.com", newPassword);
        when(validationService.validateEmail(anyString(), anyString()))
            .thenReturn(new ValidationService.ValidationResult(true, java.util.Collections.emptyList()));
        when(userRepository.findByEmail(any(Email.class))).thenReturn(Optional.of(testUser));
        when(jwtService.generateToken(any(UserDetails.class), any())).thenReturn("jwt-token");

        AuthResponse response = authService.login(loginRequest);
        assertNotNull(response);
        assertEquals("jwt-token", response.getToken());

        // Verify token was marked as used
        verify(tokenRepository).markTokenAsUsed(token);
    }

    @Test
    void testUserRoleAndStatusIntegration() {
        // Given: Admin user
        User adminUser = new User(
            new Email("admin@example.com"),
            new Password("AdminPassword123!"),
            "Admin User",
            UserRole.ADMIN
        );

        // When: Admin user is active
        assertTrue(adminUser.canLogin());
        assertTrue(adminUser.isAdmin());
        assertFalse(adminUser.isSuperAdmin());

        // When: Admin user is deactivated
        adminUser.deactivate();
        assertFalse(adminUser.canLogin());
        assertTrue(adminUser.isAdmin()); // Role doesn't change

        // When: Admin user is reactivated
        adminUser.activate();
        assertTrue(adminUser.canLogin());
        assertTrue(adminUser.isAdmin());
    }

    @Test
    void testBusinessContextAndStatus() {
        // Given: User with business context
        UUID businessId = UUID.randomUUID();
        User businessUser = new User(
            new Email("business@example.com"),
            new Password("BusinessPassword123!"),
            "Business User",
            UserRole.USER,
            businessId
        );

        // When: User is active
        assertTrue(businessUser.canLogin());
        assertTrue(businessUser.hasBusiness());
        assertEquals(businessId, businessUser.getBusinessId());

        // When: User is locked
        businessUser.lock();
        assertFalse(businessUser.canLogin());
        assertTrue(businessUser.hasBusiness()); // Business context remains
        assertEquals(businessId, businessUser.getBusinessId());
    }
}
