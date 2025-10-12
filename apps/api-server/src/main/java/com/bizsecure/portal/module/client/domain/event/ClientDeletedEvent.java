package com.bizsecure.portal.module.client.domain.event;

import com.bizsecure.portal.common.events.DomainEvent;

import java.util.UUID;

/**
 * Client Deleted Domain Event
 * 
 * Emitted when a client record is soft-deleted (is_active = false).
 * Downstream consumers can:
 * - Remove from active client lists
 * - Archive related data
 * - Cancel scheduled reminders
 * - Update CRM systems
 * - Remove from client groups
 * - Update analytics/dashboards
 * 
 * Event Type: client.deleted
 * Version: 1.0
 */
public class ClientDeletedEvent {
    
    private static final String EVENT_TYPE = "client.deleted";
    private static final String SOURCE = "client-module";
    
    /**
     * Create a ClientDeletedEvent
     * 
     * @param clientId The ID of the deleted client
     * @param businessId The business ID (tenant)
     * @param clientName The client name
     * @param deletedBy The user who deleted the client
     * @return DomainEvent
     */
    public static DomainEvent create(
            UUID clientId,
            UUID businessId,
            String clientName,
            UUID deletedBy
    ) {
        
        DomainEvent event = DomainEvent.builder()
                .eventType(EVENT_TYPE)
                .source(SOURCE)
                .aggregateId(clientId.toString())
                .aggregateType("Client")
                .businessId(businessId.toString())
                .userId(deletedBy != null ? deletedBy.toString() : null)
                .build();
        
        // Add client details to payload
        event.addPayload("client_id", clientId.toString());
        event.addPayload("business_id", businessId.toString());
        event.addPayload("client_name", clientName);
        if (deletedBy != null) {
            event.addPayload("deleted_by", deletedBy.toString());
        }
        
        return event;
    }
}

