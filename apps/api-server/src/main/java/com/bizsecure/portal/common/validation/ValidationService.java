package com.bizsecure.portal.common.validation;

import com.bizsecure.portal.common.ValidationUtils;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/**
 * Comprehensive validation service for enterprise-level data validation
 * Provides centralized validation logic with detailed error reporting
 */
@Service
public class ValidationService {
    
    // Enhanced validation patterns
    private static final Pattern STRONG_PASSWORD_PATTERN = Pattern.compile(
        "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$"
    );
    
    private static final Pattern BUSINESS_IDENTIFIER_PATTERN = Pattern.compile(
        "^[A-Z0-9\\-]{2,20}$"
    );
    
    private static final Pattern DOCUMENT_NUMBER_PATTERN = Pattern.compile(
        "^[A-Z0-9\\-]{1,50}$"
    );
    
    private static final Pattern URL_PATTERN = Pattern.compile(
        "^(https?://)?([\\da-z\\.-]+)\\.([a-z\\.]{2,6})([/\\w \\.-]*)*/?$"
    );
    
    /**
     * Validation result containing success status and error details
     */
    public static class ValidationResult {
        private final boolean valid;
        private final List<ValidationError> errors;
        
        public ValidationResult(boolean valid, List<ValidationError> errors) {
            this.valid = valid;
            this.errors = errors != null ? errors : new ArrayList<>();
        }
        
        public boolean isValid() {
            return valid;
        }
        
        public List<ValidationError> getErrors() {
            return errors;
        }
        
        public boolean hasErrors() {
            return !errors.isEmpty();
        }
    }
    
    /**
     * Validation error with field and message details
     */
    public static class ValidationError {
        private final String field;
        private final String message;
        private final String code;
        
        public ValidationError(String field, String message, String code) {
            this.field = field;
            this.message = message;
            this.code = code;
        }
        
        public String getField() {
            return field;
        }
        
        public String getMessage() {
            return message;
        }
        
        public String getCode() {
            return code;
        }
    }
    
    /**
     * Validates email with comprehensive checks
     */
    public ValidationResult validateEmail(String email, String fieldName) {
        List<ValidationError> errors = new ArrayList<>();
        
        if (email == null || email.trim().isEmpty()) {
            errors.add(new ValidationError(fieldName, "Email is required", "REQUIRED"));
        } else {
            if (!ValidationUtils.isValidEmail(email)) {
                errors.add(new ValidationError(fieldName, "Please enter a valid email address", "INVALID_FORMAT"));
            }
            if (email.length() > 255) {
                errors.add(new ValidationError(fieldName, "Email must not exceed 255 characters", "TOO_LONG"));
            }
        }
        
        return new ValidationResult(errors.isEmpty(), errors);
    }
    
    /**
     * Validates password with strength requirements
     */
    public ValidationResult validatePassword(String password, String fieldName) {
        List<ValidationError> errors = new ArrayList<>();
        
        if (password == null || password.trim().isEmpty()) {
            errors.add(new ValidationError(fieldName, "Password is required", "REQUIRED"));
        } else {
            if (password.length() < 8) {
                errors.add(new ValidationError(fieldName, "Password must be at least 8 characters", "TOO_SHORT"));
            }
            if (password.length() > 128) {
                errors.add(new ValidationError(fieldName, "Password must not exceed 128 characters", "TOO_LONG"));
            }
            if (!STRONG_PASSWORD_PATTERN.matcher(password).matches()) {
                errors.add(new ValidationError(fieldName, 
                    "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character", 
                    "WEAK_PASSWORD"));
            }
        }
        
        return new ValidationResult(errors.isEmpty(), errors);
    }
    
    /**
     * Validates name with comprehensive format checks
     */
    public ValidationResult validateName(String name, String fieldName) {
        List<ValidationError> errors = new ArrayList<>();
        
        if (name == null || name.trim().isEmpty()) {
            errors.add(new ValidationError(fieldName, "Name is required", "REQUIRED"));
        } else {
            String trimmedName = name.trim();
            if (trimmedName.length() < 2) {
                errors.add(new ValidationError(fieldName, "Name must be at least 2 characters", "TOO_SHORT"));
            }
            if (trimmedName.length() > 255) {
                errors.add(new ValidationError(fieldName, "Name must not exceed 255 characters", "TOO_LONG"));
            }
            if (!Pattern.matches("^[a-zA-ZÀ-ÿ\\s\\-'\\.]+$", trimmedName)) {
                errors.add(new ValidationError(fieldName, 
                    "Name can only contain letters, spaces, hyphens, apostrophes, and periods", 
                    "INVALID_CHARACTERS"));
            }
        }
        
        return new ValidationResult(errors.isEmpty(), errors);
    }
    
