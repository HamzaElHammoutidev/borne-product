package com.bizsecure.portal.module.auth.application.service;

import com.bizsecure.portal.module.auth.application.dto.ChangePasswordRequest;
import com.bizsecure.portal.module.auth.application.dto.UpdateProfileRequest;
import com.bizsecure.portal.module.auth.application.port.secondary.UserRepositoryPort;
import com.bizsecure.portal.module.auth.domain.entity.User;
import com.bizsecure.portal.module.auth.domain.valueobject.Email;
import com.bizsecure.portal.module.auth.domain.valueobject.Password;
import com.bizsecure.portal.module.auth.domain.valueobject.UserRole;
import com.bizsecure.portal.common.validation.ValidationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;
import static org.mockito.Mockito.lenient;

@ExtendWith(MockitoExtension.class)
class ProfileApplicationServiceTest {
    
    @Mock
    private UserRepositoryPort userRepository;
    
    @Mock
    private ValidationService validationService;
    
    @InjectMocks
    private ProfileApplicationService profileApplicationService;
    
    private User testUser;
    private UUID testUserId;
    
    @BeforeEach
    void setUp() {
        testUserId = UUID.randomUUID();
        testUser = new User(
            new Email("test@example.com"),
            new Password("TestPassword123"),
            "Test User",
            UserRole.USER
        );
        testUser.setId(testUserId);
        testUser.setCreatedAt(LocalDateTime.now());
        testUser.setUpdatedAt(LocalDateTime.now());
        
        // Setup default ValidationService mock behavior (lenient to avoid unnecessary stubbing)
        ValidationService.ValidationResult validResult = new ValidationService.ValidationResult(true, null);
        lenient().when(validationService.validateEmail(anyString(), anyString())).thenReturn(validResult);
        lenient().when(validationService.validateName(anyString(), anyString())).thenReturn(validResult);
    }
    
    @Test
    void getProfile_WhenUserExists_ShouldReturnUser() {
        // Given
        when(userRepository.findById(testUserId)).thenReturn(Optional.of(testUser));
        
        // When
        User result = profileApplicationService.getProfile(testUserId);
        
        // Then
        assertNotNull(result);
        assertEquals(testUser.getId(), result.getId());
        assertEquals(testUser.getEmail().getValue(), result.getEmail().getValue());
        assertEquals(testUser.getName(), result.getName());
        verify(userRepository).findById(testUserId);
    }
    
    @Test
    void getProfile_WhenUserNotFound_ShouldThrowException() {
        // Given
        when(userRepository.findById(testUserId)).thenReturn(Optional.empty());
        
        // When & Then
        IllegalArgumentException exception = assertThrows(
            IllegalArgumentException.class,
            () -> profileApplicationService.getProfile(testUserId)
        );
        
        assertEquals("User not found", exception.getMessage());
        verify(userRepository).findById(testUserId);
    }
    
    @Test
    void updateProfile_WhenValidRequest_ShouldUpdateUser() {
        // Given
        UpdateProfileRequest request = new UpdateProfileRequest("Updated Name", "updated@example.com");
        when(userRepository.findById(testUserId)).thenReturn(Optional.of(testUser));
        when(userRepository.findByEmail(any(Email.class))).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenReturn(testUser);
        
        // When
        User result = profileApplicationService.updateProfile(testUserId, request);
        
        // Then
        assertNotNull(result);
        verify(userRepository).findById(testUserId);
        verify(userRepository).findByEmail(any(Email.class));
        verify(userRepository).save(any(User.class));
    }
    
