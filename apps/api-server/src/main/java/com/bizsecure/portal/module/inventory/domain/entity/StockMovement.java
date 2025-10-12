package com.bizsecure.portal.module.inventory.domain.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;

/**
 * StockMovement Domain Entity
 * Represents a stock movement transaction (in/out/adjustment/transfer)
 * Implements enterprise-level validation and business rules
 */
public class StockMovement {
    private UUID id;
    private UUID businessId;
    private UUID inventoryItemId;
    private UUID warehouseId;
    private MovementType movementType;
    private BigDecimal quantity;
    private BigDecimal previousQuantity;
    private BigDecimal newQuantity;
    private BigDecimal unitCost;
    private String reference;
    private String notes;
    private UUID movedBy;
    private LocalDateTime movementDate;
    
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    public enum MovementType {
        PURCHASE,           // Incoming from supplier
        SALE,              // Outgoing to customer
        RETURN_CUSTOMER,   // Incoming return from customer
        RETURN_SUPPLIER,   // Outgoing return to supplier
        ADJUSTMENT_IN,     // Manual adjustment increase
        ADJUSTMENT_OUT,    // Manual adjustment decrease
        ADJUSTMENT,        // General adjustment
        TRANSFER_IN,       // Incoming from another warehouse
        TRANSFER_OUT,      // Outgoing to another warehouse
        RECOUNT,           // Physical inventory count adjustment
        LOSS,              // Stock loss/damage
        REORDER_TRIGGER    // Reorder point triggered
    }
    
    // Constructor for JPA and adapters
    public StockMovement() {}
    
    /**
     * Constructor for recording a new stock movement
     */
    public StockMovement(UUID inventoryItemId, UUID warehouseId, UUID businessId,
                        MovementType movementType, BigDecimal quantity, UUID movedBy) {
        validateInventoryItemId(inventoryItemId);
        validateWarehouseId(warehouseId);
        validateBusinessId(businessId);
        validateMovementType(movementType);
        validateQuantity(quantity);
        validateMovedBy(movedBy);
        
        this.id = UUID.randomUUID();
        this.inventoryItemId = inventoryItemId;
        this.warehouseId = warehouseId;
        this.businessId = businessId;
        this.movementType = movementType;
        this.quantity = quantity;
        this.movedBy = movedBy;
        this.movementDate = LocalDateTime.now();
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    // ===================== Business Methods =====================
    
    /**
     * Record movement with previous and new quantities for audit trail
     */
    public void recordQuantities(BigDecimal previousQty, BigDecimal newQty) {
        this.previousQuantity = previousQty;
        this.newQuantity = newQty;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Set unit cost for the movement
     */
    public void setUnitCost(BigDecimal unitCost) {
        if (unitCost != null && unitCost.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Unit cost cannot be negative");
        }
        this.unitCost = unitCost;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Add reference (invoice number, PO number, transfer ID, etc.)
     */
    public void addReference(String reference) {
        if (reference != null && reference.length() > 255) {
            throw new IllegalArgumentException("Reference cannot exceed 255 characters");
        }
        this.reference = reference;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Add notes to the movement
     */
    public void addNotes(String notes) {
        if (notes != null && notes.length() > 500) {
            throw new IllegalArgumentException("Notes cannot exceed 500 characters");
        }
        this.notes = notes;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Calculate total value of movement
     */
    public BigDecimal calculateValue() {
        if (unitCost == null) {
            return BigDecimal.ZERO;
        }
        return quantity.abs().multiply(unitCost);
    }
    
    /**
     * Check if movement is inbound (increases stock)
     */
    public boolean isInbound() {
        return movementType == MovementType.PURCHASE ||
               movementType == MovementType.RETURN_CUSTOMER ||
               movementType == MovementType.ADJUSTMENT_IN ||
               movementType == MovementType.TRANSFER_IN ||
               (movementType == MovementType.ADJUSTMENT && quantity.compareTo(BigDecimal.ZERO) > 0) ||
               (movementType == MovementType.RECOUNT && quantity.compareTo(BigDecimal.ZERO) > 0);
    }
    
    /**
     * Check if movement is outbound (decreases stock)
     */
    public boolean isOutbound() {
        return movementType == MovementType.SALE ||
               movementType == MovementType.RETURN_SUPPLIER ||
               movementType == MovementType.ADJUSTMENT_OUT ||
               movementType == MovementType.TRANSFER_OUT ||
               movementType == MovementType.LOSS ||
               (movementType == MovementType.ADJUSTMENT && quantity.compareTo(BigDecimal.ZERO) < 0) ||
               (movementType == MovementType.RECOUNT && quantity.compareTo(BigDecimal.ZERO) < 0);
    }
    
    /**
     * Check if movement is a transfer
     */
    public boolean isTransfer() {
        return movementType == MovementType.TRANSFER_IN || 
               movementType == MovementType.TRANSFER_OUT;
    }
    
    /**
     * Get signed quantity (positive for inbound, negative for outbound)
     */
    public BigDecimal getSignedQuantity() {
        if (isOutbound() && quantity.compareTo(BigDecimal.ZERO) > 0) {
            return quantity.negate();
        }
        return quantity;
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
    
    private void validateMovementType(MovementType type) {
        if (type == null) {
            throw new IllegalArgumentException("Movement type is required");
        }
    }
    
    private void validateQuantity(BigDecimal quantity) {
        if (quantity == null) {
            throw new IllegalArgumentException("Quantity is required");
        }
        if (quantity.compareTo(BigDecimal.ZERO) == 0) {
            throw new IllegalArgumentException("Quantity cannot be zero");
        }
    }
    
    private void validateMovedBy(UUID movedBy) {
        if (movedBy == null) {
            throw new IllegalArgumentException("User ID (moved by) is required");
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
    
    public MovementType getMovementType() {
        return movementType;
    }
    
    public void setMovementType(MovementType movementType) {
        this.movementType = movementType;
    }
    
    public BigDecimal getQuantity() {
        return quantity;
    }
    
    public void setQuantity(BigDecimal quantity) {
        this.quantity = quantity;
    }
    
    public BigDecimal getPreviousQuantity() {
        return previousQuantity;
    }
    
    public void setPreviousQuantity(BigDecimal previousQuantity) {
        this.previousQuantity = previousQuantity;
    }
    
    public BigDecimal getNewQuantity() {
        return newQuantity;
    }
    
    public void setNewQuantity(BigDecimal newQuantity) {
        this.newQuantity = newQuantity;
    }
    
    public BigDecimal getUnitCost() {
        return unitCost;
    }
    
    public String getReference() {
        return reference;
    }
    
    public void setReference(String reference) {
        this.reference = reference;
    }
    
    public String getNotes() {
        return notes;
    }
    
    public void setNotes(String notes) {
        this.notes = notes;
    }
    
    public UUID getMovedBy() {
        return movedBy;
    }
    
    public void setMovedBy(UUID movedBy) {
        this.movedBy = movedBy;
    }
    
    public LocalDateTime getMovementDate() {
        return movementDate;
    }
    
    public void setMovementDate(LocalDateTime movementDate) {
        this.movementDate = movementDate;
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
        StockMovement that = (StockMovement) o;
        return Objects.equals(id, that.id);
    }
    
    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
    
    @Override
    public String toString() {
        return "StockMovement{" +
                "id=" + id +
                ", inventoryItemId=" + inventoryItemId +
                ", warehouseId=" + warehouseId +
                ", movementType=" + movementType +
                ", quantity=" + quantity +
                ", movementDate=" + movementDate +
                '}';
    }
}

