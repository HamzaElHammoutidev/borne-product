package com.bizsecure.portal.module.auth.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.module.auth.application.dto.AuthResponse;
import com.bizsecure.portal.module.auth.application.dto.ForgotPasswordRequest;
import com.bizsecure.portal.module.auth.application.dto.LoginRequest;
import com.bizsecure.portal.module.auth.application.dto.RegisterRequest;
import com.bizsecure.portal.module.auth.application.dto.ResetPasswordRequest;
import com.bizsecure.portal.module.auth.application.port.primary.LoginUseCase;
import com.bizsecure.portal.module.auth.application.port.primary.PasswordResetUseCase;
import com.bizsecure.portal.module.auth.application.port.primary.RegisterUseCase;
import com.bizsecure.portal.module.auth.application.port.secondary.UserRepositoryPort;
import com.bizsecure.portal.module.auth.domain.entity.User;
import com.bizsecure.portal.module.auth.domain.valueobject.Email;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;

@RestController
@RequestMapping("/auth")
@Tag(name = "Authentication", description = "Authentication and authorization endpoints")
public class AuthController extends BaseController {
    
    private static final Logger logger = LoggerFactory.getLogger(AuthController.class);
    
    private final LoginUseCase loginUseCase;
    private final RegisterUseCase registerUseCase;
    private final PasswordResetUseCase passwordResetUseCase;
    private final UserRepositoryPort userRepository;
    
    @Autowired
    public AuthController(LoginUseCase loginUseCase, RegisterUseCase registerUseCase, 
                         PasswordResetUseCase passwordResetUseCase, UserRepositoryPort userRepository) {
        this.loginUseCase = loginUseCase;
        this.registerUseCase = registerUseCase;
        this.passwordResetUseCase = passwordResetUseCase;
        this.userRepository = userRepository;
    }
    
    @PostMapping("/login")
    @Operation(
        summary = "User Login",
        description = "Authenticate a user with email and password. Returns JWT token for subsequent requests."
    )
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "Login successful",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "400", 
            description = "Invalid credentials or validation error",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "401", 
            description = "Authentication failed",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        try {
            logger.info("Login request received for email: {}", request.getEmail());
            AuthResponse response = loginUseCase.login(request);
            return successResponse("Login successful", response);
        } catch (Exception e) {
            logger.error("Login failed for email: {}", request.getEmail(), e);
            return errorResponse("Login failed: " + e.getMessage());
        }
    }
    
    @PostMapping("/register")
    @Operation(
        summary = "User Registration",
        description = "Register a new user account with email, password, and business information."
    )
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "201", 
            description = "Registration successful",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "400", 
            description = "Invalid input data or user already exists",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
        try {
            logger.info("Registration request received for email: {}", request.getEmail());
            AuthResponse response = registerUseCase.register(request);
            return createdResponse("Registration successful", response);
        } catch (IllegalArgumentException e) {
            logger.warn("Registration validation failed for email: {}", request.getEmail(), e);
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            logger.error("Registration failed for email: {}", request.getEmail(), e);
            return errorResponse("Registration failed: " + e.getMessage());
        }
    }
    
    @PostMapping("/forgot-password")
    @Operation(
        summary = "Request Password Reset",
        description = "Send a password reset email to the user's email address"
    )
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "Password reset email sent successfully",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "400", 
            description = "Invalid email address or user not found",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<String>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        try {
            logger.info("Password reset request received for email: {}", request.getEmail());
            passwordResetUseCase.requestPasswordReset(request);
            return successResponse("Password reset email sent successfully");
        } catch (IllegalArgumentException e) {
            logger.warn("Password reset validation failed for email: {}", request.getEmail(), e);
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            logger.error("Password reset request failed for email: {}", request.getEmail(), e);
            return errorResponse("Password reset request failed: " + e.getMessage());
        }
    }
    
    @PostMapping("/reset-password")
    @Operation(
        summary = "Reset Password",
        description = "Reset user password using the token received via email"
    )
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "Password reset successfully",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "400", 
            description = "Invalid token or password validation failed",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<String>> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        try {
            logger.info("Password reset attempt with token");
            passwordResetUseCase.resetPassword(request);
            return successResponse("Password reset successfully");
        } catch (IllegalArgumentException e) {
            logger.warn("Password reset validation failed", e);
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            logger.error("Password reset failed", e);
            return errorResponse("Password reset failed: " + e.getMessage());
        }
    }
    
    @GetMapping("/verify")
    @Operation(
        summary = "Verify JWT Token",
        description = "Verify the current JWT token and return user information"
    )
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "Token verified successfully",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "401", 
            description = "Invalid or expired token",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<AuthResponse.UserDto>> verifyToken() {
        try {
            // Get current user from security context (set by JWT filter)
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            
            if (authentication == null || !authentication.isAuthenticated() || 
                authentication instanceof AnonymousAuthenticationToken) {
                return errorResponse("Token verification failed");
            }
            
            String userEmail = authentication.getName();
            logger.info("Token verification for user: {}", userEmail);
            
            // Get user from repository to return full user data
            User user = userRepository.findByEmail(new Email(userEmail))
                    .orElseThrow(() -> new IllegalArgumentException("User not found"));
            
            return successResponse("Token verified successfully", AuthResponse.UserDto.from(user));
        } catch (Exception e) {
            logger.error("Token verification failed", e);
            return errorResponse("Token verification failed: " + e.getMessage());
        }
    }
    
    @GetMapping("/health")
    @Operation(
        summary = "Auth Service Health Check",
        description = "Check if the authentication service is running and healthy"
    )
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "Service is healthy",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<String>> health() {
        return successResponse("Auth service is healthy");
    }
}
