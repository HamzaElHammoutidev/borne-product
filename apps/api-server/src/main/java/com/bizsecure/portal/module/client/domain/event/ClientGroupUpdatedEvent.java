package com.bizsecure.portal.module.client.domain.event;

import com.bizsecure.portal.common.events.DomainEvent;

import java.util.Map;
import java.util.UUID;

/**
 * ClientGroup Updated Domain Event
 * 
 * Emitted when a client group is modified.
 * Downstream consumers can:
 * - Sync changes to external systems
 * - Update group search indexes
 * - Invalidate caches
 * - Track audit trail
 * 
 * Event Type: clientgroup.updated
 * Version: 1.0
 */
public class ClientGroupUpdatedEvent {
    
    private static final String EVENT_TYPE = "clientgroup.updated";
    private static final String SOURCE = "client-module";
    
    /**
     * Create a ClientGroupUpdatedEvent
     * 
     * @param groupId The ID of the updated group
     * @param businessId The business ID (tenant)
     * @param groupName The current group name
     * @param changedFields Map of changed field names → new values
     * @param updatedBy The user who updated the group
     * @return DomainEvent
     */
    public static DomainEvent create(
            UUID groupId,
            UUID businessId,
            String groupName,
            Map<String, Object> changedFields,
            UUID updatedBy
    ) {
        
        DomainEvent event = DomainEvent.builder()
                .eventType(EVENT_TYPE)
                .source(SOURCE)
                .aggregateId(groupId.toString())
                .aggregateType("ClientGroup")
                .businessId(businessId.toString())
                .userId(updatedBy != null ? updatedBy.toString() : null)
                .build();
        
        // Add group details to payload
        event.addPayload("group_id", groupId.toString());
        event.addPayload("business_id", businessId.toString());
        event.addPayload("group_name", groupName);
        event.addPayload("changed_fields", changedFields);
        event.addPayload("change_count", changedFields != null ? changedFields.size() : 0);
        if (updatedBy != null) {
            event.addPayload("updated_by", updatedBy.toString());
        }
        
        return event;
    }
}

