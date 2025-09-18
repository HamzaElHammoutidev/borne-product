package com.bizsecure.portal.module.auth.domain.valueobject;

import java.util.Objects;

public class UserRole {
    public static final UserRole SUPERADMIN = new UserRole("superadmin");
    public static final UserRole ADMIN = new UserRole("admin");
    public static final UserRole USER = new UserRole("user");
    
    private final String value;
    
    public UserRole(String value) {
        if (value == null || value.trim().isEmpty()) {
            throw new IllegalArgumentException("User role cannot be null or empty");
        }
        
        String trimmedValue = value.trim().toLowerCase();
        if (!isValidRole(trimmedValue)) {
            throw new IllegalArgumentException("Invalid user role: " + value);
        }
        
        this.value = trimmedValue;
    }
    
    private boolean isValidRole(String role) {
        return "superadmin".equals(role) || "admin".equals(role) || "user".equals(role);
    }
    
    public String getValue() {
        return value;
    }
    
    public boolean isSuperAdmin() {
        return "superadmin".equals(value);
    }
    
    public boolean isAdmin() {
        return "admin".equals(value);
    }
    
    public boolean isUser() {
        return "user".equals(value);
    }
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        UserRole userRole = (UserRole) o;
        return Objects.equals(value, userRole.value);
    }
    
    @Override
    public int hashCode() {
        return Objects.hash(value);
    }
    
    @Override
    public String toString() {
        return value;
    }
}








