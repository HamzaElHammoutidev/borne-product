package com.bizsecure.portal.module.auth.domain.valueobject;

import java.util.Objects;

/**
 * Value object representing user status
 */
public class UserStatus {
    
    public static final UserStatus ACTIVE = new UserStatus("active");
    public static final UserStatus INACTIVE = new UserStatus("inactive");
    public static final UserStatus LOCKED = new UserStatus("locked");
    
    private final String value;
    
    private UserStatus(String value) {
        if (value == null || value.trim().isEmpty()) {
            throw new IllegalArgumentException("User status cannot be null or empty");
        }
        
        String normalizedValue = value.toLowerCase().trim();
        if (!isValidStatus(normalizedValue)) {
            throw new IllegalArgumentException("Invalid user status: " + value);
        }
        
        this.value = normalizedValue;
    }
    
    public static UserStatus fromValue(String value) {
        return new UserStatus(value);
    }
    
    private boolean isValidStatus(String status) {
        return "active".equals(status) || 
               "inactive".equals(status) || 
               "locked".equals(status);
    }
    
    public String getValue() {
        return value;
    }
    
    public boolean isActive() {
        return "active".equals(value);
    }
    
    public boolean isInactive() {
        return "inactive".equals(value);
    }
    
    public boolean isLocked() {
        return "locked".equals(value);
    }
    
    public boolean canLogin() {
        return isActive();
    }
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        UserStatus that = (UserStatus) o;
        return Objects.equals(value, that.value);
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



