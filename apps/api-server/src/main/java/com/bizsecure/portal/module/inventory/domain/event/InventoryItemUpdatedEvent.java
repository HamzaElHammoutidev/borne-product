package com.bizsecure.portal.module.inventory.domain.event;

import java.util.Map;
import java.util.UUID;

/**
 * Domain event emitted when an inventory item is updated
 */
public class InventoryItemUpdatedEvent {
    private final UUID itemId;
    private final UUID businessId;
    private final Map<String, Object> changedFields;
    private final UUID updatedBy;
    
    public InventoryItemUpdatedEvent(UUID itemId, UUID businessId, 
                                    Map<String, Object> changedFields, UUID updatedBy) {
        this.itemId = itemId;
        this.businessId = businessId;
        this.changedFields = changedFields;
        this.updatedBy = updatedBy;
    }
    
    public UUID getItemId() {
        return itemId;
    }
    
    public UUID getBusinessId() {
        return businessId;
    }
    
    public Map<String, Object> getChangedFields() {
        return changedFields;
    }
    
    public UUID getUpdatedBy() {
        return updatedBy;
    }
    
    @Override
    public String toString() {
        return "InventoryItemUpdatedEvent{" +
                "itemId=" + itemId +
                ", businessId=" + businessId +
                ", changedFields=" + changedFields +
                '}';
    }
}

