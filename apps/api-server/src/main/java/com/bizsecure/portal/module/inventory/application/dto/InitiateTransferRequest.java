package com.bizsecure.portal.module.inventory.application.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.UUID;

/**
 * DTO for initiating an inventory transfer
 */
public class InitiateTransferRequest {
    
    @NotNull(message = "Inventory item ID is required")
    private UUID inventoryItemId;
    
    @NotNull(message = "Source warehouse ID is required")
    private UUID fromWarehouseId;
    
    @NotNull(message = "Destination warehouse ID is required")
    private UUID toWarehouseId;
    
    @NotNull(message = "Quantity is required")
    @DecimalMin(value = "0.001", message = "Quantity must be greater than zero")
    private BigDecimal quantity;
    
    @Size(max = 255, message = "Reference cannot exceed 255 characters")
    private String reference;
    
    @Size(max = 1000, message = "Notes cannot exceed 1000 characters")
    private String notes;
    
    // Constructors
    public InitiateTransferRequest() {}
    
    public InitiateTransferRequest(UUID inventoryItemId, UUID fromWarehouseId, 
                                   UUID toWarehouseId, BigDecimal quantity) {
        this.inventoryItemId = inventoryItemId;
        this.fromWarehouseId = fromWarehouseId;
        this.toWarehouseId = toWarehouseId;
        this.quantity = quantity;
    }
    
    // Getters and Setters
    public UUID getInventoryItemId() { return inventoryItemId; }
    public void setInventoryItemId(UUID inventoryItemId) { this.inventoryItemId = inventoryItemId; }
    
    public UUID getFromWarehouseId() { return fromWarehouseId; }
    public void setFromWarehouseId(UUID fromWarehouseId) { this.fromWarehouseId = fromWarehouseId; }
    
    public UUID getToWarehouseId() { return toWarehouseId; }
    public void setToWarehouseId(UUID toWarehouseId) { this.toWarehouseId = toWarehouseId; }
    
    public BigDecimal getQuantity() { return quantity; }
    public void setQuantity(BigDecimal quantity) { this.quantity = quantity; }
    
    public String getReference() { return reference; }
    public void setReference(String reference) { this.reference = reference; }
    
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}

