package com.bizsecure.portal.module.inventory.domain.exception;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Exception thrown when there is insufficient stock for an operation
 */
public class InsufficientStockException extends RuntimeException {
    
    private final UUID inventoryItemId;
    private final UUID warehouseId;
    private final BigDecimal requested;
    private final BigDecimal available;
    
    public InsufficientStockException(UUID inventoryItemId, UUID warehouseId, 
                                     BigDecimal requested, BigDecimal available) {
        super(String.format("Insufficient stock for item %s at warehouse %s. Requested: %s, Available: %s",
                inventoryItemId, warehouseId, requested, available));
        this.inventoryItemId = inventoryItemId;
        this.warehouseId = warehouseId;
        this.requested = requested;
        this.available = available;
    }
    
    public InsufficientStockException(String message) {
        super(message);
        this.inventoryItemId = null;
        this.warehouseId = null;
        this.requested = null;
        this.available = null;
    }
    
    public UUID getInventoryItemId() {
        return inventoryItemId;
    }
    
    public UUID getWarehouseId() {
        return warehouseId;
    }
    
    public BigDecimal getRequested() {
        return requested;
    }
    
    public BigDecimal getAvailable() {
        return available;
    }
}

