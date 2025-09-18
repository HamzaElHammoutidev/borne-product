package com.bizsecure.portal.module.auth.domain.valueobject;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Objects;

public class Password {
    private static final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(12);
    private final String hashedValue;
    
    public Password(String plainPassword) {
        if (plainPassword == null || plainPassword.trim().isEmpty()) {
            throw new IllegalArgumentException("Password cannot be null or empty");
        }
        
        if (plainPassword.length() < 8) {
            throw new IllegalArgumentException("Password must be at least 8 characters long");
        }
        
        if (!isStrongPassword(plainPassword)) {
            throw new IllegalArgumentException("Password must contain at least one uppercase letter, one lowercase letter, and one digit");
        }
        
        this.hashedValue = passwordEncoder.encode(plainPassword);
    }
    
    private Password(String hashedValue, boolean isHashed) {
        this.hashedValue = hashedValue;
    }
    
    public static Password fromHashed(String hashedValue) {
        return new Password(hashedValue, true);
    }
    
    private boolean isStrongPassword(String password) {
        boolean hasUpper = password.chars().anyMatch(Character::isUpperCase);
        boolean hasLower = password.chars().anyMatch(Character::isLowerCase);
        boolean hasDigit = password.chars().anyMatch(Character::isDigit);
        return hasUpper && hasLower && hasDigit;
    }
    
    public String getHashedValue() {
        return hashedValue;
    }
    
    public boolean matches(String plainPassword) {
        return passwordEncoder.matches(plainPassword, this.hashedValue);
    }
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Password password = (Password) o;
        return Objects.equals(hashedValue, password.hashedValue);
    }
    
    @Override
    public int hashCode() {
        return Objects.hash(hashedValue);
    }
    
    @Override
    public String toString() {
        return "Password{hashedValue='[PROTECTED]'}";
    }
}
