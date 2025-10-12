package com.bizsecure.portal.common.error;

import lombok.Getter;

/**
 * Exception thrown when attempting to create a resource that already exists
 * Maps to HTTP 409 Conflict with RFC-7807 problem details
 */
@Getter
public class DuplicateResourceException extends RuntimeException {
    
    private final String fieldName;
    private final String fieldValue;
    
    public DuplicateResourceException(String fieldName, String fieldValue) {
        super(String.format("Resource with %s '%s' already exists", fieldName, fieldValue));
        this.fieldName = fieldName;
        this.fieldValue = fieldValue;
    }
    
    public DuplicateResourceException(String fieldName, String fieldValue, String customMessage) {
        super(customMessage);
        this.fieldName = fieldName;
        this.fieldValue = fieldValue;
    }
    
    public DuplicateResourceException(String fieldName, String fieldValue, Throwable cause) {
        super(String.format("Resource with %s '%s' already exists", fieldName, fieldValue), cause);
        this.fieldName = fieldName;
        this.fieldValue = fieldValue;
    }
}

