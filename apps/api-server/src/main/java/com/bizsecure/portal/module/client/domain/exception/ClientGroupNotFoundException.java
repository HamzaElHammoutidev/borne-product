package com.bizsecure.portal.module.client.domain.exception;

import java.util.UUID;

/**
 * ClientGroup Not Found Exception
 * 
 * Thrown when a requested client group does not exist or does not belong to the business
 * 
 * HTTP Status: 404 Not Found
 */
public class ClientGroupNotFoundException extends RuntimeException {
    
    public ClientGroupNotFoundException(UUID groupId) {
        super("Client group not found with ID: " + groupId);
    }
    
    public ClientGroupNotFoundException(String message) {
        super(message);
    }
}

