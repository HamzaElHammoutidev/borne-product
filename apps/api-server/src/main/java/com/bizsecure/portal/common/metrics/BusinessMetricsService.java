package com.bizsecure.portal.common.metrics;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Business Metrics Service
 * Implements enterprise observability with Micrometer
 * 
 * Golden Signals:
 * - Latency: Request duration (P50, P95, P99)
 * - Traffic: Request rate (requests/second)
 * - Errors: Error rate (errors/total)
 * - Saturation: Resource utilization
 * 
 * Business Metrics:
 * - Business creation/activation/deactivation
 * - Active business count
 * - Subscription status distribution
 * - Settings updates
 * 
 * Numbering Metrics:
 * - Number generation success/failure
 * - Optimistic lock conflicts
 * - Retry counts
 * - Sequence initialization
 * 
 * @author BizSecure Engineering Team
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class BusinessMetricsService {
    
    private final MeterRegistry meterRegistry;
    
    // Counters
    private Counter businessCreatedCounter;
    private Counter businessActivatedCounter;
    private Counter businessDeactivatedCounter;
    private Counter settingsUpdatedCounter;
    
    // Numbering counters
    private Counter numberingSuccessCounter;
    private Counter numberingConflictCounter;
    private Counter numberingRetryCounter;
    private Counter sequenceInitializedCounter;
    
    // Gauges (use AtomicInteger for thread-safety)
    private final AtomicInteger activeBusinessCount = new AtomicInteger(0);
    private final ConcurrentHashMap<UUID, Boolean> businessStatusCache = new ConcurrentHashMap<>();
    
    // Timers
    private Timer businessCreationTimer;
    private Timer settingsUpdateTimer;
    private Timer numberingGenerationTimer;
    
    /**
     * Initialize metrics (called once at startup)
     */
    public void initializeMetrics() {
        
        // Business counters
        businessCreatedCounter = Counter.builder("biz.created.total")
                .description("Total number of businesses created")
                .tag("module", "business")
                .register(meterRegistry);
        
        businessActivatedCounter = Counter.builder("biz.activated.total")
                .description("Total number of businesses activated")
                .tag("module", "business")
                .register(meterRegistry);
        
        businessDeactivatedCounter = Counter.builder("biz.deactivated.total")
                .description("Total number of businesses deactivated")
                .tag("module", "business")
                .register(meterRegistry);
        
        settingsUpdatedCounter = Counter.builder("biz.settings.updated.total")
                .description("Total number of business settings updates")
                .tag("module", "business")
                .register(meterRegistry);
        
        // Numbering counters
        numberingSuccessCounter = Counter.builder("biz.numbering.next.success.total")
                .description("Successful number generations")
                .tag("module", "numbering")
                .register(meterRegistry);
        
        numberingConflictCounter = Counter.builder("biz.numbering.next.conflict.total")
                .description("Optimistic lock conflicts during number generation")
                .tag("module", "numbering")
                .register(meterRegistry);
        
        numberingRetryCounter = Counter.builder("biz.numbering.next.retry.total")
                .description("Number generation retry attempts")
                .tag("module", "numbering")
                .register(meterRegistry);
        
        sequenceInitializedCounter = Counter.builder("biz.numbering.sequence.initialized.total")
                .description("Total numbering sequences initialized")
                .tag("module", "numbering")
                .register(meterRegistry);
        
        // Gauges
        Gauge.builder("biz.active.gauge", activeBusinessCount, AtomicInteger::get)
                .description("Current number of active businesses")
                .tag("module", "business")
                .register(meterRegistry);
        
        // Timers (for latency tracking)
        businessCreationTimer = Timer.builder("biz.creation.duration")
                .description("Business creation duration")
                .tag("module", "business")
                .publishPercentiles(0.5, 0.95, 0.99) // P50, P95, P99
                .register(meterRegistry);
        
        settingsUpdateTimer = Timer.builder("biz.settings.update.duration")
                .description("Settings update duration")
                .tag("module", "business")
                .publishPercentiles(0.5, 0.95, 0.99)
                .register(meterRegistry);
        
        numberingGenerationTimer = Timer.builder("biz.numbering.generation.duration")
                .description("Number generation duration (including retries)")
                .tag("module", "numbering")
                .publishPercentiles(0.5, 0.95, 0.99)
                .register(meterRegistry);
        
        log.info("Business metrics initialized successfully");
    }
    
    // ===================== Business Metrics =====================
    
    /**
     * Record business creation
     */
    public void recordBusinessCreated(UUID businessId, String subscriptionPlan) {
        businessCreatedCounter.increment();
        activeBusinessCount.incrementAndGet();
        businessStatusCache.put(businessId, true);
        
        // Tagged counter by subscription plan
        Counter.builder("biz.created.by_plan.total")
                .tag("plan", subscriptionPlan != null ? subscriptionPlan : "unknown")
                .register(meterRegistry)
                .increment();
    }
    
    /**
     * Record business activation
     */
    public void recordBusinessActivated(UUID businessId) {
        businessActivatedCounter.increment();
        businessStatusCache.put(businessId, true);
        updateActiveBusinessCount();
    }
    
    /**
     * Record business deactivation
     */
    public void recordBusinessDeactivated(UUID businessId) {
        businessDeactivatedCounter.increment();
        businessStatusCache.put(businessId, false);
        updateActiveBusinessCount();
    }
    
    /**
     * Record settings update
     */
    public void recordSettingsUpdated(UUID businessId, int fieldCount) {
        settingsUpdatedCounter.increment();
        
        // Tagged counter by field count (categorized)
        String category = fieldCount <= 3 ? "small" : fieldCount <= 10 ? "medium" : "large";
        Counter.builder("biz.settings.updated.by_size.total")
                .tag("size", category)
                .register(meterRegistry)
                .increment();
    }
    
    /**
     * Time a business creation operation
     */
    public <T> T timeBusinessCreation(java.util.function.Supplier<T> operation) {
        return businessCreationTimer.record(operation);
    }
    
    /**
     * Time a settings update operation
     */
    public <T> T timeSettingsUpdate(java.util.function.Supplier<T> operation) {
        return settingsUpdateTimer.record(operation);
    }
    
    // ===================== Numbering Metrics =====================
    
    /**
     * Record successful number generation
     */
    public void recordNumberingSuccess(String sequenceType, UUID businessId, long durationMs) {
        numberingSuccessCounter.increment();
        
        // Tagged counter by sequence type
        Counter.builder("biz.numbering.success.by_type.total")
                .tag("type", sequenceType)
                .register(meterRegistry)
                .increment();
        
        // Record duration
        Timer.builder("biz.numbering.duration.by_type")
                .tag("type", sequenceType)
                .register(meterRegistry)
                .record(java.time.Duration.ofMillis(durationMs));
    }
    
    /**
     * Record optimistic lock conflict
     */
    public void recordNumberingConflict(String sequenceType, int attemptNumber) {
        numberingConflictCounter.increment();
        
        // Tagged counter by attempt
        Counter.builder("biz.numbering.conflict.by_attempt.total")
                .tag("type", sequenceType)
                .tag("attempt", String.valueOf(attemptNumber))
                .register(meterRegistry)
                .increment();
    }
    
    /**
     * Record retry attempt
     */
    public void recordNumberingRetry(String sequenceType) {
        numberingRetryCounter.increment();
        
        Counter.builder("biz.numbering.retry.by_type.total")
                .tag("type", sequenceType)
                .register(meterRegistry)
                .increment();
    }
    
    /**
     * Record sequence initialization
     */
    public void recordSequenceInitialized(String sequenceType, Integer year) {
        sequenceInitializedCounter.increment();
        
        Counter.builder("biz.numbering.sequence.init.by_type.total")
                .tag("type", sequenceType)
                .tag("year", String.valueOf(year))
                .register(meterRegistry)
                .increment();
    }
    
    /**
     * Time a number generation operation
     */
    public <T> T timeNumberGeneration(java.util.function.Supplier<T> operation) {
        return numberingGenerationTimer.record(operation);
    }
    
    // ===================== Helper Methods =====================
    
    /**
     * Update active business count from cache
     */
    private void updateActiveBusinessCount() {
        long count = businessStatusCache.values().stream()
                .filter(Boolean::booleanValue)
                .count();
        activeBusinessCount.set((int) count);
    }
    
    /**
     * Refresh active business count from database
     * Should be called periodically (e.g., every 5 minutes)
     */
    public void refreshActiveBusinessCount(int count) {
        activeBusinessCount.set(count);
        log.debug("Refreshed active business count: {}", count);
    }
}

