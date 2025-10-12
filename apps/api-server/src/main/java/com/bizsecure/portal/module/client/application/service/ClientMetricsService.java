package com.bizsecure.portal.module.client.application.service;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.UUID;
import java.util.concurrent.TimeUnit;

/**
 * Client Metrics Service
 * 
 * Publishes metrics for client module operations.
 * Enables enterprise observability, SLO tracking, and alerting.
 * 
 * Metrics Categories:
 * 1. CRUD Operations (client, contact, group)
 * 2. Search Performance
 * 3. Member Management Operations
 * 4. Event Publishing
 * 
 * Integration: Prometheus/Grafana/CloudWatch
 * 
 * @author BizSecure Engineering Team
 */
@Service
@Slf4j
public class ClientMetricsService {
    
    private final MeterRegistry meterRegistry;
    
    // Counters
    private final Counter clientsCreated;
    private final Counter clientsUpdated;
    private final Counter clientsDeleted;
    private final Counter contactsCreated;
    private final Counter contactsUpdated;
    private final Counter contactsDeleted;
    private final Counter groupsCreated;
    private final Counter groupsUpdated;
    private final Counter groupsDeleted;
    private final Counter searchPerformed;
    private final Counter eventsPublished;
    private final Counter eventsPublishFailed;
    
    // Timers
    private final Timer clientCreateLatency;
    private final Timer clientUpdateLatency;
    private final Timer clientSearchLatency;
    private final Timer groupMemberOperationLatency;
    
    public ClientMetricsService(MeterRegistry meterRegistry) {
        this.meterRegistry = meterRegistry;
        
        // Initialize counters
        this.clientsCreated = Counter.builder("client.created.count")
                .description("Total number of clients created")
                .tag("module", "client")
                .register(meterRegistry);
        
        this.clientsUpdated = Counter.builder("client.updated.count")
                .description("Total number of clients updated")
                .tag("module", "client")
                .register(meterRegistry);
        
        this.clientsDeleted = Counter.builder("client.deleted.count")
                .description("Total number of clients deleted")
                .tag("module", "client")
                .register(meterRegistry);
        
        this.contactsCreated = Counter.builder("contact.created.count")
                .description("Total number of contacts created")
                .tag("module", "client")
                .register(meterRegistry);
        
        this.contactsUpdated = Counter.builder("contact.updated.count")
                .description("Total number of contacts updated")
                .tag("module", "client")
                .register(meterRegistry);
        
        this.contactsDeleted = Counter.builder("contact.deleted.count")
                .description("Total number of contacts deleted")
                .tag("module", "client")
                .register(meterRegistry);
        
        this.groupsCreated = Counter.builder("clientgroup.created.count")
                .description("Total number of client groups created")
                .tag("module", "client")
                .register(meterRegistry);
        
        this.groupsUpdated = Counter.builder("clientgroup.updated.count")
                .description("Total number of client groups updated")
                .tag("module", "client")
                .register(meterRegistry);
        
        this.groupsDeleted = Counter.builder("clientgroup.deleted.count")
                .description("Total number of client groups deleted")
                .tag("module", "client")
                .register(meterRegistry);
        
        this.searchPerformed = Counter.builder("client.search.count")
                .description("Total number of client searches performed")
                .tag("module", "client")
                .register(meterRegistry);
        
        this.eventsPublished = Counter.builder("client.events.published.count")
                .description("Total number of domain events published")
                .tag("module", "client")
                .register(meterRegistry);
        
        this.eventsPublishFailed = Counter.builder("client.events.failed.count")
                .description("Total number of domain event publish failures")
                .tag("module", "client")
                .register(meterRegistry);
        
        // Initialize timers
        this.clientCreateLatency = Timer.builder("client.create.latency")
                .description("Client creation operation latency")
                .tag("module", "client")
                .register(meterRegistry);
        
        this.clientUpdateLatency = Timer.builder("client.update.latency")
                .description("Client update operation latency")
                .tag("module", "client")
                .register(meterRegistry);
        
        this.clientSearchLatency = Timer.builder("client.search.latency")
                .description("Client search operation latency")
                .tag("module", "client")
                .register(meterRegistry);
        
        this.groupMemberOperationLatency = Timer.builder("clientgroup.member.operation.latency")
                .description("Group member add/remove operation latency")
                .tag("module", "client")
                .register(meterRegistry);
    }
    
