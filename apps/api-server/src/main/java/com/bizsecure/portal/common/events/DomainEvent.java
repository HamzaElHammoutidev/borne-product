package com.bizsecure.portal.common.events;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Base Domain Event
 * Enterprise-level event structure for inter-module communication
 * 
 * Event-driven architecture enables:
 * - Loose coupling between modules
 * - Asynchronous processing
 * - Audit trail
 * - Integration with external systems
 * 
 * Event format follows CloudEvents specification where applicable
 * 
 * @author BizSecure Engineering Team
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DomainEvent {
    
    /**
     * Unique event ID (UUID)
     */
    @JsonProperty("event_id")
    @Builder.Default
    private String eventId = UUID.randomUUID().toString();
    
    /**
     * Event type (e.g., business.created, business.settings.updated)
     * Follows format: <aggregate>.<action>
     */
    @JsonProperty("event_type")
    private String eventType;
    
    /**
     * Event source (module/service that emitted the event)
     */
    @JsonProperty("source")
    private String source;
    
    /**
     * Timestamp when the event occurred (ISO-8601)
     */
    @JsonProperty("timestamp")
    @Builder.Default
    private Instant timestamp = Instant.now();
    
    /**
     * Aggregate ID (the resource this event is about)
     */
    @JsonProperty("aggregate_id")
    private String aggregateId;
    
    /**
     * Aggregate type (e.g., Business, BusinessSettings, NumberingSequence)
     */
    @JsonProperty("aggregate_type")
    private String aggregateType;
    
    /**
     * Tenant/Business ID (for multi-tenant filtering)
     */
    @JsonProperty("business_id")
    private String businessId;
    
    /**
     * User ID who triggered the event
     */
    @JsonProperty("user_id")
    private String userId;
    
    /**
     * Correlation ID (traceId for distributed tracing)
     */
    @JsonProperty("correlation_id")
    private String correlationId;
    
    /**
     * Event payload (the actual data)
     */
    @JsonProperty("payload")
    @Builder.Default
    private Map<String, Object> payload = new HashMap<>();
    
    /**
     * Metadata (additional context)
     */
    @JsonProperty("metadata")
    @Builder.Default
    private Map<String, Object> metadata = new HashMap<>();
    
    /**
     * Event version (for schema evolution)
     */
    @JsonProperty("version")
    @Builder.Default
    private String version = "1.0";
    
    /**
     * Add a payload field
     */
    public void addPayload(String key, Object value) {
        if (this.payload == null) {
            this.payload = new HashMap<>();
        }
        this.payload.put(key, value);
    }
    
    /**
     * Add a metadata field
     */
    public void addMetadata(String key, Object value) {
        if (this.metadata == null) {
            this.metadata = new HashMap<>();
        }
        this.metadata.put(key, value);
    }
}

