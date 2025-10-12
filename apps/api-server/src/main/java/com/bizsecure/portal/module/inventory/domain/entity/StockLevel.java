package com.bizsecure.portal.module.inventory.domain.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;

/**
 * StockLevel Domain Entity
 * Represents the current stock level of an inventory item at a specific warehouse
 * Implements enterprise-level validation and business rules
 */
public class StockLevel {
    private UUID id;
    private UUID businessId;
    private UUID inventoryItemId;
    private UUID warehouseId;
    private BigDecimal quantityOnHand;
    private BigDecimal quantityReserved;
    private LocalDateTime lastCountedAt;
    private LocalDateTime lastMovementAt;
    
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    // Constructor for JPA and adapters
    public StockLevel() {}
    
    /**
     * Constructor for creating a new stock level
     */
    public StockLevel(UUID inventoryItemId, UUID warehouseId, UUID businessId) {
        validateInventoryItemId(inventoryItemId);
        validateWarehouseId(warehouseId);
        validateBusinessId(businessId);
        
        this.id = UUID.randomUUID();
        this.inventoryItemId = inventoryItemId;
        this.warehouseId = warehouseId;
        this.businessId = businessId;
        this.quantityOnHand = BigDecimal.ZERO;
        this.quantityReserved = BigDecimal.ZERO;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    // ===================== Business Methods =====================
    
    /**
     * Adjust quantity on hand
     * Positive values increase stock, negative values decrease stock
     */
    public void adjustQuantity(BigDecimal adjustment) {
        if (adjustment == null) {
            throw new IllegalArgumentException("Adjustment quantity cannot be null");
        }
        
        BigDecimal newQuantity = this.quantityOnHand.add(adjustment);
        
        if (newQuantity.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalStateException("Resulting stock quantity cannot be negative. Current: " 
                    + this.quantityOnHand + ", Adjustment: " + adjustment);
        }
        
        // Ensure reserved quantity doesn't exceed new on-hand quantity
        if (this.quantityReserved.compareTo(newQuantity) > 0) {
            throw new IllegalStateException("Cannot reduce stock below reserved quantity. Reserved: " 
                    + this.quantityReserved + ", New quantity: " + newQuantity);
        }
        
        this.quantityOnHand = newQuantity;
        this.lastMovementAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Reserve stock for orders/transfers
     */
    public void reserveStock(BigDecimal quantity) {
        validateQuantity(quantity);
        
        BigDecimal newReserved = this.quantityReserved.add(quantity);
        
        if (newReserved.compareTo(this.quantityOnHand) > 0) {
            throw new IllegalStateException("Cannot reserve more than available quantity. Available: " 
                    + getAvailableQuantity() + ", Requested: " + quantity);
        }
        
        this.quantityReserved = newReserved;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Release reserved stock
     */
    public void releaseReserved(BigDecimal quantity) {
        validateQuantity(quantity);
        
        if (quantity.compareTo(this.quantityReserved) > 0) {
            throw new IllegalStateException("Cannot release more than reserved quantity. Reserved: " 
                    + this.quantityReserved + ", Requested: " + quantity);
        }
        
        this.quantityReserved = this.quantityReserved.subtract(quantity);
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Fulfill reserved stock (reduce both on-hand and reserved)
     */
    public void fulfillReserved(BigDecimal quantity) {
        validateQuantity(quantity);
        
        if (quantity.compareTo(this.quantityReserved) > 0) {
            throw new IllegalStateException("Cannot fulfill more than reserved quantity. Reserved: " 
                    + this.quantityReserved + ", Requested: " + quantity);
        }
        
        this.quantityOnHand = this.quantityOnHand.subtract(quantity);
        this.quantityReserved = this.quantityReserved.subtract(quantity);
        this.lastMovementAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Get available quantity (on hand - reserved)
     */
    public BigDecimal getAvailableQuantity() {
        return this.quantityOnHand.subtract(this.quantityReserved);
    }
    
    /**
     * Check if stock is low based on reorder point
     */
    public boolean isLowStock(Integer reorderPoint) {
        if (reorderPoint == null || reorderPoint <= 0) {
            return false;
        }
        return getAvailableQuantity().compareTo(BigDecimal.valueOf(reorderPoint)) <= 0;
    }
    
    /**
     * Record physical inventory count
     */
    public void recordPhysicalCount(BigDecimal countedQuantity) {
        validateQuantity(countedQuantity);
        
        // Ensure counted quantity is not less than reserved
        if (countedQuantity.compareTo(this.quantityReserved) < 0) {
            throw new IllegalStateException("Counted quantity cannot be less than reserved quantity. Reserved: " 
                    + this.quantityReserved);
        }
        
        this.quantityOnHand = countedQuantity;
        this.lastCountedAt = LocalDateTime.now();
        this.lastMovementAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Check if there's available stock
     */
    public boolean hasAvailableStock() {
        return getAvailableQuantity().compareTo(BigDecimal.ZERO) > 0;
    }
    
    // ===================== Validation Methods =====================
    
    private void validateInventoryItemId(UUID itemId) {
        if (itemId == null) {
            throw new IllegalArgumentException("Inventory item ID is required");
        }
    }
    
    private void validateWarehouseId(UUID warehouseId) {
        if (warehouseId == null) {
            throw new IllegalArgumentException("Warehouse ID is required");
        }
    }
    
    private void validateBusinessId(UUID businessId) {
        if (businessId == null) {
            throw new IllegalArgumentException("Business ID is required");
        }
    }
    
    private void validateQuantity(BigDecimal quantity) {
        if (quantity == null) {
            throw new IllegalArgumentException("Quantity cannot be null");
        }
        if (quantity.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Quantity cannot be negative");
        }
    }
    
    // ===================== Getters and Setters =====================
    
    public UUID getId() {
        return id;
    }
    
    public void setId(UUID id) {
        this.id = id;
    }
    
    public UUID getBusinessId() {
        return businessId;
    }
    
    public void setBusinessId(UUID businessId) {
        this.businessId = businessId;
    }
    
    public UUID getInventoryItemId() {
        return inventoryItemId;
    }
    
    public void setInventoryItemId(UUID inventoryItemId) {
        this.inventoryItemId = inventoryItemId;
    }
    
    public UUID getWarehouseId() {
        return warehouseId;
    }
    
    public void setWarehouseId(UUID warehouseId) {
        this.warehouseId = warehouseId;
    }
    
    public BigDecimal getQuantityOnHand() {
        return quantityOnHand;
    }
    
    public void setQuantityOnHand(BigDecimal quantityOnHand) {
        this.quantityOnHand = quantityOnHand;
    }
    
    public BigDecimal getQuantityReserved() {
        return quantityReserved;
    }
    
    public void setQuantityReserved(BigDecimal quantityReserved) {
        this.quantityReserved = quantityReserved;
    }
    
    public LocalDateTime getLastCountedAt() {
        return lastCountedAt;
    }
    
    public void setLastCountedAt(LocalDateTime lastCountedAt) {
        this.lastCountedAt = lastCountedAt;
    }
    
    public LocalDateTime getLastMovementAt() {
        return lastMovementAt;
    }
    
    public void setLastMovementAt(LocalDateTime lastMovementAt) {
        this.lastMovementAt = lastMovementAt;
    }
    
    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
    
    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
    
    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
    
    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        StockLevel that = (StockLevel) o;
        return Objects.equals(id, that.id);
    }
    
    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
    
    @Override
    public String toString() {
        return "StockLevel{" +
                "id=" + id +
                ", inventoryItemId=" + inventoryItemId +
                ", warehouseId=" + warehouseId +
                ", quantityOnHand=" + quantityOnHand +
                ", quantityReserved=" + quantityReserved +
                ", available=" + getAvailableQuantity() +
                '}';
    }
}