    @Test
    void updateProfile_WhenEmailAlreadyExists_ShouldThrowException() {
        // Given
        UpdateProfileRequest request = new UpdateProfileRequest("Updated Name", "existing@example.com");
        User existingUser = new User();
        existingUser.setId(UUID.randomUUID());
        
        when(userRepository.findById(testUserId)).thenReturn(Optional.of(testUser));
        when(userRepository.findByEmail(any(Email.class))).thenReturn(Optional.of(existingUser));
        
        // When & Then
        IllegalArgumentException exception = assertThrows(
            IllegalArgumentException.class,
            () -> profileApplicationService.updateProfile(testUserId, request)
        );
        
        assertEquals("Email already exists", exception.getMessage());
        verify(userRepository).findById(testUserId);
        verify(userRepository).findByEmail(any(Email.class));
        verify(userRepository, never()).save(any(User.class));
    }
    
    @Test
    void updateProfile_WhenUserNotFound_ShouldThrowException() {
        // Given
        UpdateProfileRequest request = new UpdateProfileRequest("Updated Name", "updated@example.com");
        when(userRepository.findById(testUserId)).thenReturn(Optional.empty());
        
        // When & Then
        IllegalArgumentException exception = assertThrows(
            IllegalArgumentException.class,
            () -> profileApplicationService.updateProfile(testUserId, request)
        );
        
        assertEquals("User not found", exception.getMessage());
        verify(userRepository).findById(testUserId);
        verify(userRepository, never()).findByEmail(any(Email.class));
        verify(userRepository, never()).save(any(User.class));
    }
    
    @Test
    void changePassword_WhenValidRequest_ShouldUpdatePassword() {
        // Given
        ChangePasswordRequest request = new ChangePasswordRequest(
            "TestPassword123",
            "NewPassword123",
            "NewPassword123"
        );
        
        when(userRepository.findById(testUserId)).thenReturn(Optional.of(testUser));
        when(userRepository.save(any(User.class))).thenReturn(testUser);
        
        // When
        assertDoesNotThrow(() -> profileApplicationService.changePassword(testUserId, request));
        
        // Then
        verify(userRepository).findById(testUserId);
        verify(userRepository).save(any(User.class));
    }
    
    @Test
    void changePassword_WhenPasswordsDoNotMatch_ShouldThrowException() {
        // Given
        ChangePasswordRequest request = new ChangePasswordRequest(
            "TestPassword123",
            "NewPassword123",
            "DifferentPassword123"
        );
        
        // When & Then
        IllegalArgumentException exception = assertThrows(
            IllegalArgumentException.class,
            () -> profileApplicationService.changePassword(testUserId, request)
        );
        
        assertEquals("New password and confirmation do not match", exception.getMessage());
        verify(userRepository, never()).findById(any(UUID.class));
        verify(userRepository, never()).save(any(User.class));
    }
    
    @Test
    void changePassword_WhenCurrentPasswordIncorrect_ShouldThrowException() {
        // Given
        ChangePasswordRequest request = new ChangePasswordRequest(
            "WrongPassword",
            "NewPassword123",
            "NewPassword123"
        );
        
        when(userRepository.findById(testUserId)).thenReturn(Optional.of(testUser));
        
        // When & Then
        IllegalArgumentException exception = assertThrows(
            IllegalArgumentException.class,
            () -> profileApplicationService.changePassword(testUserId, request)
        );
        
        assertEquals("Current password is incorrect", exception.getMessage());
        verify(userRepository).findById(testUserId);
        verify(userRepository, never()).save(any(User.class));
    }
    
    @Test
    void changePassword_WhenUserNotFound_ShouldThrowException() {
        // Given
        ChangePasswordRequest request = new ChangePasswordRequest(
            "TestPassword123",
            "NewPassword123",
            "NewPassword123"
        );
        
        when(userRepository.findById(testUserId)).thenReturn(Optional.empty());
        
        // When & Then
        IllegalArgumentException exception = assertThrows(
            IllegalArgumentException.class,
            () -> profileApplicationService.changePassword(testUserId, request)
        );
        
        assertEquals("User not found", exception.getMessage());
        verify(userRepository).findById(testUserId);
        verify(userRepository, never()).save(any(User.class));
    }
}
