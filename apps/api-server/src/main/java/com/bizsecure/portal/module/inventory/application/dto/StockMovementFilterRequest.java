package com.bizsecure.portal.module.inventory.application.dto;

import com.bizsecure.portal.module.inventory.domain.entity.StockMovement.MovementType;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * DTO for filtering stock movements
 */
public class StockMovementFilterRequest {
    
    private UUID inventoryItemId;
    private UUID warehouseId;
    private MovementType movementType;
    private LocalDateTime dateFrom;
    private LocalDateTime dateTo;
    private Integer page;
    private Integer size;
    
    // Constructors
    public StockMovementFilterRequest() {}
    
    // Getters and Setters
    public UUID getInventoryItemId() { return inventoryItemId; }
    public void setInventoryItemId(UUID inventoryItemId) { this.inventoryItemId = inventoryItemId; }
    
    public UUID getWarehouseId() { return warehouseId; }
    public void setWarehouseId(UUID warehouseId) { this.warehouseId = warehouseId; }
    
    public MovementType getMovementType() { return movementType; }
    public void setMovementType(MovementType movementType) { this.movementType = movementType; }
    
    public LocalDateTime getDateFrom() { return dateFrom; }
    public void setDateFrom(LocalDateTime dateFrom) { this.dateFrom = dateFrom; }
    
    public LocalDateTime getDateTo() { return dateTo; }
    public void setDateTo(LocalDateTime dateTo) { this.dateTo = dateTo; }
    
    public Integer getPage() { return page; }
    public void setPage(Integer page) { this.page = page; }
    
    public Integer getSize() { return size; }
    public void setSize(Integer size) { this.size = size; }
}

