package com.bizsecure.portal.module.client.domain.event;

import com.bizsecure.portal.common.events.DomainEvent;

import java.util.Map;
import java.util.UUID;

/**
 * Client Updated Domain Event
 * 
 * Emitted when a client record is modified.
 * Downstream consumers can:
 * - Invalidate caches
 * - Sync changes to CRM systems
 * - Update search indexes
 * - Trigger re-segmentation if tags/type changed
 * - Notify relevant teams of updates
 * - Track audit trail
 * 
 * Event Type: client.updated
 * Version: 1.0
 */
public class ClientUpdatedEvent {
    
    private static final String EVENT_TYPE = "client.updated";
    private static final String SOURCE = "client-module";
    
    /**
     * Create a ClientUpdatedEvent
     * 
     * @param clientId The ID of the updated client
     * @param businessId The business ID (tenant)
     * @param clientName The current client name
     * @param changedFields Map of changed field names → new values
     * @param updatedBy The user who updated the client
     * @return DomainEvent
     */
    public static DomainEvent create(
            UUID clientId,
            UUID businessId,
            String clientName,
            Map<String, Object> changedFields,
            UUID updatedBy
    ) {
        
        DomainEvent event = DomainEvent.builder()
                .eventType(EVENT_TYPE)
                .source(SOURCE)
                .aggregateId(clientId.toString())
                .aggregateType("Client")
                .businessId(businessId.toString())
                .userId(updatedBy != null ? updatedBy.toString() : null)
                .build();
        
        // Add client details to payload
        event.addPayload("client_id", clientId.toString());
        event.addPayload("business_id", businessId.toString());
        event.addPayload("client_name", clientName);
        event.addPayload("changed_fields", changedFields);
        event.addPayload("change_count", changedFields != null ? changedFields.size() : 0);
        if (updatedBy != null) {
            event.addPayload("updated_by", updatedBy.toString());
        }
        
        return event;
    }
    
    /**
     * Create event for single field update
     * Convenience method for simple updates
     */
    public static DomainEvent createForField(
            UUID clientId,
            UUID businessId,
            String clientName,
            String fieldName,
            Object fieldValue,
            UUID updatedBy
    ) {
        return create(
                clientId,
                businessId,
                clientName,
                Map.of(fieldName, fieldValue),
                updatedBy
        );
    }
}

