package com.bizsecure.portal.module.catalog.domain.valueobject;

import java.util.Objects;
import java.util.regex.Pattern;

/**
 * SKU (Stock Keeping Unit) Value Object
 * Immutable representation of a product SKU
 */
public class SKU {
    private final String value;
    
    private static final Pattern SKU_PATTERN = Pattern.compile("^[A-Z0-9-]{3,50}$");
    
    public SKU(String value) {
        if (value == null || value.trim().isEmpty()) {
            throw new IllegalArgumentException("SKU cannot be null or empty");
        }
        
        String normalized = value.trim().toUpperCase();
        if (!SKU_PATTERN.matcher(normalized).matches()) {
            throw new IllegalArgumentException(
                "SKU must be 3-50 characters containing only uppercase letters, numbers, and hyphens"
            );
        }
        
        this.value = normalized;
    }
    
    public static SKU of(String value) {
        return new SKU(value);
    }
    
    public String getValue() {
        return value;
    }
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        SKU sku = (SKU) o;
        return Objects.equals(value, sku.value);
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

