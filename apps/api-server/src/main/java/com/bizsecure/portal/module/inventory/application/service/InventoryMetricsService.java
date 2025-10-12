package com.bizsecure.portal.module.inventory.application.service;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.UUID;
import java.util.concurrent.TimeUnit;

/**
 * Inventory Metrics Service
 * Provides Prometheus/Micrometer metrics for inventory operations
 * Enterprise observability for SLO tracking
 */
@Service
@Slf4j
public class InventoryMetricsService {
    
    private final MeterRegistry meterRegistry;
    
    // Counters
    private final Counter itemsCreatedCounter;
    private final Counter itemsUpdatedCounter;
    private final Counter itemsDeletedCounter;
    private final Counter warehousesCreatedCounter;
    private final Counter stockMovementsRecordedCounter;
    private final Counter transfersInitiatedCounter;
    private final Counter transfersCompletedCounter;
    private final Counter transfersCancelledCounter;
    private final Counter reorderAlertsTriggeredCounter;
    
    // Timers
    private final Timer itemCreateTimer;
    private final Timer stockMovementTimer;
    private final Timer transferCompleteTimer;
    
    public InventoryMetricsService(MeterRegistry meterRegistry) {
        this.meterRegistry = meterRegistry;
        
        // Initialize counters
        this.itemsCreatedCounter = Counter.builder("inventory.items.created")
            .description("Total number of inventory items created")
            .register(meterRegistry);
        
        this.itemsUpdatedCounter = Counter.builder("inventory.items.updated")
            .description("Total number of inventory items updated")
            .register(meterRegistry);
        
        this.itemsDeletedCounter = Counter.builder("inventory.items.deleted")
            .description("Total number of inventory items deleted")
            .register(meterRegistry);
        
        this.warehousesCreatedCounter = Counter.builder("inventory.warehouses.created")
            .description("Total number of warehouses created")
            .register(meterRegistry);
        
        this.stockMovementsRecordedCounter = Counter.builder("inventory.stock.movements.recorded")
            .description("Total number of stock movements recorded")
            .register(meterRegistry);
        
        this.transfersInitiatedCounter = Counter.builder("inventory.transfers.initiated")
            .description("Total number of transfers initiated")
            .register(meterRegistry);
        
        this.transfersCompletedCounter = Counter.builder("inventory.transfers.completed")
            .description("Total number of transfers completed")
            .register(meterRegistry);
        
        this.transfersCancelledCounter = Counter.builder("inventory.transfers.cancelled")
            .description("Total number of transfers cancelled")
            .register(meterRegistry);
        
        this.reorderAlertsTriggeredCounter = Counter.builder("inventory.reorder.alerts.triggered")
            .description("Total number of reorder alerts triggered")
            .register(meterRegistry);
        
        // Initialize timers
        this.itemCreateTimer = Timer.builder("inventory.items.create.duration")
            .description("Time taken to create an inventory item")
            .register(meterRegistry);
        
        this.stockMovementTimer = Timer.builder("inventory.stock.movement.duration")
            .description("Time taken to record a stock movement")
            .register(meterRegistry);
        
        this.transferCompleteTimer = Timer.builder("inventory.transfer.complete.duration")
            .description("Time taken to complete a transfer")
            .register(meterRegistry);
    }
    
    // ===================== Counter Methods =====================
    
    public void recordItemCreated(UUID businessId) {
        itemsCreatedCounter.increment();
        log.debug("Metric: Inventory item created for business: {}", businessId);
    }
    
    public void recordItemUpdated(UUID businessId) {
        itemsUpdatedCounter.increment();
        log.debug("Metric: Inventory item updated for business: {}", businessId);
    }
    
    public void recordItemDeleted(UUID businessId) {
        itemsDeletedCounter.increment();
        log.debug("Metric: Inventory item deleted for business: {}", businessId);
    }
    
    public void recordWarehouseCreated(UUID businessId) {
        warehousesCreatedCounter.increment();
        log.debug("Metric: Warehouse created for business: {}", businessId);
    }
    
    public void recordStockMovement(UUID businessId, String movementType) {
        stockMovementsRecordedCounter.increment();
        
        // Also record by movement type
        Counter.builder("inventory.stock.movements.by.type")
            .tag("type", movementType)
            .tag("businessId", businessId.toString())
            .register(meterRegistry)
            .increment();
        
        log.debug("Metric: Stock movement recorded - business: {}, type: {}", businessId, movementType);
    }
    
    public void recordTransferInitiated(UUID businessId) {
        transfersInitiatedCounter.increment();
        log.debug("Metric: Transfer initiated for business: {}", businessId);
    }
    
    public void recordTransferCompleted(UUID businessId) {
        transfersCompletedCounter.increment();
        log.debug("Metric: Transfer completed for business: {}", businessId);
    }
    
    public void recordTransferCancelled(UUID businessId) {
        transfersCancelledCounter.increment();
        log.debug("Metric: Transfer cancelled for business: {}", businessId);
    }
    
    public void recordReorderAlertTriggered(UUID businessId, int urgency) {
        reorderAlertsTriggeredCounter.increment();
        
        // Also record by urgency level
        Counter.builder("inventory.reorder.alerts.by.urgency")
            .tag("urgency", String.valueOf(urgency))
            .tag("businessId", businessId.toString())
            .register(meterRegistry)
            .increment();
        
        log.debug("Metric: Reorder alert triggered - business: {}, urgency: {}", businessId, urgency);
    }
    
    // ===================== Timer Methods =====================
    
    public void recordItemCreateDuration(long durationMillis) {
        itemCreateTimer.record(durationMillis, TimeUnit.MILLISECONDS);
    }
    
    public void recordStockMovementDuration(long durationMillis) {
        stockMovementTimer.record(durationMillis, TimeUnit.MILLISECONDS);
    }
    
    public void recordTransferCompleteDuration(long durationMillis) {
        transferCompleteTimer.record(durationMillis, TimeUnit.MILLISECONDS);
    }
    
    // ===================== Gauge Methods =====================
    
    public void recordLowStockItemCount(UUID businessId, long count) {
        meterRegistry.gauge("inventory.items.low.stock.count", count);
        log.debug("Metric: Low stock items count - business: {}, count: {}", businessId, count);
    }
    
    public void recordWarehouseCount(UUID businessId, long count) {
        meterRegistry.gauge("inventory.warehouses.count", count);
        log.debug("Metric: Warehouse count - business: {}, count: {}", businessId, count);
    }
}

