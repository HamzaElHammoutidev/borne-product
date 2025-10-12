package com.bizsecure.portal.module.auth.unit;

import com.bizsecure.portal.module.auth.application.dto.ChangePasswordRequest;
import com.bizsecure.portal.module.auth.application.dto.UpdateProfileRequest;
import com.bizsecure.portal.module.auth.application.service.ProfileApplicationService;
import com.bizsecure.portal.module.auth.application.port.secondary.UserRepositoryPort;
import com.bizsecure.portal.module.auth.domain.entity.User;
import com.bizsecure.portal.module.auth.domain.valueobject.Email;
import com.bizsecure.portal.module.auth.domain.valueobject.Password;
import com.bizsecure.portal.module.auth.domain.valueobject.UserRole;
import com.bizsecure.portal.common.validation.ValidationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class UserProfileServiceTest {

    @Mock
    private UserRepositoryPort userRepository;

    @Mock
    private ValidationService validationService;

    private ProfileApplicationService profileService;

    private UUID testUserId;
    private User testUser;

    @BeforeEach
    void setUp() {
        profileService = new ProfileApplicationService(userRepository, validationService);
        
        testUserId = UUID.randomUUID();
        testUser = createTestUser(testUserId, "test@example.com", "hashedPassword", "Test User");
        
        // Setup default ValidationService mock behavior
        ValidationService.ValidationResult validResult = new ValidationService.ValidationResult(true, null);
        when(validationService.validateEmail(anyString(), anyString())).thenReturn(validResult);
        when(validationService.validateName(anyString(), anyString())).thenReturn(validResult);
    }

    @Test
    void testGetProfile_Success() {
        // Given
        when(userRepository.findById(testUserId)).thenReturn(Optional.of(testUser));

        // When
        User result = profileService.getProfile(testUserId);

        // Then
        assertNotNull(result);
        assertEquals(testUser.getId(), result.getId());
        assertEquals(testUser.getEmail().getValue(), result.getEmail().getValue());
        assertEquals(testUser.getName(), result.getName());
        verify(userRepository).findById(testUserId);
    }

    @Test
    void testGetProfile_UserNotFound() {
        // Given
        when(userRepository.findById(testUserId)).thenReturn(Optional.empty());

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> {
            profileService.getProfile(testUserId);
        });
        
        verify(userRepository).findById(testUserId);
    }

    @Test
    void testUpdateProfile_Success() {
        // Given
        String newName = "Updated User";
        String newEmail = "updated@example.com";
        UpdateProfileRequest request = new UpdateProfileRequest(newName, newEmail);
        
        when(userRepository.findById(testUserId)).thenReturn(Optional.of(testUser));
        when(userRepository.findByEmail(any(Email.class))).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // When
        User result = profileService.updateProfile(testUserId, request);

        // Then
        assertNotNull(result);
        assertEquals(newName, result.getName());
        assertEquals(newEmail, result.getEmail().getValue());
        verify(userRepository).findById(testUserId);
        verify(userRepository).findByEmail(any(Email.class));
        verify(userRepository).save(any(User.class));
    }

    @Test
    void testUpdateProfile_UserNotFound() {
        // Given
        UpdateProfileRequest request = new UpdateProfileRequest("New Name", "new@example.com");
        when(userRepository.findById(testUserId)).thenReturn(Optional.empty());

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> {
            profileService.updateProfile(testUserId, request);
        });
        
        verify(userRepository).findById(testUserId);
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void testUpdateProfile_EmailAlreadyExists() {
        // Given
        String newEmail = "existing@example.com";
        UpdateProfileRequest request = new UpdateProfileRequest("New Name", newEmail);
        User anotherUser = createTestUser(UUID.randomUUID(), newEmail, "hashedPassword", "Another User");
        
        when(userRepository.findById(testUserId)).thenReturn(Optional.of(testUser));
        when(userRepository.findByEmail(any(Email.class))).thenReturn(Optional.of(anotherUser));

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> {
            profileService.updateProfile(testUserId, request);
        });
        
        verify(userRepository).findById(testUserId);
        verify(userRepository).findByEmail(any(Email.class));
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void testUpdateProfile_SameEmail() {
        // Given
        String sameName = "Updated Name";
        String sameEmail = testUser.getEmail().getValue();
        UpdateProfileRequest request = new UpdateProfileRequest(sameName, sameEmail);
        
        when(userRepository.findById(testUserId)).thenReturn(Optional.of(testUser));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // When
        User result = profileService.updateProfile(testUserId, request);

        // Then
        assertNotNull(result);
        assertEquals(sameName, result.getName());
        assertEquals(sameEmail, result.getEmail().getValue());
        verify(userRepository).findById(testUserId);
        verify(userRepository, never()).findByEmail(any(Email.class)); // Should not check email uniqueness
        verify(userRepository).save(any(User.class));
    }

    @Test
    void testChangePassword_Success() {
        // Given
        String currentPassword = "currentPassword";
        String newPassword = "newPassword123";
        ChangePasswordRequest request = new ChangePasswordRequest(currentPassword, newPassword, newPassword);
        
        when(userRepository.findById(testUserId)).thenReturn(Optional.of(testUser));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // When
        assertDoesNotThrow(() -> {
            profileService.changePassword(testUserId, request);
        });

        // Then
        verify(userRepository).findById(testUserId);
        verify(userRepository).save(any(User.class));
    }

    @Test
    void testChangePassword_UserNotFound() {
        // Given
        ChangePasswordRequest request = new ChangePasswordRequest("currentPassword", "newPassword123", "newPassword123");
        when(userRepository.findById(testUserId)).thenReturn(Optional.empty());

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> {
            profileService.changePassword(testUserId, request);
        });
        
        verify(userRepository).findById(testUserId);
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void testChangePassword_InvalidCurrentPassword() {
        // Given
        String wrongCurrentPassword = "wrongPassword";
        String newPassword = "newPassword123";
        ChangePasswordRequest request = new ChangePasswordRequest(wrongCurrentPassword, newPassword, newPassword);
        
        when(userRepository.findById(testUserId)).thenReturn(Optional.of(testUser));

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> {
            profileService.changePassword(testUserId, request);
        });
        
        verify(userRepository).findById(testUserId);
        verify(userRepository, never()).save(any(User.class));
    }

    private User createTestUser(UUID userId, String email, String hashedPassword, String name) {
        Email userEmail = new Email(email);
        Password userPassword = Password.fromHashed(hashedPassword);
        UserRole userRole = UserRole.USER;
        
        User user = new User(userEmail, userPassword, name, userRole);
        // Use reflection to set the ID for testing purposes
        try {
            java.lang.reflect.Field idField = User.class.getDeclaredField("id");
            idField.setAccessible(true);
            idField.set(user, userId);
        } catch (Exception e) {
            // If reflection fails, just return the user as is
        }
        return user;
    }
}
