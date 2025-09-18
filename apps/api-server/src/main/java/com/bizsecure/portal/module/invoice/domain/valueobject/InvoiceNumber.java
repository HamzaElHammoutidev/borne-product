package com.bizsecure.portal.module.invoice.domain.valueobject;

import java.util.Objects;
import java.util.regex.Pattern;

public class InvoiceNumber {
    private static final Pattern VALID_PATTERN = Pattern.compile("^[A-Z0-9-]+$");
    private static final int MAX_LENGTH = 50;
    
    private final String value;

    public InvoiceNumber(String value) {
        if (value == null || value.trim().isEmpty()) {
            throw new IllegalArgumentException("Invoice number cannot be null or empty");
        }
        
        String trimmedValue = value.trim();
        
        if (trimmedValue.length() > MAX_LENGTH) {
            throw new IllegalArgumentException("Invoice number cannot exceed " + MAX_LENGTH + " characters");
        }
        
        if (!VALID_PATTERN.matcher(trimmedValue).matches()) {
            throw new IllegalArgumentException("Invoice number can only contain uppercase letters, numbers, and hyphens");
        }
        
        this.value = trimmedValue;
    }

    public String getValue() {
        return value;
    }

    public boolean isSequential() {
        return value.matches("^[A-Z]*\\d+[A-Z]*$");
    }

    public String getPrefix() {
        String[] parts = value.split("\\d+", 2);
        return parts.length > 0 ? parts[0] : "";
    }

    public String getSuffix() {
        String[] parts = value.split("\\d+");
        return parts.length > 1 ? parts[parts.length - 1] : "";
    }

    public Integer getNumericPart() {
        String[] parts = value.split("\\D+");
        for (String part : parts) {
            if (!part.isEmpty()) {
                try {
                    return Integer.parseInt(part);
                } catch (NumberFormatException e) {
                    // Continue to next part
                }
            }
        }
        return null;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        InvoiceNumber that = (InvoiceNumber) o;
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
