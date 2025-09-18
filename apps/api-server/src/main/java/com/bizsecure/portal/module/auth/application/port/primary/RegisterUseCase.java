package com.bizsecure.portal.module.auth.application.port.primary;

import com.bizsecure.portal.module.auth.application.dto.RegisterRequest;
import com.bizsecure.portal.module.auth.application.dto.AuthResponse;

public interface RegisterUseCase {
    AuthResponse register(RegisterRequest request);
}








