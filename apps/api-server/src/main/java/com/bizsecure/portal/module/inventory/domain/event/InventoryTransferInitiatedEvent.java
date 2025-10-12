package com.bizsecure.portal.module.inventory.domain.event;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Domain event emitted when an inventory transfer is initiated
 */
public class InventoryTransferInitiatedEvent {
    private final UUID transferId;
    private final UUID businessId;
    private final UUID inventoryItemId;
    private final UUID fromWarehouseId;
    private final UUID toWarehouseId;
    private final BigDecimal quantity;
    private final UUID initiatedBy;
    
    public InventoryTransferInitiatedEvent(UUID transferId, UUID businessId, UUID inventoryItemId,
                                          UUID fromWarehouseId, UUID toWarehouseId, 
                                          BigDecimal quantity, UUID initiatedBy) {
        this.transferId = transferId;
        this.businessId = businessId;
        this.inventoryItemId = inventoryItemId;
        this.fromWarehouseId = fromWarehouseId;
        this.toWarehouseId = toWarehouseId;
        this.quantity = quantity;
        this.initiatedBy = initiatedBy;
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
    
    public UUID getInitiatedBy() {
        return initiatedBy;
    }
    
    @Override
    public String toString() {
        return "InventoryTransferInitiatedEvent{" +
                "transferId=" + transferId +
                ", inventoryItemId=" + inventoryItemId +
                ", fromWarehouseId=" + fromWarehouseId +
                ", toWarehouseId=" + toWarehouseId +
                ", quantity=" + quantity +
                '}';
    }
}

