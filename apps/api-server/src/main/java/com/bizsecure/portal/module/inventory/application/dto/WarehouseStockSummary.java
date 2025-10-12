package com.bizsecure.portal.module.inventory.application.dto;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * DTO for warehouse stock summary
 */
public class WarehouseStockSummary {
    
    private UUID warehouseId;
    private String warehouseName;
    private String warehouseCode;
    private long totalItemsStocked;
    private BigDecimal totalQuantityOnHand;
    private BigDecimal totalQuantityReserved;
    private BigDecimal totalQuantityAvailable;
    private long lowStockItemsCount;
    
    // Constructors
    public WarehouseStockSummary() {}
    
    // Getters and Setters
    public UUID getWarehouseId() { return warehouseId; }
    public void setWarehouseId(UUID warehouseId) { this.warehouseId = warehouseId; }
    
    public String getWarehouseName() { return warehouseName; }
    public void setWarehouseName(String warehouseName) { this.warehouseName = warehouseName; }
    
    public String getWarehouseCode() { return warehouseCode; }
    public void setWarehouseCode(String warehouseCode) { this.warehouseCode = warehouseCode; }
    
    public long getTotalItemsStocked() { return totalItemsStocked; }
    public void setTotalItemsStocked(long totalItemsStocked) { this.totalItemsStocked = totalItemsStocked; }
    
    public BigDecimal getTotalQuantityOnHand() { return totalQuantityOnHand; }
    public void setTotalQuantityOnHand(BigDecimal totalQuantityOnHand) { this.totalQuantityOnHand = totalQuantityOnHand; }
    
    public BigDecimal getTotalQuantityReserved() { return totalQuantityReserved; }
    public void setTotalQuantityReserved(BigDecimal totalQuantityReserved) { this.totalQuantityReserved = totalQuantityReserved; }
    
    public BigDecimal getTotalQuantityAvailable() { return totalQuantityAvailable; }
    public void setTotalQuantityAvailable(BigDecimal totalQuantityAvailable) { this.totalQuantityAvailable = totalQuantityAvailable; }
    
    public long getLowStockItemsCount() { return lowStockItemsCount; }
    public void setLowStockItemsCount(long lowStockItemsCount) { this.lowStockItemsCount = lowStockItemsCount; }
}

