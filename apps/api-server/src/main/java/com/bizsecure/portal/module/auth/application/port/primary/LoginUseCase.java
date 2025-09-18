package com.bizsecure.portal.module.auth.application.port.primary;

import com.bizsecure.portal.module.auth.application.dto.LoginRequest;
import com.bizsecure.portal.module.auth.application.dto.AuthResponse;

public interface LoginUseCase {
    AuthResponse login(LoginRequest request);
}








