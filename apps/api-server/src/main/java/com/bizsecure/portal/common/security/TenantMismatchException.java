package com.bizsecure.portal.common.security;

/**
 * Exception thrown when tenant context validation fails
 * Maps to HTTP 403 Forbidden (tenant isolation breach attempt)
 */
public class TenantMismatchException extends RuntimeException {
    
    public TenantMismatchException(String message) {
        super(message);
    }
    
    public TenantMismatchException(String message, Throwable cause) {
        super(message, cause);
    }
}

