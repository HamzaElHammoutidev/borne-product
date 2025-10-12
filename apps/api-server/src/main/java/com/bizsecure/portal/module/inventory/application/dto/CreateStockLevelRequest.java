package com.bizsecure.portal.module.inventory.application.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.UUID;

/**
 * DTO for creating a new stock level
 */
public class CreateStockLevelRequest {
    
    @NotNull(message = "Inventory item ID is required")
    private UUID inventoryItemId;
    
    @NotNull(message = "Warehouse ID is required")
    private UUID warehouseId;
    
    @NotNull(message = "Initial quantity is required")
    @DecimalMin(value = "0.0", message = "Initial quantity cannot be negative")
    private BigDecimal initialQuantity;
    
    // Constructors
    public CreateStockLevelRequest() {}
    
    public CreateStockLevelRequest(UUID inventoryItemId, UUID warehouseId, BigDecimal initialQuantity) {
        this.inventoryItemId = inventoryItemId;
        this.warehouseId = warehouseId;
        this.initialQuantity = initialQuantity;
    }
    
    // Getters and Setters
    public UUID getInventoryItemId() { return inventoryItemId; }
    public void setInventoryItemId(UUID inventoryItemId) { this.inventoryItemId = inventoryItemId; }
    
    public UUID getWarehouseId() { return warehouseId; }
    public void setWarehouseId(UUID warehouseId) { this.warehouseId = warehouseId; }
    
    public BigDecimal getInitialQuantity() { return initialQuantity; }
    public void setInitialQuantity(BigDecimal initialQuantity) { this.initialQuantity = initialQuantity; }
}

