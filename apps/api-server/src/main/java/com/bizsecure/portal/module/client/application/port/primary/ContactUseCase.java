package com.bizsecure.portal.module.client.application.port.primary;

import com.bizsecure.portal.module.client.application.dto.CreateContactRequest;
import com.bizsecure.portal.module.client.application.dto.UpdateContactRequest;
import com.bizsecure.portal.module.client.application.dto.ContactResponse;

import java.util.List;
import java.util.UUID;

/**
 * Contact Use Case Interface (Primary Port)
 * 
 * Defines all operations available for contact management.
 * Application services implement this interface.
 * 
 * Operations:
 * - CRUD operations for contacts
 * - List contacts by client
 * - Get primary contact
 * - Set primary contact
 * 
 * @author BizSecure Engineering Team
 */
public interface ContactUseCase {
    
    /**
     * Create a new contact for a client
     * 
     * @param businessId Business context (tenant)
     * @param request Contact creation request
     * @return Created contact response
     */
    ContactResponse createContact(UUID businessId, CreateContactRequest request);
    
    /**
     * Get contact by ID
     * 
     * @param businessId Business context (tenant)
     * @param clientId Client ID (for tenant isolation)
     * @param contactId Contact ID
     * @return Contact response
     */
    ContactResponse getContactById(UUID businessId, UUID clientId, UUID contactId);
    
    /**
     * Get all contacts for a specific client
     * 
     * @param businessId Business context (tenant)
     * @param clientId Client ID
     * @return List of contacts
     */
    List<ContactResponse> getContactsByClient(UUID businessId, UUID clientId);
    
    /**
     * Get primary contact for a client
     * 
     * @param businessId Business context (tenant)
     * @param clientId Client ID
     * @return Primary contact or null if none
     */
    ContactResponse getPrimaryContact(UUID businessId, UUID clientId);
    
    /**
     * Update contact information
     * 
     * @param businessId Business context (tenant)
     * @param clientId Client ID (for tenant isolation)
     * @param contactId Contact ID
     * @param request Update request
     * @return Updated contact response
     */
    ContactResponse updateContact(UUID businessId, UUID clientId, UUID contactId, UpdateContactRequest request);
    
    /**
     * Set a contact as primary (and unset others)
     * 
     * @param businessId Business context (tenant)
     * @param clientId Client ID
     * @param contactId Contact ID to set as primary
     * @return Updated contact response
     */
    ContactResponse setPrimaryContact(UUID businessId, UUID clientId, UUID contactId);
    
    /**
     * Delete contact (soft delete by default)
     * 
     * @param businessId Business context (tenant)
     * @param clientId Client ID (for tenant isolation)
     * @param contactId Contact ID
     */
    void deleteContact(UUID businessId, UUID clientId, UUID contactId);
}

