package com.bizsecure.portal.module.client.domain.event;

import com.bizsecure.portal.common.events.DomainEvent;

import java.util.UUID;

/**
 * Contact Created Domain Event
 * 
 * Emitted when a new contact is added to a client.
 * Downstream consumers can:
 * - Update client contact count
 * - Sync to CRM systems
 * - Send notification to client about new contact
 * - Update communication preferences
 * - Initialize contact activity tracking
 * 
 * Event Type: contact.created
 * Version: 1.0
 */
public class ContactCreatedEvent {
    
    private static final String EVENT_TYPE = "contact.created";
    private static final String SOURCE = "client-module";
    
    /**
     * Create a ContactCreatedEvent
     * 
     * @param contactId The ID of the created contact
     * @param clientId The client ID this contact belongs to
     * @param businessId The business ID (tenant)
     * @param fullName The contact's full name
     * @param email The contact's email
     * @param phone The contact's phone
     * @param position The contact's position/title
     * @param isPrimary Is this the primary contact
     * @param createdBy The user who created the contact
     * @return DomainEvent
     */
    public static DomainEvent create(
            UUID contactId,
            UUID clientId,
            UUID businessId,
            String fullName,
            String email,
            String phone,
            String position,
            Boolean isPrimary,
            UUID createdBy
    ) {
        
        DomainEvent event = DomainEvent.builder()
                .eventType(EVENT_TYPE)
                .source(SOURCE)
                .aggregateId(contactId.toString())
                .aggregateType("Contact")
                .businessId(businessId.toString())
                .userId(createdBy != null ? createdBy.toString() : null)
                .build();
        
        // Add contact details to payload
        event.addPayload("contact_id", contactId.toString());
        event.addPayload("client_id", clientId.toString());
        event.addPayload("business_id", businessId.toString());
        event.addPayload("full_name", fullName);
        event.addPayload("email", email);
        event.addPayload("phone", phone);
        event.addPayload("position", position);
        event.addPayload("is_primary", isPrimary);
        if (createdBy != null) {
            event.addPayload("created_by", createdBy.toString());
        }
        
        return event;
    }
}