    // Client Operations
    
    public void recordClientCreated(UUID businessId, String traceId) {
        clientsCreated.increment();
        log.debug("Metric recorded: client.created, businessId={}, traceId={}", businessId, traceId);
    }
    
    public void recordClientUpdated(UUID businessId, int fieldsChanged, String traceId) {
        clientsUpdated.increment();
        meterRegistry.counter("client.updated.fields.count", 
                "module", "client",
                "business_id", businessId.toString()
        ).increment(fieldsChanged);
        log.debug("Metric recorded: client.updated, fieldsChanged={}, traceId={}", fieldsChanged, traceId);
    }
    
    public void recordClientDeleted(UUID businessId, String traceId) {
        clientsDeleted.increment();
        log.debug("Metric recorded: client.deleted, businessId={}, traceId={}", businessId, traceId);
    }
    
    public void recordClientCreateLatency(long durationMs) {
        clientCreateLatency.record(durationMs, TimeUnit.MILLISECONDS);
    }
    
    public void recordClientUpdateLatency(long durationMs) {
        clientUpdateLatency.record(durationMs, TimeUnit.MILLISECONDS);
    }
    
    // Contact Operations
    
    public void recordContactCreated(UUID businessId, String traceId) {
        contactsCreated.increment();
        log.debug("Metric recorded: contact.created, businessId={}, traceId={}", businessId, traceId);
    }
    
    public void recordContactUpdated(UUID businessId, String traceId) {
        contactsUpdated.increment();
    }
    
    public void recordContactDeleted(UUID businessId, String traceId) {
        contactsDeleted.increment();
    }
    
    // Group Operations
    
    public void recordGroupCreated(UUID businessId, String traceId) {
        groupsCreated.increment();
        log.debug("Metric recorded: clientgroup.created, businessId={}, traceId={}", businessId, traceId);
    }
    
    public void recordGroupUpdated(UUID businessId, String traceId) {
        groupsUpdated.increment();
    }
    
    public void recordGroupDeleted(UUID businessId, int memberCount, String traceId) {
        groupsDeleted.increment();
        meterRegistry.counter("clientgroup.members.removed.count",
                "module", "client",
                "business_id", businessId.toString()
        ).increment(memberCount);
    }
    
    public void recordMemberOperation(String operation, int memberCount, long durationMs) {
        meterRegistry.counter("clientgroup.member.operation.count",
                "module", "client",
                "operation", operation
        ).increment();
        
        meterRegistry.counter("clientgroup.members.affected.count",
                "module", "client",
                "operation", operation
        ).increment(memberCount);
        
        groupMemberOperationLatency.record(durationMs, TimeUnit.MILLISECONDS);
    }
    
    // Search Operations
    
    public void recordSearchPerformed(UUID businessId, long latencyMs, int resultCount, String traceId) {
        searchPerformed.increment();
        clientSearchLatency.record(latencyMs, TimeUnit.MILLISECONDS);
        
        meterRegistry.counter("client.search.results.count",
                "module", "client",
                "business_id", businessId.toString()
        ).increment(resultCount);
        
        log.debug("Metric recorded: client.search, latencyMs={}, resultCount={}, traceId={}", 
                latencyMs, resultCount, traceId);
    }
    
    // Event Publishing
    
    public void recordEventPublished(String eventType, UUID businessId) {
        eventsPublished.increment();
        meterRegistry.counter("client.events.by_type.count",
                "module", "client",
                "event_type", eventType,
                "business_id", businessId.toString()
        ).increment();
    }
    
    public void recordEventPublishFailed(String eventType, UUID businessId) {
        eventsPublishFailed.increment();
        meterRegistry.counter("client.events.failed.by_type.count",
                "module", "client",
                "event_type", eventType,
                "business_id", businessId.toString()
        ).increment();
    }
    
    /**
     * Record custom metric
     */
    public void recordCustomMetric(String metricName, String tagKey, String tagValue, double value) {
        meterRegistry.counter(metricName,
                "module", "client",
                tagKey, tagValue
        ).increment(value);
    }
}

