package com.bizsecure.portal.common.events;

import com.bizsecure.portal.common.logging.LoggingContextHolder;
import com.bizsecure.portal.common.security.TenantContextHolder;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Domain Event Publisher
 * Publishes domain events to the application event bus
 * 
 * Uses Spring's ApplicationEventPublisher for in-process events.
 * Can be extended to publish to external message brokers (Kafka, RabbitMQ, etc.)
 * 
 * Enterprise features:
 * - Automatic correlation ID injection (from logging context)
 * - Tenant context propagation
 * - User context propagation
 * - Structured logging of all events
 * - Async processing support
 * 
 * @author BizSecure Engineering Team
 */
@Component
@Slf4j
@RequiredArgsConstructor
public class DomainEventPublisher {
    
    private final ApplicationEventPublisher eventPublisher;
    
    /**
     * Publish a domain event
     * Automatically enriches event with correlation/tenant/user context
     * 
     * @param event The domain event to publish
     */
    public void publish(DomainEvent event) {
        
        // Enrich event with context from current request
        enrichEventWithContext(event);
        
        // Log event emission
        log.info("Publishing domain event: type={}, aggregateId={}, businessId={}, correlationId={}",
                event.getEventType(),
                event.getAggregateId(),
                event.getBusinessId(),
                event.getCorrelationId());
        
        // Publish to Spring event bus (synchronous by default)
        eventPublisher.publishEvent(event);
        
        // TODO: Async publishing to external broker (Kafka/RabbitMQ)
        // publishToExternalBroker(event);
    }
    
    /**
     * Publish event asynchronously
     * For long-running event handlers that shouldn't block the current request
     * 
     * @param event The domain event to publish
     */
    public void publishAsync(DomainEvent event) {
        
        // Enrich event with context
        enrichEventWithContext(event);
        
        log.debug("Publishing async domain event: type={}, aggregateId={}",
                event.getEventType(),
                event.getAggregateId());
        
        // Wrap in async event wrapper
        AsyncDomainEventWrapper wrapper = new AsyncDomainEventWrapper(event);
        eventPublisher.publishEvent(wrapper);
    }
    
    /**
     * Enrich event with current request context
     * Propagates correlation, tenant, and user IDs automatically
     */
    private void enrichEventWithContext(DomainEvent event) {
        
        // Set correlation ID from logging context (traceId)
        if (event.getCorrelationId() == null) {
            String traceId = LoggingContextHolder.getTraceId();
            if (traceId != null) {
                event.setCorrelationId(traceId);
            }
        }
        
        // Set business ID from tenant context
        if (event.getBusinessId() == null) {
            UUID businessId = TenantContextHolder.getTenantId();
            if (businessId != null) {
                event.setBusinessId(businessId.toString());
            }
        }
        
        // Set user ID from logging context
        if (event.getUserId() == null) {
            String userId = LoggingContextHolder.getUserId();
            if (userId != null) {
                event.setUserId(userId);
            }
        }
        
        // Add request metadata
        String requestPath = LoggingContextHolder.getRequestPath();
        String requestMethod = LoggingContextHolder.getRequestMethod();
        if (requestPath != null) {
            event.addMetadata("request_path", requestPath);
        }
        if (requestMethod != null) {
            event.addMetadata("request_method", requestMethod);
        }
    }
    
    /**
     * Wrapper for async event publishing
     * Spring's @EventListener can distinguish between sync and async by event type
     */
    public static class AsyncDomainEventWrapper {
        private final DomainEvent event;
        
        public AsyncDomainEventWrapper(DomainEvent event) {
            this.event = event;
        }
        
        public DomainEvent getEvent() {
            return event;
        }
    }
}

