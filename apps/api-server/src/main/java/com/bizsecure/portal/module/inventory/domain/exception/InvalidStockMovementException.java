package com.bizsecure.portal.module.inventory.domain.exception;

/**
 * Exception thrown when a stock movement operation is invalid
 */
public class InvalidStockMovementException extends RuntimeException {
    
    public InvalidStockMovementException(String message) {
        super(message);
    }
    
    public InvalidStockMovementException(String message, Throwable cause) {
        super(message, cause);
    }
}

