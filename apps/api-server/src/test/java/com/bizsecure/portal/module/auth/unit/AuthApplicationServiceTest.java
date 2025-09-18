package com.bizsecure.portal.module.auth.unit;

import com.bizsecure.portal.module.auth.application.dto.AuthResponse;
import com.bizsecure.portal.module.auth.application.dto.LoginRequest;
import com.bizsecure.portal.module.auth.application.dto.RegisterRequest;
import com.bizsecure.portal.module.auth.application.service.AuthApplicationService;
import com.bizsecure.portal.module.auth.application.port.secondary.UserRepositoryPort;
import com.bizsecure.portal.module.auth.domain.entity.User;
import com.bizsecure.portal.module.auth.domain.valueobject.Email;
import com.bizsecure.portal.module.auth.domain.valueobject.Password;
import com.bizsecure.portal.module.auth.domain.valueobject.UserRole;
import com.bizsecure.portal.module.auth.domain.exception.InvalidCredentialsException;
import com.bizsecure.portal.security.JwtService;
import com.bizsecure.portal.common.validation.ValidationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.userdetails.UserDetails;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class AuthApplicationServiceTest {

    @Mock
    private UserRepositoryPort userRepository;

    @Mock
    private JwtService jwtService;

    @Mock
    private ValidationService validationService;

    private AuthApplicationService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthApplicationService(userRepository, jwtService, validationService);
        ValidationService.ValidationResult validResult =
                new ValidationService.ValidationResult(true, Collections.emptyList());
        when(validationService.validateEmail(anyString(), anyString())).thenReturn(validResult);
        when(validationService.validatePassword(anyString(), anyString())).thenReturn(validResult);
        when(validationService.validateName(anyString(), anyString())).thenReturn(validResult);
    }

    @Test
    void testSuccessfulLogin() {
        // Given
        String email = "test@example.com";
        String password = "TestPassword123";
        String hashedPassword = "$2a$12$hashed_password";
        String token = "jwt-token";

        User user = createTestUser(email, hashedPassword);
        LoginRequest request = new LoginRequest(email, password);

        // Mock repository behavior
        when(userRepository.findByEmail(any(Email.class))).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenReturn(user);
        when(jwtService.generateToken(any(UserDetails.class), any())).thenReturn(token);

        // When
        AuthResponse response = authService.login(request);

        // Then
        assertNotNull(response);
        assertEquals(token, response.getToken());
        assertNotNull(response.getUser());
        assertEquals(email, response.getUser().getEmail());
        verify(userRepository).findByEmail(any(Email.class));
        verify(userRepository).save(any(User.class));
    }

    @Test
    void testLoginWithInvalidEmail() {
        // Given
        String email = "nonexistent@example.com";
        String password = "TestPassword123";
        LoginRequest request = new LoginRequest(email, password);

        when(userRepository.findByEmail(any(Email.class))).thenReturn(Optional.empty());

        // When & Then
        assertThrows(InvalidCredentialsException.class, () -> {
            authService.login(request);
        });
        
        verify(userRepository).findByEmail(any(Email.class));
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void testLoginWithInvalidPassword() {
        // Given
        String email = "test@example.com";
        String password = "WrongPassword";
        String hashedPassword = "$2a$12$different_hashed_password";
        
        User user = createTestUser(email, hashedPassword);
        LoginRequest request = new LoginRequest(email, password);

        when(userRepository.findByEmail(any(Email.class))).thenReturn(Optional.of(user));

        // When & Then
        assertThrows(InvalidCredentialsException.class, () -> {
            authService.login(request);
        });
        
        verify(userRepository).findByEmail(any(Email.class));
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void testSuccessfulRegistration() {
        // Given
        String email = "newuser@example.com";
        String password = "NewPassword123";
        String name = "New User";
        String businessName = "New Business";
        String token = "jwt-token";

        RegisterRequest request = new RegisterRequest(email, password, name, businessName);
        
        when(userRepository.existsByEmail(any(Email.class))).thenReturn(false);
        when(userRepository.hasAnyUsers()).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(jwtService.generateToken(any(UserDetails.class), any())).thenReturn(token);

        // When
        AuthResponse response = authService.register(request);

        // Then
        assertNotNull(response);
        assertEquals(token, response.getToken());
        assertNotNull(response.getUser());
        assertEquals(email, response.getUser().getEmail());
        assertEquals(name, response.getUser().getName());
        assertEquals(UserRole.ADMIN.getValue(), response.getUser().getRole());
        verify(userRepository).existsByEmail(any(Email.class));
        verify(userRepository).hasAnyUsers();
        verify(userRepository).save(any(User.class));
    }

    @Test
    void testRegistrationWithExistingEmail() {
        // Given
        String email = "existing@example.com";
        String password = "Password123";
        String name = "Test User";
        
        RegisterRequest request = new RegisterRequest(email, password, name, null);

        when(userRepository.existsByEmail(any(Email.class))).thenReturn(true);

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> {
            authService.register(request);
        });

        verify(userRepository).existsByEmail(any(Email.class));
        verify(userRepository, never()).hasAnyUsers();
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void testRegistrationWithInvalidEmail() {
        // Given
        String invalidEmail = "invalid-email";
        String password = "Password123";
        String name = "Test User";

        RegisterRequest request = new RegisterRequest(invalidEmail, password, name, null);

        ValidationService.ValidationResult invalidResult =
                new ValidationService.ValidationResult(false, Collections.emptyList());
        when(validationService.validateEmail(eq(invalidEmail), anyString())).thenReturn(invalidResult);

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> {
            authService.register(request);
        });

        verify(userRepository, never()).existsByEmail(any(Email.class));
        verify(userRepository, never()).hasAnyUsers();
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void testRegistrationAssignsUserRoleWhenUsersExist() {
        // Given
        String email = "anotheruser@example.com";
        String password = "AnotherPassword123";
        String name = "Another User";
        String token = "jwt-token";

        RegisterRequest request = new RegisterRequest(email, password, name, null);

        when(userRepository.existsByEmail(any(Email.class))).thenReturn(false);
        when(userRepository.hasAnyUsers()).thenReturn(true);
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(jwtService.generateToken(any(UserDetails.class), any())).thenReturn(token);

        // When
        AuthResponse response = authService.register(request);

        // Then
        assertNotNull(response);
        assertEquals(UserRole.USER.getValue(), response.getUser().getRole());
        verify(userRepository).existsByEmail(any(Email.class));
        verify(userRepository).hasAnyUsers();
        verify(userRepository).save(any(User.class));
    }

    private User createTestUser(String email, String hashedPassword) {
        Email userEmail = new Email(email);
        Password userPassword = Password.fromHashed(hashedPassword);
        UserRole userRole = UserRole.USER;
        String name = "Test User";
        
        return new User(userEmail, userPassword, name, userRole);
    }
}
