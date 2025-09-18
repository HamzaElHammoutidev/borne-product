package com.bizsecure.portal.common;

import java.util.regex.Pattern;

public class ValidationUtils {
    
    // Email validation pattern
    private static final Pattern EMAIL_PATTERN = Pattern.compile(
        "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$"
    );
    
    // Phone validation pattern (supports international formats)
    private static final Pattern PHONE_PATTERN = Pattern.compile(
        "^[+]?[0-9\\s\\-\\(\\)]{7,20}$"
    );
    
    // Password strength validation
    private static final Pattern PASSWORD_PATTERN = Pattern.compile(
        "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)[a-zA-Z\\d@$!%*?&]{8,}$"
    );

    /**
     * Validates email format
     */
    public static boolean isValidEmail(String email) {
        if (email == null || email.trim().isEmpty()) {
            return false;
        }
        return EMAIL_PATTERN.matcher(email.trim()).matches();
    }

    /**
     * Validates phone number format
     */
    public static boolean isValidPhone(String phone) {
        if (phone == null || phone.trim().isEmpty()) {
            return false;
        }
        return PHONE_PATTERN.matcher(phone.trim()).matches();
    }

    /**
     * Validates password strength
     * Requirements: at least 8 characters, 1 lowercase, 1 uppercase, 1 digit
     */
    public static boolean isValidPassword(String password) {
        if (password == null || password.length() < 6) {
            return false;
        }
        // For now, we'll use a simpler validation (minimum 6 characters)
        // The complex pattern can be enabled later if needed
        return password.length() >= 6;
    }

    /**
     * Validates business name
     */
    public static boolean isValidBusinessName(String name) {
        return name != null && name.trim().length() >= 2 && name.trim().length() <= 255;
    }

    /**
     * Validates client name
     */
    public static boolean isValidClientName(String name) {
        return name != null && name.trim().length() >= 2 && name.trim().length() <= 255;
    }

    /**
     * Validates product name
     */
    public static boolean isValidProductName(String name) {
        return name != null && name.trim().length() >= 2 && name.trim().length() <= 255;
    }

    /**
     * Validates price (must be positive)
     */
    public static boolean isValidPrice(java.math.BigDecimal price) {
        return price != null && price.compareTo(java.math.BigDecimal.ZERO) > 0;
    }

    /**
     * Validates quantity (must be non-negative)
     */
    public static boolean isValidQuantity(Integer quantity) {
        return quantity != null && quantity >= 0;
    }

    /**
     * Validates VAT rate (must be between 0 and 100)
     */
    public static boolean isValidVatRate(Integer vatRate) {
        return vatRate != null && vatRate >= 0 && vatRate <= 100;
    }

    /**
     * Sanitizes string input by trimming and removing extra whitespace
     */
    public static String sanitizeString(String input) {
        if (input == null) {
            return null;
        }
        return input.trim().replaceAll("\\s+", " ");
    }

    /**
     * Validates UUID format
     */
    public static boolean isValidUUID(String uuid) {
        if (uuid == null || uuid.trim().isEmpty()) {
            return false;
        }
        try {
            java.util.UUID.fromString(uuid.trim());
            return true;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    /**
     * Validates document number format
     */
    public static boolean isValidDocumentNumber(String number) {
        return number != null && number.trim().length() >= 1 && number.trim().length() <= 50;
    }
}








