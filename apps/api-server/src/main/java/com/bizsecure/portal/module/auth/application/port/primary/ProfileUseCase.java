package com.bizsecure.portal.module.auth.application.port.primary;

import com.bizsecure.portal.module.auth.application.dto.ChangePasswordRequest;
import com.bizsecure.portal.module.auth.application.dto.UpdateProfileRequest;
import com.bizsecure.portal.module.auth.application.dto.AdminPasswordResetRequest;
import com.bizsecure.portal.module.auth.domain.entity.User;

import java.util.List;
import java.util.UUID;

public interface ProfileUseCase {
    
    /**
     * Get user profile by ID
     * @param userId the user ID
     * @return the user profile
     */
    User getProfile(UUID userId);
    
    /**
     * Update user profile
     * @param userId the user ID
     * @param request the update request
     * @return the updated user
     */
    User updateProfile(UUID userId, UpdateProfileRequest request);
    
    /**
     * Change user password
     * @param userId the user ID
     * @param request the password change request
     */
    void changePassword(UUID userId, ChangePasswordRequest request);
    
    /**
     * Delete/deactivate user account
     * @param userId the user ID
     */
    void deleteProfile(UUID userId);
    
    /**
     * Get all users (admin only)
     * @return list of all users
     */
    List<User> getAllUsers();
    
    /**
     * Get users by business ID (admin or business owner only)
     * @param businessId the business ID
     * @return list of users in the business
     */
    List<User> getUsersByBusinessId(UUID businessId);
    
    /**
     * Get user by ID (admin or business owner only)
     * @param userId the user ID
     * @return the user
     */
    User getUserById(UUID userId);
    
    /**
     * Delete user by ID (admin only)
     * @param userId the user ID
     */
    void deleteUserById(UUID userId);
    
    /**
     * Activate user account (admin only)
     * @param userId the user ID
     */
    void activateUser(UUID userId);
    
    /**
     * Deactivate user account (admin only)
     * @param userId the user ID
     */
    void deactivateUser(UUID userId);
    
    /**
     * Lock user account (admin only)
     * @param userId the user ID
     */
    void lockUser(UUID userId);
    
    /**
     * Unlock user account (admin only)
     * @param userId the user ID
     */
    void unlockUser(UUID userId);
    
    /**
     * Admin password reset (admin only)
     * @param userId the user ID
     * @param request the password reset request
     */
    void adminResetPassword(UUID userId, AdminPasswordResetRequest request);
}
