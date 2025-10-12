package com.bizsecure.portal.module.client.domain.event;

import com.bizsecure.portal.common.events.DomainEvent;

import java.util.Set;
import java.util.UUID;

/**
 * Client Added to Group Domain Event
 * 
 * Emitted when one or more clients are added to a group.
 * Downstream consumers can:
 * - Update group membership caches
 * - Trigger group-specific workflows
 * - Send notifications to clients
 * - Update segmentation analytics
 * - Sync to CRM systems
 * 
 * Event Type: clientgroup.member.added
 * Version: 1.0
 */
public class ClientAddedToGroupEvent {
    
    private static final String EVENT_TYPE = "clientgroup.member.added";
    private static final String SOURCE = "client-module";
    
    /**
     * Create a ClientAddedToGroupEvent
     * 
     * @param groupId The group ID
     * @param businessId The business ID (tenant)
     * @param groupName The group name
     * @param clientIds Set of client IDs added to the group
     * @param addedBy The user who added the clients
     * @return DomainEvent
     */
    public static DomainEvent create(
            UUID groupId,
            UUID businessId,
            String groupName,
            Set<UUID> clientIds,
            UUID addedBy
    ) {
        
        DomainEvent event = DomainEvent.builder()
                .eventType(EVENT_TYPE)
                .source(SOURCE)
                .aggregateId(groupId.toString())
                .aggregateType("ClientGroup")
                .businessId(businessId.toString())
                .userId(addedBy != null ? addedBy.toString() : null)
                .build();
        
        // Add details to payload
        event.addPayload("group_id", groupId.toString());
        event.addPayload("business_id", businessId.toString());
        event.addPayload("group_name", groupName);
        event.addPayload("client_ids", clientIds);
        event.addPayload("client_count", clientIds.size());
        if (addedBy != null) {
            event.addPayload("added_by", addedBy.toString());
        }
        
        return event;
    }
}

