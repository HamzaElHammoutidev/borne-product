package com.bizsecure.portal.module.auth.application.service;

import com.bizsecure.portal.module.auth.application.dto.ChangePasswordRequest;
import com.bizsecure.portal.module.auth.application.dto.UpdateProfileRequest;
import com.bizsecure.portal.module.auth.application.dto.AdminPasswordResetRequest;
import com.bizsecure.portal.module.auth.application.port.primary.ProfileUseCase;
import com.bizsecure.portal.module.auth.application.port.secondary.UserRepositoryPort;
import com.bizsecure.portal.module.auth.domain.entity.User;
import com.bizsecure.portal.module.auth.domain.valueobject.Email;
import com.bizsecure.portal.module.auth.domain.valueobject.Password;
import com.bizsecure.portal.common.validation.ValidationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class ProfileApplicationService implements ProfileUseCase {
    
    private static final Logger logger = LoggerFactory.getLogger(ProfileApplicationService.class);
    
    private final UserRepositoryPort userRepository;
    private final ValidationService validationService;
    
    @Autowired
    public ProfileApplicationService(UserRepositoryPort userRepository, ValidationService validationService) {
        this.userRepository = userRepository;
        this.validationService = validationService;
    }
    
    @Override
    @Transactional(readOnly = true)
    public User getProfile(UUID userId) {
        logger.info("Getting profile for user: {}", userId);
        
        return userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }
    
    @Override
    public User updateProfile(UUID userId, UpdateProfileRequest request) {
        logger.info("Updating profile for user: {}", userId);
        
        // Validate request data
        ValidationService.ValidationResult emailValidation = validationService.validateEmail(request.getEmail(), "email");
        if (!emailValidation.isValid()) {
            logger.warn("Invalid email format in profile update request: {}", request.getEmail());
            throw new IllegalArgumentException("Invalid email format");
        }
        
        ValidationService.ValidationResult nameValidation = validationService.validateName(request.getName(), "name");
        if (!nameValidation.isValid()) {
            logger.warn("Invalid name in profile update request: {}", request.getName());
            throw new IllegalArgumentException("Invalid name format");
        }
        
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        
        // Validate email uniqueness if email is being changed
        if (!user.getEmail().getValue().equals(request.getEmail())) {
            Email newEmail = new Email(request.getEmail());
            if (userRepository.findByEmail(newEmail).isPresent()) {
                throw new IllegalArgumentException("Email already exists");
            }
            user.updateEmail(newEmail);
        }
        
        // Update name
        user.updateProfile(request.getName());
        
        User savedUser = userRepository.save(user);
        logger.info("Profile updated successfully for user: {}", userId);
        
        return savedUser;
    }
    
    @Override
    public void changePassword(UUID userId, ChangePasswordRequest request) {
        logger.info("Changing password for user: {}", userId);
        
        // Validate password confirmation
        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new IllegalArgumentException("New password and confirmation do not match");
        }
        
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        
        // Validate current password
        Password currentPassword = Password.fromHashed(user.getPassword().getHashedValue());
        if (!currentPassword.matches(request.getCurrentPassword())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        
        // Update password
        Password newPassword = new Password(request.getNewPassword());
        user.updatePassword(newPassword);
        
        userRepository.save(user);
        logger.info("Password changed successfully for user: {}", userId);
    }
    
    @Override
    public void deleteProfile(UUID userId) {
        logger.info("Deleting profile for user: {}", userId);
        
        userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        
        userRepository.deleteById(userId);
        logger.info("Profile deleted successfully for user: {}", userId);
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<User> getAllUsers() {
        logger.info("Getting all users");
        
        // Note: This should be restricted to admin users only
        // The security will be handled at the controller level
        return userRepository.findAll();
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<User> getUsersByBusinessId(UUID businessId) {
        logger.info("Getting users for business: {}", businessId);
        
        return userRepository.findByBusinessId(businessId);
    }
    
    @Override
    @Transactional(readOnly = true)
    public User getUserById(UUID userId) {
        logger.info("Getting user by ID: {}", userId);
        
        return userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }
    
    @Override
    public void deleteUserById(UUID userId) {
        logger.info("Deleting user by ID: {}", userId);
        
        userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        
        userRepository.deleteById(userId);
        logger.info("User deleted successfully: {}", userId);
    }
    
    @Override
    public void activateUser(UUID userId) {
        logger.info("Activating user: {}", userId);
        
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        
        user.activate();
        userRepository.save(user);
        logger.info("User activated successfully: {}", userId);
    }
    
    @Override
    public void deactivateUser(UUID userId) {
        logger.info("Deactivating user: {}", userId);
        
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        
        user.deactivate();
        userRepository.save(user);
        logger.info("User deactivated successfully: {}", userId);
    }
    
    @Override
    public void lockUser(UUID userId) {
        logger.info("Locking user: {}", userId);
        
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        
        user.lock();
        userRepository.save(user);
        logger.info("User locked successfully: {}", userId);
    }
    
    @Override
    public void unlockUser(UUID userId) {
        logger.info("Unlocking user: {}", userId);
        
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        
        user.unlock();
        userRepository.save(user);
        logger.info("User unlocked successfully: {}", userId);
    }
    
    @Override
    public void adminResetPassword(UUID userId, AdminPasswordResetRequest request) {
        logger.info("Admin password reset for user: {}", userId);
        
        // Validate password confirmation
        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new IllegalArgumentException("New password and confirmation do not match");
        }
        
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        
        // Update password
        Password newPassword = new Password(request.getNewPassword());
        user.updatePassword(newPassword);
        
        userRepository.save(user);
        logger.info("Admin password reset successfully for user: {}", userId);
    }
}
