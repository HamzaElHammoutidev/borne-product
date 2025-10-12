package com.bizsecure.portal.module.inventory.domain.event;

import java.util.UUID;

/**
 * Domain event emitted when a new warehouse location is created
 */
public class WarehouseCreatedEvent {
    private final UUID warehouseId;
    private final UUID businessId;
    private final String name;
    private final String code;
    private final Boolean isPrimary;
    
    public WarehouseCreatedEvent(UUID warehouseId, UUID businessId, String name, 
                                String code, Boolean isPrimary) {
        this.warehouseId = warehouseId;
        this.businessId = businessId;
        this.name = name;
        this.code = code;
        this.isPrimary = isPrimary;
    }
    
    public UUID getWarehouseId() {
        return warehouseId;
    }
    
    public UUID getBusinessId() {
        return businessId;
    }
    
    public String getName() {
        return name;
    }
    
    public String getCode() {
        return code;
    }
    
    public Boolean getIsPrimary() {
        return isPrimary;
    }
    
    @Override
    public String toString() {
        return "WarehouseCreatedEvent{" +
                "warehouseId=" + warehouseId +
                ", businessId=" + businessId +
                ", name='" + name + '\'' +
                ", code='" + code + '\'' +
                ", isPrimary=" + isPrimary +
                '}';
    }
}

