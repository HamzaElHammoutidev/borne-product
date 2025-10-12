package com.bizsecure.portal.module.inventory.domain.event;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Domain event emitted when stock level is adjusted
 */
public class StockLevelAdjustedEvent {
    private final UUID stockLevelId;
    private final UUID businessId;
    private final UUID inventoryItemId;
    private final UUID warehouseId;
    private final BigDecimal adjustment;
    private final BigDecimal previousQuantity;
    private final BigDecimal newQuantity;
    
    public StockLevelAdjustedEvent(UUID stockLevelId, UUID businessId, UUID inventoryItemId,
                                  UUID warehouseId, BigDecimal adjustment, 
                                  BigDecimal previousQuantity, BigDecimal newQuantity) {
        this.stockLevelId = stockLevelId;
        this.businessId = businessId;
        this.inventoryItemId = inventoryItemId;
        this.warehouseId = warehouseId;
        this.adjustment = adjustment;
        this.previousQuantity = previousQuantity;
        this.newQuantity = newQuantity;
    }
    
    public UUID getStockLevelId() {
        return stockLevelId;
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
    
    public BigDecimal getAdjustment() {
        return adjustment;
    }
    
    public BigDecimal getPreviousQuantity() {
        return previousQuantity;
    }
    
    public BigDecimal getNewQuantity() {
        return newQuantity;
    }
    
    @Override
    public String toString() {
        return "StockLevelAdjustedEvent{" +
                "inventoryItemId=" + inventoryItemId +
                ", warehouseId=" + warehouseId +
                ", adjustment=" + adjustment +
                ", previousQuantity=" + previousQuantity +
                ", newQuantity=" + newQuantity +
                '}';
    }
}

