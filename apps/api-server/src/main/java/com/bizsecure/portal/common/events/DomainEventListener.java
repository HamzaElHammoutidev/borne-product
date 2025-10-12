package com.bizsecure.portal.common.events;

import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

/**
 * Domain Event Listener
 * Example listener showing how to consume domain events
 * 
 * Enterprise patterns demonstrated:
 * - Synchronous event handling
 * - Asynchronous event handling (@Async)
 * - Event filtering by type
 * - Structured logging of events
 * 
 * This is a base implementation. Create specific listeners in each module
 * to handle events relevant to that module.
 * 
 * @author BizSecure Engineering Team
 */
@Component
@Slf4j
public class DomainEventListener {
    
    /**
     * Handle all domain events (synchronous)
     * Useful for audit logging and monitoring
     */
    @EventListener
    public void handleDomainEvent(DomainEvent event) {
        
        log.info("Domain event received: type={}, aggregateId={}, businessId={}, correlationId={}",
                event.getEventType(),
                event.getAggregateId(),
                event.getBusinessId(),
                event.getCorrelationId());
        
        // Log to separate audit file for compliance
        if (log.isDebugEnabled()) {
            log.debug("Event payload: {}", event.getPayload());
            log.debug("Event metadata: {}", event.getMetadata());
        }
        
        // TODO: Publish to external event store (for event sourcing)
        // TODO: Publish to external message broker (Kafka/RabbitMQ)
    }
    
    /**
     * Handle async events (non-blocking)
     * For long-running event handlers
     */
    @EventListener
    @Async
    public void handleAsyncDomainEvent(DomainEventPublisher.AsyncDomainEventWrapper wrapper) {
        
        DomainEvent event = wrapper.getEvent();
        
        log.info("Async domain event received: type={}, aggregateId={}",
                event.getEventType(),
                event.getAggregateId());
        
        // Process asynchronously
        // Examples:
        // - Send email notifications
        // - Update search indexes
        // - Generate reports
        // - Call external webhooks
    }
    
    /**
     * Handle business creation events specifically
     * Demonstrates event filtering by type
     */
    @EventListener(condition = "#event.eventType == 'business.created'")
    public void handleBusinessCreated(DomainEvent event) {
        
        log.info("Business created: businessId={}, name={}",
                event.getAggregateId(),
                event.getPayload().get("business_name"));
        
        // Business-specific initialization logic
        // Examples:
        // - Send welcome email
        // - Create default categories
        // - Initialize analytics
        // - Set up integrations
    }
    
    /**
     * Handle settings update events
     */
    @EventListener(condition = "#event.eventType == 'business.settings.updated'")
    public void handleSettingsUpdated(DomainEvent event) {
        
        log.info("Business settings updated: businessId={}, changedFields={}",
                event.getBusinessId(),
                event.getPayload().get("changed_fields"));
        
        // Settings update logic
        // Examples:
        // - Invalidate caches
        // - Update dependent services
        // - Notify administrators
        // - Sync to external systems
    }
    
    /**
     * Handle numbering sequence initialization
     */
    @EventListener(condition = "#event.eventType == 'numbering.sequence.initialized'")
    public void handleSequenceInitialized(DomainEvent event) {
        
        log.info("Numbering sequence initialized: businessId={}, type={}, year={}",
                event.getBusinessId(),
                event.getPayload().get("sequence_type"),
                event.getPayload().get("sequence_year"));
        
        // Sequence initialization logic
        // Examples:
        // - Warm up caches
        // - Configure monitoring
        // - Set up alerts
    }
}

