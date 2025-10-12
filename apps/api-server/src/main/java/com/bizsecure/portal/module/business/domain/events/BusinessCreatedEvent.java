package com.bizsecure.portal.module.business.domain.events;

import com.bizsecure.portal.common.events.DomainEvent;
import lombok.experimental.SuperBuilder;

import java.util.UUID;

/**
 * Business Created Domain Event
 * 
 * Emitted when a new business is created.
 * Downstream consumers can:
 * - Initialize default settings
 * - Create numbering sequences
 * - Set up welcome email
 * - Create default categories
 * - Initialize analytics
 * 
 * Event Type: business.created
 * Version: 1.0
 */
@SuperBuilder
public class BusinessCreatedEvent {
    
    private static final String EVENT_TYPE = "business.created";
    private static final String SOURCE = "business-module";
    
    /**
     * Create a BusinessCreatedEvent with standard structure
     * 
     * @param businessId The ID of the created business
     * @param businessName The name of the business
     * @param ownerId The owner user ID
     * @param industry The business industry
     * @param country The business country
     * @param subscriptionPlan The subscription plan
     * @return DomainEvent
     */
    public static DomainEvent create(
            UUID businessId,
            String businessName,
            UUID ownerId,
            String industry,
            String country,
            String subscriptionPlan
    ) {
        
        DomainEvent event = DomainEvent.builder()
                .eventType(EVENT_TYPE)
                .source(SOURCE)
                .aggregateId(businessId.toString())
                .aggregateType("Business")
                .businessId(businessId.toString())
                .userId(ownerId.toString())
                .build();
        
        // Add business details to payload
        event.addPayload("business_id", businessId.toString());
        event.addPayload("business_name", businessName);
        event.addPayload("owner_id", ownerId.toString());
        event.addPayload("industry", industry);
        event.addPayload("country", country);
        event.addPayload("subscription_plan", subscriptionPlan);
        
        return event;
    }
}

