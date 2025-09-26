package com.bizsecure.portal.module.invoice.domain.valueobject;

import java.util.Objects;

/**
 * Value object representing a credit note number
 * Format: AVR-{Year}-{SequentialNumber}
 * Example: AVR-2024-00001
 */
public class CreditNoteNumber {
    
    private final String value;
    
    public CreditNoteNumber(String value) {
        if (value == null || value.trim().isEmpty()) {
            throw new IllegalArgumentException("Credit note number cannot be null or empty");
        }
        
        // Validate format: AVR-YYYY-NNNNN
        if (!isValidFormat(value)) {
            throw new IllegalArgumentException("Invalid credit note number format. Expected: AVR-YYYY-NNNNN, got: " + value);
        }
        
        this.value = value.trim();
    }
    
    /**
     * Validate the credit note number format
     */
    private boolean isValidFormat(String creditNoteNumber) {
        if (creditNoteNumber == null || creditNoteNumber.trim().isEmpty()) {
            return false;
        }
        
        // Pattern: AVR-YYYY-NNNNN
        String regex = "^AVR-\\d{4}-\\d{5}$";
        return creditNoteNumber.matches(regex);
    }
    
    public String getValue() {
        return value;
    }
    
    /**
     * Extract the year from the credit note number
     */
    public int getYear() {
        String[] parts = value.split("-");
        if (parts.length == 3) {
            return Integer.parseInt(parts[1]);
        }
        throw new IllegalStateException("Invalid credit note number format: " + value);
    }
    
    /**
     * Extract the sequential number from the credit note number
     */
    public int getSequentialNumber() {
        String[] parts = value.split("-");
        if (parts.length == 3) {
            return Integer.parseInt(parts[2]);
        }
        throw new IllegalStateException("Invalid credit note number format: " + value);
    }
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        CreditNoteNumber that = (CreditNoteNumber) o;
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
