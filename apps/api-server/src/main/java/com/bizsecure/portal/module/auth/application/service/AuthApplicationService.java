package com.bizsecure.portal.module.auth.application.service;

import com.bizsecure.portal.module.auth.application.dto.AuthResponse;
import com.bizsecure.portal.module.auth.application.dto.LoginRequest;
import com.bizsecure.portal.module.auth.application.dto.RegisterRequest;
import com.bizsecure.portal.module.auth.application.port.primary.LoginUseCase;
import com.bizsecure.portal.module.auth.application.port.primary.RegisterUseCase;
import com.bizsecure.portal.module.auth.application.port.secondary.UserRepositoryPort;
import com.bizsecure.portal.module.auth.domain.entity.User;
import com.bizsecure.portal.module.auth.domain.exception.InvalidCredentialsException;
import com.bizsecure.portal.module.auth.domain.exception.UserNotFoundException;
import com.bizsecure.portal.module.auth.domain.valueobject.Email;
import com.bizsecure.portal.module.auth.domain.valueobject.Password;
import com.bizsecure.portal.module.auth.domain.valueobject.UserRole;
import com.bizsecure.portal.security.JwtService;
import com.bizsecure.portal.common.validation.ValidationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
@Transactional
public class AuthApplicationService implements LoginUseCase, RegisterUseCase {
    
    private static final Logger logger = LoggerFactory.getLogger(AuthApplicationService.class);
    
    private final UserRepositoryPort userRepository;
    private final JwtService jwtService;
    private final ValidationService validationService;
    
    @Autowired
    public AuthApplicationService(UserRepositoryPort userRepository, JwtService jwtService, ValidationService validationService) {
        this.userRepository = userRepository;
        this.jwtService = jwtService;
        this.validationService = validationService;
    }
    
    @Override
    public AuthResponse login(LoginRequest request) {
        logger.info("Attempting login for email: {}", request.getEmail());
        
        // Validate request data
        ValidationService.ValidationResult emailValidation = validationService.validateEmail(request.getEmail(), "email");
        if (!emailValidation.isValid()) {
            logger.warn("Invalid email format in login request: {}", request.getEmail());
            throw new InvalidCredentialsException("Invalid email or password");
        }
        
        try {
            Email email = new Email(request.getEmail());
            User user = userRepository.findByEmail(email)
                    .orElseThrow(() -> new InvalidCredentialsException("Invalid email or password"));
            
            Password password = Password.fromHashed(user.getPassword().getHashedValue());
            if (!password.matches(request.getPassword())) {
                logger.warn("Invalid password attempt for email: {}", request.getEmail());
                throw new InvalidCredentialsException("Invalid email or password");
            }
            
            // Record login
            user.recordLogin();
            userRepository.save(user);
            
            // Generate JWT token
            String token = generateToken(user);
            
            logger.info("Successful login for user: {}", user.getId());
            return AuthResponse.from(user, token);
            
        } catch (IllegalArgumentException e) {
            logger.warn("Invalid email format: {}", request.getEmail());
            throw new InvalidCredentialsException("Invalid email or password");
        } catch (Exception e) {
            logger.error("Login error for email: {}", request.getEmail(), e);
            throw new InvalidCredentialsException("Login failed");
        }
    }
    
    @Override
    public AuthResponse register(RegisterRequest request) {
        logger.info("Attempting registration for email: {}", request.getEmail());
        
        // Validate request data
        ValidationService.ValidationResult emailValidation = validationService.validateEmail(request.getEmail(), "email");
        if (!emailValidation.isValid()) {
            logger.warn("Invalid email format in registration request: {}", request.getEmail());
            throw new IllegalArgumentException("Invalid email format");
        }
        
        ValidationService.ValidationResult passwordValidation = validationService.validatePassword(request.getPassword(), "password");
        if (!passwordValidation.isValid()) {
            logger.warn("Invalid password in registration request");
            throw new IllegalArgumentException("Password does not meet requirements");
        }
        
        ValidationService.ValidationResult nameValidation = validationService.validateName(request.getName(), "name");
        if (!nameValidation.isValid()) {
            logger.warn("Invalid name in registration request: {}", request.getName());
            throw new IllegalArgumentException("Invalid name format");
        }
        
        try {
            Email email = new Email(request.getEmail());
            
            // Check if user already exists
            if (userRepository.existsByEmail(email)) {
                logger.warn("Registration attempt with existing email: {}", request.getEmail());
                throw new IllegalArgumentException("User with this email already exists");
            }
            
            // Create new user
            Password password = new Password(request.getPassword());
            boolean hasExistingUsers = userRepository.hasAnyUsers();
            UserRole role = hasExistingUsers ? UserRole.USER : UserRole.ADMIN;
            User user = new User(email, password, request.getName(), role);
            
            // TODO: Create business if businessName is provided
            // This would require BusinessRepositoryPort
            
            // Save user
            User savedUser = userRepository.save(user);
            
            // Generate JWT token
            String token = generateToken(savedUser);
            
            logger.info("Successful registration for user: {}", savedUser.getId());
            return AuthResponse.from(savedUser, token);
            
        } catch (IllegalArgumentException e) {
            logger.warn("Registration validation error for email: {}", request.getEmail(), e);
            throw e;
        } catch (Exception e) {
            logger.error("Registration error for email: {}", request.getEmail(), e);
            throw new RuntimeException("Registration failed", e);
        }
    }
    
    private String generateToken(User user) {
        Map<String, Object> extraClaims = new HashMap<>();
        extraClaims.put("userId", user.getId().toString());
        extraClaims.put("role", user.getRole().getValue());
        if (user.getBusinessId() != null) {
            extraClaims.put("businessId", user.getBusinessId().toString());
        }
        
        // Create a UserDetails wrapper for JWT service
        UserDetails userDetails = org.springframework.security.core.userdetails.User.builder()
                .username(user.getEmail().getValue())
                .password(user.getPassword().getHashedValue())
                .authorities("ROLE_" + user.getRole().getValue().toUpperCase())
                .build();
        
        return jwtService.generateToken(userDetails, extraClaims);
    }
}
