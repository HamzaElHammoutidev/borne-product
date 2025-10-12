package com.bizsecure.portal.module.inventory.application.dto;

import com.bizsecure.portal.module.inventory.domain.entity.StockMovement.MovementType;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.UUID;

/**
 * DTO for recording a stock movement
 */
public class RecordStockMovementRequest {
    
    @NotNull(message = "Inventory item ID is required")
    private UUID inventoryItemId;
    
    @NotNull(message = "Warehouse ID is required")
    private UUID warehouseId;
    
    @NotNull(message = "Movement type is required")
    private MovementType movementType;
    
    @NotNull(message = "Quantity is required")
    @DecimalMin(value = "0.001", message = "Quantity must be greater than zero")
    private BigDecimal quantity;
    
    @DecimalMin(value = "0.0", message = "Unit cost cannot be negative")
    private BigDecimal unitCost;
    
    @Size(max = 255, message = "Reference cannot exceed 255 characters")
    private String reference;
    
    @Size(max = 500, message = "Notes cannot exceed 500 characters")
    private String notes;
    
    // Constructors
    public RecordStockMovementRequest() {}
    
    public RecordStockMovementRequest(UUID inventoryItemId, UUID warehouseId, 
                                     MovementType movementType, BigDecimal quantity) {
        this.inventoryItemId = inventoryItemId;
        this.warehouseId = warehouseId;
        this.movementType = movementType;
        this.quantity = quantity;
    }
    
    // Getters and Setters
    public UUID getInventoryItemId() { return inventoryItemId; }
    public void setInventoryItemId(UUID inventoryItemId) { this.inventoryItemId = inventoryItemId; }
    
    public UUID getWarehouseId() { return warehouseId; }
    public void setWarehouseId(UUID warehouseId) { this.warehouseId = warehouseId; }
    
    public MovementType getMovementType() { return movementType; }
    public void setMovementType(MovementType movementType) { this.movementType = movementType; }
    
    public BigDecimal getQuantity() { return quantity; }
    public void setQuantity(BigDecimal quantity) { this.quantity = quantity; }
    
    public BigDecimal getUnitCost() { return unitCost; }
    public void setUnitCost(BigDecimal unitCost) { this.unitCost = unitCost; }
    
    public String getReference() { return reference; }
    public void setReference(String reference) { this.reference = reference; }
    
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}

