package com.bizsecure.portal.common.idempotency;

/**
 * Exception thrown when an idempotency key is already in use
 * Indicates a race condition or duplicate request
 */
public class IdempotencyConflictException extends RuntimeException {
    
    public IdempotencyConflictException(String message) {
        super(message);
    }
    
    public IdempotencyConflictException(String message, Throwable cause) {
        super(message, cause);
    }
}

