package com.bizsecure.portal.module.client.domain.event;

import com.bizsecure.portal.common.events.DomainEvent;

import java.util.UUID;

/**
 * Contact Deleted Domain Event
 * 
 * Emitted when a contact record is deleted (soft or hard delete).
 * Downstream consumers can:
 * - Update client contact count
 * - Remove from active contact lists
 * - Sync deletion to CRM systems
 * - Archive contact-related communications
 * - Handle primary contact reassignment if needed
 * - Update search indexes
 * 
 * Event Type: contact.deleted
 * Version: 1.0
 */
public class ContactDeletedEvent {
    
    private static final String EVENT_TYPE = "contact.deleted";
    private static final String SOURCE = "client-module";
    
    /**
     * Create a ContactDeletedEvent
     * 
     * @param contactId The ID of the deleted contact
     * @param clientId The client ID this contact belonged to
     * @param businessId The business ID (tenant)
     * @param fullName The contact's full name
     * @param wasPrimary Was this the primary contact
     * @param deletedBy The user who deleted the contact
     * @return DomainEvent
     */
    public static DomainEvent create(
            UUID contactId,
            UUID clientId,
            UUID businessId,
            String fullName,
            Boolean wasPrimary,
            UUID deletedBy
    ) {
        
        DomainEvent event = DomainEvent.builder()
                .eventType(EVENT_TYPE)
                .source(SOURCE)
                .aggregateId(contactId.toString())
                .aggregateType("Contact")
                .businessId(businessId.toString())
                .userId(deletedBy != null ? deletedBy.toString() : null)
                .build();
        
        // Add contact details to payload
        event.addPayload("contact_id", contactId.toString());
        event.addPayload("client_id", clientId.toString());
        event.addPayload("business_id", businessId.toString());
        event.addPayload("full_name", fullName);
        event.addPayload("was_primary", wasPrimary);
        if (deletedBy != null) {
            event.addPayload("deleted_by", deletedBy.toString());
        }
        
        return event;
    }
}

