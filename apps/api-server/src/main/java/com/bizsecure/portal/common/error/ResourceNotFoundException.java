package com.bizsecure.portal.common.error;

import lombok.Getter;

/**
 * Exception thrown when a requested resource is not found
 * Maps to HTTP 404 with RFC-7807 problem details
 */
@Getter
public class ResourceNotFoundException extends RuntimeException {
    
    private final String resourceType;
    private final String resourceId;
    
    public ResourceNotFoundException(String resourceType, String resourceId) {
        super(String.format("%s with ID '%s' was not found", resourceType, resourceId));
        this.resourceType = resourceType;
        this.resourceId = resourceId;
    }
    
    public ResourceNotFoundException(String resourceType, String resourceId, Throwable cause) {
        super(String.format("%s with ID '%s' was not found", resourceType, resourceId), cause);
        this.resourceType = resourceType;
        this.resourceId = resourceId;
    }
}

