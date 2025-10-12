package com.bizsecure.portal.module.client.domain.event;

import com.bizsecure.portal.common.events.DomainEvent;

import java.util.UUID;

/**
 * ClientGroup Created Domain Event
 * 
 * Emitted when a new client group is created.
 * Downstream consumers can:
 * - Update group count metrics
 * - Initialize group-specific workflows
 * - Sync to external systems
 * - Set up group notifications
 * - Create group analytics dashboards
 * 
 * Event Type: clientgroup.created
 * Version: 1.0
 */
public class ClientGroupCreatedEvent {
    
    private static final String EVENT_TYPE = "clientgroup.created";
    private static final String SOURCE = "client-module";
    
    /**
     * Create a ClientGroupCreatedEvent
     * 
     * @param groupId The ID of the created group
     * @param businessId The business ID (tenant)
     * @param groupName The group name
     * @param groupType The group type (MANUAL, AUTO, SYSTEM)
     * @param createdBy The user who created the group
     * @return DomainEvent
     */
    public static DomainEvent create(
            UUID groupId,
            UUID businessId,
            String groupName,
            String groupType,
            UUID createdBy
    ) {
        
        DomainEvent event = DomainEvent.builder()
                .eventType(EVENT_TYPE)
                .source(SOURCE)
                .aggregateId(groupId.toString())
                .aggregateType("ClientGroup")
                .businessId(businessId.toString())
                .userId(createdBy != null ? createdBy.toString() : null)
                .build();
        
        // Add group details to payload
        event.addPayload("group_id", groupId.toString());
        event.addPayload("business_id", businessId.toString());
        event.addPayload("group_name", groupName);
        event.addPayload("group_type", groupType);
        if (createdBy != null) {
            event.addPayload("created_by", createdBy.toString());
        }
        
        return event;
    }
}

