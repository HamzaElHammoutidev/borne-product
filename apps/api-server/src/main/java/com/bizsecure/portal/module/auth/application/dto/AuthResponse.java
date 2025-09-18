package com.bizsecure.portal.module.auth.application.dto;

import com.bizsecure.portal.module.auth.domain.entity.User;

import java.time.LocalDateTime;

public class AuthResponse {
    private String token;
    private UserDto user;
    
    public AuthResponse() {}
    
    public AuthResponse(String token, UserDto user) {
        this.token = token;
        this.user = user;
    }
    
    public static AuthResponse from(User user, String token) {
        return new AuthResponse(token, UserDto.from(user));
    }
    
    // Getters and Setters
    public String getToken() {
        return token;
    }
    
    public void setToken(String token) {
        this.token = token;
    }
    
    public UserDto getUser() {
        return user;
    }
    
    public void setUser(UserDto user) {
        this.user = user;
    }
    
    public static class UserDto {
        private String id;
        private String email;
        private String name;
        private String role;
        private String businessId;
        private LocalDateTime createdAt;
        private LocalDateTime lastLogin;
        
        public UserDto() {}
        
        public UserDto(String id, String email, String name, String role, String businessId, 
                      LocalDateTime createdAt, LocalDateTime lastLogin) {
            this.id = id;
            this.email = email;
            this.name = name;
            this.role = role;
            this.businessId = businessId;
            this.createdAt = createdAt;
            this.lastLogin = lastLogin;
        }
        
        public static UserDto from(User user) {
            return new UserDto(
                user.getId().toString(),
                user.getEmail().getValue(),
                user.getName(),
                user.getRole().getValue(),
                user.getBusinessId() != null ? user.getBusinessId().toString() : null,
                user.getCreatedAt(),
                user.getLastLogin()
            );
        }
        
        // Getters and Setters
        public String getId() {
            return id;
        }
        
        public void setId(String id) {
            this.id = id;
        }
        
        public String getEmail() {
            return email;
        }
        
        public void setEmail(String email) {
            this.email = email;
        }
        
        public String getName() {
            return name;
        }
        
        public void setName(String name) {
            this.name = name;
        }
        
        public String getRole() {
            return role;
        }
        
        public void setRole(String role) {
            this.role = role;
        }
        
        public String getBusinessId() {
            return businessId;
        }
        
        public void setBusinessId(String businessId) {
            this.businessId = businessId;
        }
        
        public LocalDateTime getCreatedAt() {
            return createdAt;
        }
        
        public void setCreatedAt(LocalDateTime createdAt) {
            this.createdAt = createdAt;
        }
        
        public LocalDateTime getLastLogin() {
            return lastLogin;
        }
        
        public void setLastLogin(LocalDateTime lastLogin) {
            this.lastLogin = lastLogin;
        }
    }
}








