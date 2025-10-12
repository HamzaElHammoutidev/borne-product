package com.bizsecure.portal.module.client.domain.exception;

import java.util.UUID;

/**
 * Contact Not Found Exception
 * 
 * Thrown when a requested contact does not exist or does not belong to the specified client
 * 
 * HTTP Status: 404 Not Found
 */
public class ContactNotFoundException extends RuntimeException {
    
    public ContactNotFoundException(UUID contactId) {
        super("Contact not found with ID: " + contactId);
    }
    
    public ContactNotFoundException(UUID contactId, UUID clientId) {
        super("Contact not found with ID: " + contactId + " for client: " + clientId);
    }
    
    public ContactNotFoundException(String message) {
        super(message);
    }
}

