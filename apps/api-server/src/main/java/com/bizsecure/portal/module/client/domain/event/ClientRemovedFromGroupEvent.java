package com.bizsecure.portal.module.client.domain.event;

import com.bizsecure.portal.common.events.DomainEvent;

import java.util.Set;
import java.util.UUID;

/**
 * Client Removed from Group Domain Event
 * 
 * Emitted when one or more clients are removed from a group.
 * Downstream consumers can:
 * - Update group membership caches
 * - Cancel group-specific workflows for removed clients
 * - Send notifications
 * - Update segmentation analytics
 * - Sync to CRM systems
 * 
 * Event Type: clientgroup.member.removed
 * Version: 1.0
 */
public class ClientRemovedFromGroupEvent {
    
    private static final String EVENT_TYPE = "clientgroup.member.removed";
    private static final String SOURCE = "client-module";
    
    /**
     * Create a ClientRemovedFromGroupEvent
     * 
     * @param groupId The group ID
     * @param businessId The business ID (tenant)
     * @param groupName The group name
     * @param clientIds Set of client IDs removed from the group
     * @param removedBy The user who removed the clients
     * @return DomainEvent
     */
    public static DomainEvent create(
            UUID groupId,
            UUID businessId,
            String groupName,
            Set<UUID> clientIds,
            UUID removedBy
    ) {
        
        DomainEvent event = DomainEvent.builder()
                .eventType(EVENT_TYPE)
                .source(SOURCE)
                .aggregateId(groupId.toString())
                .aggregateType("ClientGroup")
                .businessId(businessId.toString())
                .userId(removedBy != null ? removedBy.toString() : null)
                .build();
        
        // Add details to payload
        event.addPayload("group_id", groupId.toString());
        event.addPayload("business_id", businessId.toString());
        event.addPayload("group_name", groupName);
        event.addPayload("client_ids", clientIds);
        event.addPayload("client_count", clientIds.size());
        if (removedBy != null) {
            event.addPayload("removed_by", removedBy.toString());
        }
        
        return event;
    }
}

