package com.bizsecure.portal.module.business.domain.events;

import com.bizsecure.portal.common.events.DomainEvent;

import java.util.Map;
import java.util.UUID;

/**
 * Business Settings Updated Domain Event
 * 
 * Emitted when business settings are modified.
 * Downstream consumers can:
 * - Invalidate caches
 * - Update dependent configurations
 * - Notify users of changes
 * - Sync settings to external systems
 * - Audit configuration changes
 * 
 * Event Type: business.settings.updated
 * Version: 1.0
 */
public class BusinessSettingsUpdatedEvent {
    
    private static final String EVENT_TYPE = "business.settings.updated";
    private static final String SOURCE = "business-module";
    
    /**
     * Create a BusinessSettingsUpdatedEvent
     * 
     * @param businessId The business ID
     * @param settingsId The settings record ID
     * @param changedFields Map of changed field names → new values
     * @return DomainEvent
     */
    public static DomainEvent create(
            UUID businessId,
            UUID settingsId,
            Map<String, Object> changedFields
    ) {
        
        DomainEvent event = DomainEvent.builder()
                .eventType(EVENT_TYPE)
                .source(SOURCE)
                .aggregateId(settingsId.toString())
                .aggregateType("BusinessSettings")
                .businessId(businessId.toString())
                .build();
        
        // Add settings details to payload
        event.addPayload("settings_id", settingsId.toString());
        event.addPayload("business_id", businessId.toString());
        event.addPayload("changed_fields", changedFields);
        event.addPayload("change_count", changedFields != null ? changedFields.size() : 0);
        
        return event;
    }
    
    /**
     * Create event with specific field change
     * Convenience method for single-field updates
     */
    public static DomainEvent createForField(
            UUID businessId,
            UUID settingsId,
            String fieldName,
            Object oldValue,
            Object newValue
    ) {
        
        DomainEvent event = create(businessId, settingsId, Map.of(fieldName, newValue));
        
        // Add change detail to metadata
        event.addMetadata("field_name", fieldName);
        event.addMetadata("old_value", oldValue);
        event.addMetadata("new_value", newValue);
        
        return event;
    }
}

