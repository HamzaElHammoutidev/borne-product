package com.bizsecure.portal.module.client.application.port.secondary;

import com.bizsecure.portal.module.client.domain.entity.Client;
import com.bizsecure.portal.module.client.domain.entity.Contact;
import com.bizsecure.portal.module.client.domain.entity.ClientGroup;

import java.util.UUID;

/**
 * CRM Sync Port (Secondary Port)
 * 
 * Defines operations for synchronizing client data to external CRM systems.
 * Infrastructure adapters implement this interface for specific CRM providers:
 * - Salesforce
 * - HubSpot
 * - Zoho CRM
 * - Microsoft Dynamics
 * - Custom CRM systems
 * 
 * Pattern: Adapter pattern for CRM integration
 * Each CRM provider implements this interface differently
 * 
 * @author BizSecure Engineering Team
 */
public interface CRMSyncPort {
    
    /**
     * Sync client to CRM system
     * Called after client create/update
     * 
     * @param client Client to sync
     * @return CRM record ID (for linking)
     */
    String syncClient(Client client);
    
    /**
     * Sync contact to CRM system
     * Called after contact create/update
     * 
     * @param contact Contact to sync
     * @param client Parent client for context
     * @return CRM contact record ID
     */
    String syncContact(Contact contact, Client client);
    
    /**
     * Sync client group to CRM system
     * Called after group create/update
     * 
     * @param group Group to sync
     * @return CRM list/segment ID
     */
    String syncGroup(ClientGroup group);
    
    /**
     * Remove client from CRM
     * Called after client delete
     * 
     * @param clientId Client ID
     * @param crmRecordId CRM record ID (if known)
     */
    void removeClient(UUID clientId, String crmRecordId);
    
    /**
     * Remove contact from CRM
     * Called after contact delete
     * 
     * @param contactId Contact ID
     * @param crmContactId CRM contact ID (if known)
     */
    void removeContact(UUID contactId, String crmContactId);
    
    /**
     * Remove group from CRM
     * Called after group delete
     * 
     * @param groupId Group ID
     * @param crmListId CRM list/segment ID (if known)
     */
    void removeGroup(UUID groupId, String crmListId);
    
    /**
     * Add client to CRM list/segment
     * Called after client added to group
     * 
     * @param clientId Client ID
     * @param groupId Group ID
     * @param crmRecordId CRM record ID (if known)
     * @param crmListId CRM list/segment ID (if known)
     */
    void addClientToList(UUID clientId, UUID groupId, String crmRecordId, String crmListId);
    
    /**
     * Remove client from CRM list/segment
     * Called after client removed from group
     * 
     * @param clientId Client ID
     * @param groupId Group ID
     * @param crmRecordId CRM record ID (if known)
     * @param crmListId CRM list/segment ID (if known)
     */
    void removeClientFromList(UUID clientId, UUID groupId, String crmRecordId, String crmListId);
    
    /**
     * Check if CRM sync is enabled for this business
     * 
     * @param businessId Business ID
     * @return true if CRM sync is configured and enabled
     */
    boolean isSyncEnabled(UUID businessId);
    
    /**
     * Get CRM provider name
     * 
     * @return Provider name (e.g., "Salesforce", "HubSpot", "None")
     */
    String getProviderName();
}

