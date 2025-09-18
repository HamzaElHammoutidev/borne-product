package com.bizsecure.portal.module.client.domain.exception;

import java.util.UUID;

public class ClientNotFoundException extends RuntimeException {
    
    public ClientNotFoundException(UUID clientId) {
        super("Client not found with ID: " + clientId);
    }
    
    public ClientNotFoundException(String message) {
        super(message);
    }
}

