package com.bizsecure.portal.module.client.application.port.secondary;

import com.bizsecure.portal.module.client.domain.entity.Contact;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Contact Repository Port (Secondary Port)
 * 
 * Defines persistence operations for contacts.
 * Infrastructure adapters implement this interface.
 * 
 * @author BizSecure Engineering Team
 */
public interface ContactRepositoryPort {
    
    /**
     * Save a contact (create or update)
     */
    Contact save(Contact contact);
    
    /**
     * Find contact by ID and client ID (tenant isolation)
     */
    Optional<Contact> findByIdAndClientId(UUID contactId, UUID clientId);
    
    /**
     * Find all contacts for a client
     */
    List<Contact> findByClientId(UUID clientId);
    
    /**
     * Find all active contacts for a client
     */
    List<Contact> findActiveByClientId(UUID clientId);
    
    /**
     * Find primary contact for a client
     */
    Optional<Contact> findPrimaryByClientId(UUID clientId);
    
    /**
     * Check if contact exists by ID and client ID
     */
    boolean existsByIdAndClientId(UUID contactId, UUID clientId);
    
    /**
     * Delete contact by ID and client ID
     */
    void deleteByIdAndClientId(UUID contactId, UUID clientId);
    
    /**
     * Count contacts for a client
     */
    long countByClientId(UUID clientId);
    
    /**
     * Find all contacts for a business (across all clients)
     * Used for admin operations and reporting
     */
    List<Contact> findByBusinessId(UUID businessId);
}

