package com.bizsecure.portal.module.client.domain.event;

import com.bizsecure.portal.common.events.DomainEvent;

import java.util.Map;
import java.util.UUID;

/**
 * Contact Updated Domain Event
 * 
 * Emitted when a contact record is modified.
 * Downstream consumers can:
 * - Sync changes to CRM systems
 * - Update contact search indexes
 * - Notify stakeholders of contact changes
 * - Track audit trail of contact modifications
 * - Handle primary contact changes
 * 
 * Event Type: contact.updated
 * Version: 1.0
 */
public class ContactUpdatedEvent {
    
    private static final String EVENT_TYPE = "contact.updated";
    private static final String SOURCE = "client-module";
    
    /**
     * Create a ContactUpdatedEvent
     * 
     * @param contactId The ID of the updated contact
     * @param clientId The client ID this contact belongs to
     * @param businessId The business ID (tenant)
     * @param fullName The current contact's full name
     * @param changedFields Map of changed field names → new values
     * @param updatedBy The user who updated the contact
     * @return DomainEvent
     */
    public static DomainEvent create(
            UUID contactId,
            UUID clientId,
            UUID businessId,
            String fullName,
            Map<String, Object> changedFields,
            UUID updatedBy
    ) {
        
        DomainEvent event = DomainEvent.builder()
                .eventType(EVENT_TYPE)
                .source(SOURCE)
                .aggregateId(contactId.toString())
                .aggregateType("Contact")
                .businessId(businessId.toString())
                .userId(updatedBy != null ? updatedBy.toString() : null)
                .build();
        
        // Add contact details to payload
        event.addPayload("contact_id", contactId.toString());
        event.addPayload("client_id", clientId.toString());
        event.addPayload("business_id", businessId.toString());
        event.addPayload("full_name", fullName);
        event.addPayload("changed_fields", changedFields);
        event.addPayload("change_count", changedFields != null ? changedFields.size() : 0);
        if (updatedBy != null) {
            event.addPayload("updated_by", updatedBy.toString());
        }
        
        return event;
    }
    
    /**
     * Create event for single field update
     */
    public static DomainEvent createForField(
            UUID contactId,
            UUID clientId,
            UUID businessId,
            String fullName,
            String fieldName,
            Object fieldValue,
            UUID updatedBy
    ) {
        return create(
                contactId,
                clientId,
                businessId,
                fullName,
                Map.of(fieldName, fieldValue),
                updatedBy
        );
    }
}

