package com.bizsecure.portal.module.inventory.domain.event;

import java.util.UUID;

/**
 * Domain event emitted when a new inventory item is created
 */
public class InventoryItemCreatedEvent {
    private final UUID itemId;
    private final UUID businessId;
    private final String name;
    private final String sku;
    private final String category;
    private final UUID createdBy;
    
    public InventoryItemCreatedEvent(UUID itemId, UUID businessId, String name, 
                                    String sku, String category, UUID createdBy) {
        this.itemId = itemId;
        this.businessId = businessId;
        this.name = name;
        this.sku = sku;
        this.category = category;
        this.createdBy = createdBy;
    }
    
    public UUID getItemId() {
        return itemId;
    }
    
    public UUID getBusinessId() {
        return businessId;
    }
    
    public String getName() {
        return name;
    }
    
    public String getSku() {
        return sku;
    }
    
    public String getCategory() {
        return category;
    }
    
    public UUID getCreatedBy() {
        return createdBy;
    }
    
    @Override
    public String toString() {
        return "InventoryItemCreatedEvent{" +
                "itemId=" + itemId +
                ", businessId=" + businessId +
                ", name='" + name + '\'' +
                ", sku='" + sku + '\'' +
                '}';
    }
}