    /**
     * Validates phone number with international format support
     */
    public ValidationResult validatePhone(String phone, String fieldName) {
        List<ValidationError> errors = new ArrayList<>();
        
        if (phone != null && !phone.trim().isEmpty()) {
            if (!ValidationUtils.isValidPhone(phone)) {
                errors.add(new ValidationError(fieldName, "Please enter a valid phone number", "INVALID_FORMAT"));
            }
            if (phone.length() > 20) {
                errors.add(new ValidationError(fieldName, "Phone number must not exceed 20 characters", "TOO_LONG"));
            }
        }
        
        return new ValidationResult(errors.isEmpty(), errors);
    }
    
    /**
     * Validates price with business rules
     */
    public ValidationResult validatePrice(BigDecimal price, String fieldName) {
        List<ValidationError> errors = new ArrayList<>();
        
        if (price == null) {
            errors.add(new ValidationError(fieldName, "Price is required", "REQUIRED"));
        } else {
            if (price.compareTo(BigDecimal.ZERO) <= 0) {
                errors.add(new ValidationError(fieldName, "Price must be greater than 0", "INVALID_VALUE"));
            }
            if (price.compareTo(new BigDecimal("999999.99")) > 0) {
                errors.add(new ValidationError(fieldName, "Price must not exceed 999,999.99", "TOO_HIGH"));
            }
        }
        
        return new ValidationResult(errors.isEmpty(), errors);
    }
    
    /**
     * Validates business identifier (ICE, RC, Tax ID)
     */
    public ValidationResult validateBusinessIdentifier(String identifier, String fieldName) {
        List<ValidationError> errors = new ArrayList<>();
        
        if (identifier != null && !identifier.trim().isEmpty()) {
            if (!BUSINESS_IDENTIFIER_PATTERN.matcher(identifier.trim()).matches()) {
                errors.add(new ValidationError(fieldName, 
                    "Business identifier must contain only uppercase letters, numbers, and hyphens", 
                    "INVALID_FORMAT"));
            }
            if (identifier.length() > 50) {
                errors.add(new ValidationError(fieldName, "Business identifier must not exceed 50 characters", "TOO_LONG"));
            }
        }
        
        return new ValidationResult(errors.isEmpty(), errors);
    }
    
    /**
     * Validates document number format
     */
    public ValidationResult validateDocumentNumber(String documentNumber, String fieldName) {
        List<ValidationError> errors = new ArrayList<>();
        
        if (documentNumber != null && !documentNumber.trim().isEmpty()) {
            if (!DOCUMENT_NUMBER_PATTERN.matcher(documentNumber.trim()).matches()) {
                errors.add(new ValidationError(fieldName, 
                    "Document number must contain only uppercase letters, numbers, and hyphens", 
                    "INVALID_FORMAT"));
            }
            if (documentNumber.length() > 50) {
                errors.add(new ValidationError(fieldName, "Document number must not exceed 50 characters", "TOO_LONG"));
            }
        }
        
        return new ValidationResult(errors.isEmpty(), errors);
    }
    
    /**
     * Validates URL format
     */
    public ValidationResult validateUrl(String url, String fieldName) {
        List<ValidationError> errors = new ArrayList<>();
        
        if (url != null && !url.trim().isEmpty()) {
            if (!URL_PATTERN.matcher(url.trim()).matches()) {
                errors.add(new ValidationError(fieldName, "Please enter a valid URL", "INVALID_FORMAT"));
            }
            if (url.length() > 500) {
                errors.add(new ValidationError(fieldName, "URL must not exceed 500 characters", "TOO_LONG"));
            }
        }
        
        return new ValidationResult(errors.isEmpty(), errors);
    }
    
    /**
     * Validates UUID format
     */
    public ValidationResult validateUUID(String uuid, String fieldName) {
        List<ValidationError> errors = new ArrayList<>();
        
        if (uuid == null || uuid.trim().isEmpty()) {
            errors.add(new ValidationError(fieldName, "ID is required", "REQUIRED"));
        } else {
            if (!ValidationUtils.isValidUUID(uuid)) {
                errors.add(new ValidationError(fieldName, "Invalid ID format", "INVALID_FORMAT"));
            }
        }
        
        return new ValidationResult(errors.isEmpty(), errors);
    }
    
    /**
     * Sanitizes string input by trimming and normalizing whitespace
     */
    public String sanitizeString(String input) {
        if (input == null) {
            return null;
        }
        return input.trim().replaceAll("\\s+", " ");
    }
    
    /**
     * Sanitizes email by trimming and converting to lowercase
     */
    public String sanitizeEmail(String email) {
        if (email == null) {
            return null;
        }
        return email.trim().toLowerCase();
    }
    
    /**
     * Sanitizes phone number by removing extra spaces and formatting
     */
    public String sanitizePhone(String phone) {
        if (phone == null) {
            return null;
        }
        return phone.trim().replaceAll("\\s+", " ");
    }
}

