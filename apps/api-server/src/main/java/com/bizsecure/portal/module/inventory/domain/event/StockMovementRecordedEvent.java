package com.bizsecure.portal.module.inventory.domain.event;

import com.bizsecure.portal.module.inventory.domain.entity.StockMovement.MovementType;
import java.math.BigDecimal;
import java.util.UUID;

/**
 * Domain event emitted when a stock movement is recorded
 */
public class StockMovementRecordedEvent {
    private final UUID movementId;
    private final UUID businessId;
    private final UUID inventoryItemId;
    private final UUID warehouseId;
    private final MovementType movementType;
    private final BigDecimal quantity;
    private final BigDecimal previousQuantity;
    private final BigDecimal newQuantity;
    private final UUID movedBy;
    
    public StockMovementRecordedEvent(UUID movementId, UUID businessId, UUID inventoryItemId,
                                     UUID warehouseId, MovementType movementType, BigDecimal quantity,
                                     BigDecimal previousQuantity, BigDecimal newQuantity, UUID movedBy) {
        this.movementId = movementId;
        this.businessId = businessId;
        this.inventoryItemId = inventoryItemId;
        this.warehouseId = warehouseId;
        this.movementType = movementType;
        this.quantity = quantity;
        this.previousQuantity = previousQuantity;
        this.newQuantity = newQuantity;
        this.movedBy = movedBy;
    }
    
    public UUID getMovementId() {
        return movementId;
    }
    
    public UUID getBusinessId() {
        return businessId;
    }
    
    public UUID getInventoryItemId() {
        return inventoryItemId;
    }
    
    public UUID getWarehouseId() {
        return warehouseId;
    }
    
    public MovementType getMovementType() {
        return movementType;
    }
    
    public BigDecimal getQuantity() {
        return quantity;
    }
    
    public BigDecimal getPreviousQuantity() {
        return previousQuantity;
    }
    
    public BigDecimal getNewQuantity() {
        return newQuantity;
    }
    
    public UUID getMovedBy() {
        return movedBy;
    }
    
    @Override
    public String toString() {
        return "StockMovementRecordedEvent{" +
                "movementId=" + movementId +
                ", inventoryItemId=" + inventoryItemId +
                ", warehouseId=" + warehouseId +
                ", movementType=" + movementType +
                ", quantity=" + quantity +
                '}';
    }
}

