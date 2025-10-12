package com.bizsecure.portal.module.client.domain.event;

import com.bizsecure.portal.common.events.DomainEvent;

import java.util.UUID;

/**
 * Client Created Domain Event
 * 
 * Emitted when a new client is created.
 * Downstream consumers can:
 * - Initialize client credit history
 * - Create welcome notifications
 * - Set up payment reminders
 * - Sync to CRM systems
 * - Initialize analytics tracking
 * - Create default client groups assignments
 * 
 * Event Type: client.created
 * Version: 1.0
 */
public class ClientCreatedEvent {
    
    private static final String EVENT_TYPE = "client.created";
    private static final String SOURCE = "client-module";
    
    /**
     * Create a ClientCreatedEvent with standard structure
     * 
     * @param clientId The ID of the created client
     * @param businessId The business ID (tenant)
     * @param clientName The client name
     * @param email The client email
     * @param clientType The client type (INDIVIDUAL, COMPANY, etc.)
     * @param tags The client tags
     * @param createdBy The user who created the client
     * @return DomainEvent
     */
    public static DomainEvent create(
            UUID clientId,
            UUID businessId,
            String clientName,
            String email,
            String clientType,
            String[] tags,
            UUID createdBy
    ) {
        
        DomainEvent event = DomainEvent.builder()
                .eventType(EVENT_TYPE)
                .source(SOURCE)
                .aggregateId(clientId.toString())
                .aggregateType("Client")
                .businessId(businessId.toString())
                .userId(createdBy != null ? createdBy.toString() : null)
                .build();
        
        // Add client details to payload
        event.addPayload("client_id", clientId.toString());
        event.addPayload("business_id", businessId.toString());
        event.addPayload("client_name", clientName);
        event.addPayload("email", email);
        event.addPayload("client_type", clientType);
        event.addPayload("tags", tags);
        if (createdBy != null) {
            event.addPayload("created_by", createdBy.toString());
        }
        
        return event;
    }
}

