package com.bizsecure.portal.module.client.domain.event;

import com.bizsecure.portal.common.events.DomainEvent;

import java.util.UUID;

/**
 * ClientGroup Deleted Domain Event
 * 
 * Emitted when a client group is deleted.
 * Downstream consumers can:
 * - Remove group from active lists
 * - Update group count metrics
 * - Cancel group-related workflows
 * - Sync deletion to external systems
 * - Archive group-related data
 * - Update client segmentation
 * 
 * Event Type: clientgroup.deleted
 * Version: 1.0
 */
public class ClientGroupDeletedEvent {
    
    private static final String EVENT_TYPE = "clientgroup.deleted";
    private static final String SOURCE = "client-module";
    
    /**
     * Create a ClientGroupDeletedEvent
     * 
     * @param groupId The ID of the deleted group
     * @param businessId The business ID (tenant)
     * @param groupName The group name
     * @param memberCount Number of members before deletion
     * @param deletedBy The user who deleted the group
     * @return DomainEvent
     */
    public static DomainEvent create(
            UUID groupId,
            UUID businessId,
            String groupName,
            Integer memberCount,
            UUID deletedBy
    ) {
        
        DomainEvent event = DomainEvent.builder()
                .eventType(EVENT_TYPE)
                .source(SOURCE)
                .aggregateId(groupId.toString())
                .aggregateType("ClientGroup")
                .businessId(businessId.toString())
                .userId(deletedBy != null ? deletedBy.toString() : null)
                .build();
        
        // Add group details to payload
        event.addPayload("group_id", groupId.toString());
        event.addPayload("business_id", businessId.toString());
        event.addPayload("group_name", groupName);
        event.addPayload("member_count", memberCount);
        if (deletedBy != null) {
            event.addPayload("deleted_by", deletedBy.toString());
        }
        
        return event;
    }
}

