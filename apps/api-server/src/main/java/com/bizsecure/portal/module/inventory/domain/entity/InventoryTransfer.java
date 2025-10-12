package com.bizsecure.portal.module.inventory.domain.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;

/**
 * InventoryTransfer Domain Entity
 * Represents a transfer of inventory between warehouses
 * Implements enterprise-level validation and business rules
 */
public class InventoryTransfer {
    private UUID id;
    private UUID businessId;
    private UUID inventoryItemId;
    private UUID fromWarehouseId;
    private UUID toWarehouseId;
    private BigDecimal quantity;
    private TransferStatus status;
    private String reference;
    private String notes;
    
    private UUID initiatedBy;
    private LocalDateTime initiatedAt;
    private UUID completedBy;
    private LocalDateTime completedAt;
    private UUID cancelledBy;
    private LocalDateTime cancelledAt;
    private String cancellationReason;
    
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    public enum TransferStatus {
        PENDING,       // Transfer initiated but not started
        IN_TRANSIT,    // Transfer in progress
        COMPLETED,     // Transfer completed successfully
        CANCELLED      // Transfer cancelled
    }
    
    // Constructor for JPA and adapters
    public InventoryTransfer() {}
    
    /**
     * Constructor for initiating a new transfer
     */
    public InventoryTransfer(UUID inventoryItemId, UUID fromWarehouseId, UUID toWarehouseId,
                            BigDecimal quantity, UUID businessId, UUID initiatedBy) {
        validateInventoryItemId(inventoryItemId);
        validateFromWarehouse(fromWarehouseId);
        validateToWarehouse(toWarehouseId);
        validateDifferentWarehouses(fromWarehouseId, toWarehouseId);
        validateQuantity(quantity);
        validateBusinessId(businessId);
        validateInitiatedBy(initiatedBy);
        
        this.id = UUID.randomUUID();
        this.inventoryItemId = inventoryItemId;
        this.fromWarehouseId = fromWarehouseId;
        this.toWarehouseId = toWarehouseId;
        this.quantity = quantity;
        this.businessId = businessId;
        this.initiatedBy = initiatedBy;
        this.initiatedAt = LocalDateTime.now();
        this.status = TransferStatus.PENDING;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    // ===================== Business Methods =====================
    
    /**
     * Initiate the transfer (move to IN_TRANSIT status)
     */
    public void initiate() {
        if (status != TransferStatus.PENDING) {
            throw new IllegalStateException("Only PENDING transfers can be initiated. Current status: " + status);
        }
        this.status = TransferStatus.IN_TRANSIT;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Complete the transfer
     */
    public void complete(UUID completedBy) {
        if (status == TransferStatus.COMPLETED) {
            throw new IllegalStateException("Transfer is already completed");
        }
        if (status == TransferStatus.CANCELLED) {
            throw new IllegalStateException("Cannot complete a cancelled transfer");
        }
        
        validateCompletedBy(completedBy);
        this.status = TransferStatus.COMPLETED;
        this.completedBy = completedBy;
        this.completedAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Cancel the transfer
     */
    public void cancel(UUID cancelledBy, String reason) {
        if (status == TransferStatus.COMPLETED) {
            throw new IllegalStateException("Cannot cancel a completed transfer");
        }
        if (status == TransferStatus.CANCELLED) {
            throw new IllegalStateException("Transfer is already cancelled");
        }
        
        validateCancelledBy(cancelledBy);
        this.status = TransferStatus.CANCELLED;
        this.cancelledBy = cancelledBy;
        this.cancelledAt = LocalDateTime.now();
        this.cancellationReason = reason;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Add reference number to transfer
     */
    public void addReference(String reference) {
        if (reference != null && reference.length() > 255) {
            throw new IllegalArgumentException("Reference cannot exceed 255 characters");
        }
        this.reference = reference;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Add notes to transfer
     */
    public void addNotes(String notes) {
        this.notes = notes;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Check if transfer can be completed
     */
    public boolean canBeCompleted() {
        return status == TransferStatus.PENDING || status == TransferStatus.IN_TRANSIT;
    }
    
    /**
     * Check if transfer can be cancelled
     */
    public boolean canBeCancelled() {
        return status == TransferStatus.PENDING || status == TransferStatus.IN_TRANSIT;
    }
    
    /**
     * Check if transfer is in progress
     */
    public boolean isInProgress() {
        return status == TransferStatus.IN_TRANSIT;
    }
    
    /**
     * Check if transfer is completed
     */
    public boolean isCompleted() {
        return status == TransferStatus.COMPLETED;
    }
    
    /**
     * Check if transfer is cancelled
     */
    public boolean isCancelled() {
        return status == TransferStatus.CANCELLED;
    }
    
    /**
     * Check if transfer is pending
     */
    public boolean isPending() {
        return status == TransferStatus.PENDING;
    }
    
    /**
     * Get transfer duration (initiated to completed)
     */
    public Long getTransferDurationMinutes() {
        if (initiatedAt == null || completedAt == null) {
            return null;
        }
        return java.time.Duration.between(initiatedAt, completedAt).toMinutes();
    }
    
    /**
     * Get age of transfer in hours since initiation
     */
    public Long getTransferAgeHours() {
        if (initiatedAt == null) {
            return null;
        }
        return java.time.Duration.between(initiatedAt, LocalDateTime.now()).toHours();
    }
    
    // ===================== Validation Methods =====================
    
    private void validateInventoryItemId(UUID itemId) {
        if (itemId == null) {
            throw new IllegalArgumentException("Inventory item ID is required");
        }
    }
    
    private void validateFromWarehouse(UUID warehouseId) {
        if (warehouseId == null) {
            throw new IllegalArgumentException("Source warehouse ID is required");
        }
    }
    
    private void validateToWarehouse(UUID warehouseId) {
        if (warehouseId == null) {
            throw new IllegalArgumentException("Destination warehouse ID is required");
        }
    }
    
    private void validateDifferentWarehouses(UUID from, UUID to) {
        if (from.equals(to)) {
            throw new IllegalArgumentException("Source and destination warehouses must be different");
        }
    }
    
    private void validateQuantity(BigDecimal quantity) {
        if (quantity == null) {
            throw new IllegalArgumentException("Quantity is required");
        }
        if (quantity.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Quantity must be greater than zero");
        }
    }
    
    private void validateBusinessId(UUID businessId) {
        if (businessId == null) {
            throw new IllegalArgumentException("Business ID is required");
        }
    }
    
    private void validateInitiatedBy(UUID userId) {
        if (userId == null) {
            throw new IllegalArgumentException("Initiated by user ID is required");
        }
    }
    
    private void validateCompletedBy(UUID userId) {
        if (userId == null) {
            throw new IllegalArgumentException("Completed by user ID is required");
        }
    }
    
    private void validateCancelledBy(UUID userId) {
        if (userId == null) {
            throw new IllegalArgumentException("Cancelled by user ID is required");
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
    
    public UUID getFromWarehouseId() {
        return fromWarehouseId;
    }
    
    public void setFromWarehouseId(UUID fromWarehouseId) {
        this.fromWarehouseId = fromWarehouseId;
    }
    
    public UUID getToWarehouseId() {
        return toWarehouseId;
    }
    
    public void setToWarehouseId(UUID toWarehouseId) {
        this.toWarehouseId = toWarehouseId;
    }
    
    public BigDecimal getQuantity() {
        return quantity;
    }
    
    public void setQuantity(BigDecimal quantity) {
        this.quantity = quantity;
    }
    
    public TransferStatus getStatus() {
        return status;
    }
    
    public void setStatus(TransferStatus status) {
        this.status = status;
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
    
    public UUID getInitiatedBy() {
        return initiatedBy;
    }
    
    public void setInitiatedBy(UUID initiatedBy) {
        this.initiatedBy = initiatedBy;
    }
    
    public LocalDateTime getInitiatedAt() {
        return initiatedAt;
    }
    
    public void setInitiatedAt(LocalDateTime initiatedAt) {
        this.initiatedAt = initiatedAt;
    }
    
    public UUID getCompletedBy() {
        return completedBy;
    }
    
    public void setCompletedBy(UUID completedBy) {
        this.completedBy = completedBy;
    }
    
    public LocalDateTime getCompletedAt() {
        return completedAt;
    }
    
    public void setCompletedAt(LocalDateTime completedAt) {
        this.completedAt = completedAt;
    }
    
    public UUID getCancelledBy() {
        return cancelledBy;
    }
    
    public void setCancelledBy(UUID cancelledBy) {
        this.cancelledBy = cancelledBy;
    }
    
    public LocalDateTime getCancelledAt() {
        return cancelledAt;
    }
    
    public void setCancelledAt(LocalDateTime cancelledAt) {
        this.cancelledAt = cancelledAt;
    }
    
    public String getCancellationReason() {
        return cancellationReason;
    }
    
    public void setCancellationReason(String cancellationReason) {
        this.cancellationReason = cancellationReason;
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
        InventoryTransfer that = (InventoryTransfer) o;
        return Objects.equals(id, that.id);
    }
    
    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
    
    @Override
    public String toString() {
        return "InventoryTransfer{" +
                "id=" + id +
                ", inventoryItemId=" + inventoryItemId +
                ", fromWarehouseId=" + fromWarehouseId +
                ", toWarehouseId=" + toWarehouseId +
                ", quantity=" + quantity +
                ", status=" + status +
                ", initiatedAt=" + initiatedAt +
                '}';
    }
}

