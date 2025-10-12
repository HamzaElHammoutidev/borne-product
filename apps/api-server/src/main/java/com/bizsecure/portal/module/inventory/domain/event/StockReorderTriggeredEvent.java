package com.bizsecure.portal.module.inventory.domain.event;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Domain event emitted when stock reaches reorder point
 */
public class StockReorderTriggeredEvent {
    private final UUID inventoryItemId;
    private final UUID businessId;
    private final UUID warehouseId;
    private final String itemName;
    private final String sku;
    private final BigDecimal currentLevel;
    private final Integer reorderPoint;
    private final Integer reorderQuantity;
    private final Integer urgency; // 0-3
    
    public StockReorderTriggeredEvent(UUID inventoryItemId, UUID businessId, UUID warehouseId,
                                     String itemName, String sku, BigDecimal currentLevel,
                                     Integer reorderPoint, Integer reorderQuantity, Integer urgency) {
        this.inventoryItemId = inventoryItemId;
        this.businessId = businessId;
        this.warehouseId = warehouseId;
        this.itemName = itemName;
        this.sku = sku;
        this.currentLevel = currentLevel;
        this.reorderPoint = reorderPoint;
        this.reorderQuantity = reorderQuantity;
        this.urgency = urgency;
    }
    
    public UUID getInventoryItemId() {
        return inventoryItemId;
    }
    
    public UUID getBusinessId() {
        return businessId;
    }
    
    public UUID getWarehouseId() {
        return warehouseId;
    }
    
    public String getItemName() {
        return itemName;
    }
    
    public String getSku() {
        return sku;
    }
    
    public BigDecimal getCurrentLevel() {
        return currentLevel;
    }
    
    public Integer getReorderPoint() {
        return reorderPoint;
    }
    
    public Integer getReorderQuantity() {
        return reorderQuantity;
    }
    
    public Integer getUrgency() {
        return urgency;
    }
    
    @Override
    public String toString() {
        return "StockReorderTriggeredEvent{" +
                "inventoryItemId=" + inventoryItemId +
                ", itemName='" + itemName + '\'' +
                ", sku='" + sku + '\'' +
                ", currentLevel=" + currentLevel +
                ", reorderPoint=" + reorderPoint +
                ", urgency=" + urgency +
                '}';
    }
}

