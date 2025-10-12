package com.bizsecure.portal.module.auth.application.service;

import com.bizsecure.portal.module.auth.application.dto.ForgotPasswordRequest;
import com.bizsecure.portal.module.auth.application.dto.ResetPasswordRequest;
import com.bizsecure.portal.module.auth.application.port.primary.PasswordResetUseCase;
import com.bizsecure.portal.module.auth.application.port.secondary.UserRepositoryPort;
import com.bizsecure.portal.module.auth.domain.entity.User;
import com.bizsecure.portal.module.auth.domain.valueobject.Email;
import com.bizsecure.portal.module.auth.domain.valueobject.Password;
import com.bizsecure.portal.module.auth.infrastructure.persistence.entity.PasswordResetTokenEntity;
import com.bizsecure.portal.module.auth.infrastructure.persistence.repository.PasswordResetTokenJpaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@Transactional
public class PasswordResetApplicationService implements PasswordResetUseCase {
    
    private static final Logger logger = LoggerFactory.getLogger(PasswordResetApplicationService.class);
    
    private final UserRepositoryPort userRepository;
    private final PasswordResetTokenJpaRepository tokenRepository;
    private final TokenGenerationService tokenGenerationService;
    
    @Autowired
    public PasswordResetApplicationService(UserRepositoryPort userRepository, 
                                         PasswordResetTokenJpaRepository tokenRepository,
                                         TokenGenerationService tokenGenerationService) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.tokenGenerationService = tokenGenerationService;
    }
    
    @Override
    public void requestPasswordReset(ForgotPasswordRequest request) {
        logger.info("Password reset requested for email: {}", request.getEmail());
        
        Email email = new Email(request.getEmail());
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found with this email"));
        
        // Check if user is active
        if (!user.canLogin()) {
            logger.warn("Password reset requested for inactive/locked user: {}", request.getEmail());
            throw new IllegalArgumentException("Account is inactive or locked");
        }
        
        // Invalidate any existing tokens for this user
        tokenRepository.deleteTokensByUserId(user.getId());
        
        // Generate new reset token
        String resetToken = tokenGenerationService.generateResetToken();
        LocalDateTime expiresAt = tokenGenerationService.calculateExpirationTime();
        
        // Store the token
        PasswordResetTokenEntity tokenEntity = new PasswordResetTokenEntity(resetToken, user.getId(), expiresAt);
        tokenRepository.save(tokenEntity);
        
        logger.info("Password reset token generated for user: {} (expires at: {})", 
                   user.getId(), expiresAt);
        
        // TODO: In a real implementation, send email with reset link
        // For V1, we'll just log the token (admin can use it directly)
        logger.info("Reset token for user {}: {}", user.getEmail().getValue(), resetToken);
    }
    
    @Override
    public void resetPassword(ResetPasswordRequest request) {
        logger.info("Password reset attempt with token");
        
        // Validate the reset token
        PasswordResetTokenEntity tokenEntity = tokenRepository.findValidTokenByToken(
                request.getToken(), LocalDateTime.now())
                .orElseThrow(() -> new IllegalArgumentException("Invalid or expired reset token"));
        
        // Find the user associated with the token
        User user = userRepository.findById(tokenEntity.getUserId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        
        // Check if user is still active
        if (!user.canLogin()) {
            logger.warn("Password reset attempted for inactive/locked user: {}", user.getEmail().getValue());
            throw new IllegalArgumentException("Account is inactive or locked");
        }
        
        // Update the password
        Password newPassword = new Password(request.getNewPassword());
        user.updatePassword(newPassword);
        userRepository.save(user);
        
        // Mark token as used
        tokenRepository.markTokenAsUsed(request.getToken());
        
        logger.info("Password reset successfully for user: {}", user.getId());
    }
}
