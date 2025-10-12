package com.bizsecure.portal.module.inventory.domain.event;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Domain event emitted when an inventory transfer is completed
 */
public class InventoryTransferCompletedEvent {
    private final UUID transferId;
    private final UUID businessId;
    private final UUID inventoryItemId;
    private final UUID fromWarehouseId;
    private final UUID toWarehouseId;
    private final BigDecimal quantity;
    private final UUID completedBy;
    
    public InventoryTransferCompletedEvent(UUID transferId, UUID businessId, UUID inventoryItemId,
                                          UUID fromWarehouseId, UUID toWarehouseId, 
                                          BigDecimal quantity, UUID completedBy) {
        this.transferId = transferId;
        this.businessId = businessId;
        this.inventoryItemId = inventoryItemId;
        this.fromWarehouseId = fromWarehouseId;
        this.toWarehouseId = toWarehouseId;
        this.quantity = quantity;
        this.completedBy = completedBy;
    }
    
    public UUID getTransferId() {
        return transferId;
    }
    
    public UUID getBusinessId() {
        return businessId;
    }
    
    public UUID getInventoryItemId() {
        return inventoryItemId;
    }
    
    public UUID getFromWarehouseId() {
        return fromWarehouseId;
    }
    
    public UUID getToWarehouseId() {
        return toWarehouseId;
    }
    
    public BigDecimal getQuantity() {
        return quantity;
    }
    
    public UUID getCompletedBy() {
        return completedBy;
    }
    
    @Override
    public String toString() {
        return "InventoryTransferCompletedEvent{" +
                "transferId=" + transferId +
                ", inventoryItemId=" + inventoryItemId +
                ", fromWarehouseId=" + fromWarehouseId +
                ", toWarehouseId=" + toWarehouseId +
                ", quantity=" + quantity +
                '}';
    }
}

