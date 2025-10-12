package com.bizsecure.portal.module.inventory.domain.event;

import java.util.Map;
import java.util.UUID;

/**
 * Domain event emitted when a warehouse location is updated
 */
public class WarehouseUpdatedEvent {
    private final UUID warehouseId;
    private final UUID businessId;
    private final Map<String, Object> changedFields;
    
    public WarehouseUpdatedEvent(UUID warehouseId, UUID businessId, 
                                Map<String, Object> changedFields) {
        this.warehouseId = warehouseId;
        this.businessId = businessId;
        this.changedFields = changedFields;
    }
    
    public UUID getWarehouseId() {
        return warehouseId;
    }
    
    public UUID getBusinessId() {
        return businessId;
    }
    
    public Map<String, Object> getChangedFields() {
        return changedFields;
    }
    
    @Override
    public String toString() {
        return "WarehouseUpdatedEvent{" +
                "warehouseId=" + warehouseId +
                ", businessId=" + businessId +
                ", changedFields=" + changedFields +
                '}';
    }
}

