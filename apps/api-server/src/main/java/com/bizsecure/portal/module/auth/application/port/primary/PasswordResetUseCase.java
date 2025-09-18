package com.bizsecure.portal.module.auth.application.port.primary;

import com.bizsecure.portal.module.auth.application.dto.ForgotPasswordRequest;
import com.bizsecure.portal.module.auth.application.dto.ResetPasswordRequest;

public interface PasswordResetUseCase {
    
    /**
     * Request password reset
     * @param request the forgot password request
     */
    void requestPasswordReset(ForgotPasswordRequest request);
    
    /**
     * Reset password with token
     * @param request the reset password request
     */
    void resetPassword(ResetPasswordRequest request);
}
