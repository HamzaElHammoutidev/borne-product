package com.bizsecure.portal.module.inventory.domain.exception;

import java.util.UUID;

/**
 * Exception thrown when a warehouse location is not found
 */
public class WarehouseNotFoundException extends RuntimeException {
    
    private final UUID warehouseId;
    
    public WarehouseNotFoundException(UUID warehouseId) {
        super("Warehouse location not found with ID: " + warehouseId);
        this.warehouseId = warehouseId;
    }
    
    public WarehouseNotFoundException(UUID warehouseId, String message) {
        super(message);
        this.warehouseId = warehouseId;
    }
    
    public WarehouseNotFoundException(String message) {
        super(message);
        this.warehouseId = null;
    }
    
    public UUID getWarehouseId() {
        return warehouseId;
    }
}

