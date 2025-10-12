package com.bizsecure.portal.module.business.domain.events;

import com.bizsecure.portal.common.events.DomainEvent;

import java.util.UUID;

/**
 * Numbering Sequence Initialized Domain Event
 * 
 * Emitted when a new numbering sequence is initialized for a business.
 * Downstream consumers can:
 * - Warm up caches
 * - Set up monitoring for the sequence
 * - Initialize document templates
 * - Configure related workflows
 * 
 * Event Type: numbering.sequence.initialized
 * Version: 1.0
 */
public class NumberingSequenceInitializedEvent {
    
    private static final String EVENT_TYPE = "numbering.sequence.initialized";
    private static final String SOURCE = "business-module";
    
    /**
     * Create a NumberingSequenceInitializedEvent
     * 
     * @param businessId The business ID
     * @param sequenceId The sequence ID
     * @param sequenceType The document type (INVOICE, QUOTE, etc.)
     * @param year The sequence year
     * @param prefix The sequence prefix
     * @param formatPattern The number format pattern
     * @return DomainEvent
     */
    public static DomainEvent create(
            UUID businessId,
            UUID sequenceId,
            String sequenceType,
            Integer year,
            String prefix,
            String formatPattern
    ) {
        
        DomainEvent event = DomainEvent.builder()
                .eventType(EVENT_TYPE)
                .source(SOURCE)
                .aggregateId(sequenceId.toString())
                .aggregateType("NumberingSequence")
                .businessId(businessId.toString())
                .build();
        
        // Add sequence details to payload
        event.addPayload("sequence_id", sequenceId.toString());
        event.addPayload("business_id", businessId.toString());
        event.addPayload("sequence_type", sequenceType);
        event.addPayload("sequence_year", year);
        event.addPayload("prefix", prefix != null ? prefix : "");
        event.addPayload("format_pattern", formatPattern);
        
        return event;
    }
}

