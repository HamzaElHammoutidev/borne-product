package com.bizsecure.portal.module.inventory.application.dto;

import java.math.BigDecimal;

/**
 * DTO for inventory item statistics
 */
public class InventoryItemStats {
    
    private long totalItems;
    private long activeItems;
    private long inactiveItems;
    private long lowStockCount;
    private BigDecimal totalStockValue;
    private long itemsWithReorderRules;
    
    // Constructors
    public InventoryItemStats() {}
    
    public InventoryItemStats(long totalItems, long activeItems, long inactiveItems, 
                             long lowStockCount, BigDecimal totalStockValue, long itemsWithReorderRules) {
        this.totalItems = totalItems;
        this.activeItems = activeItems;
        this.inactiveItems = inactiveItems;
        this.lowStockCount = lowStockCount;
        this.totalStockValue = totalStockValue;
        this.itemsWithReorderRules = itemsWithReorderRules;
    }
    
    // Getters and Setters
    public long getTotalItems() {
        return totalItems;
    }
    
    public void setTotalItems(long totalItems) {
        this.totalItems = totalItems;
    }
    
    public long getActiveItems() {
        return activeItems;
    }
    
    public void setActiveItems(long activeItems) {
        this.activeItems = activeItems;
    }
    
    public long getInactiveItems() {
        return inactiveItems;
    }
    
    public void setInactiveItems(long inactiveItems) {
        this.inactiveItems = inactiveItems;
    }
    
    public long getLowStockCount() {
        return lowStockCount;
    }
    
    public void setLowStockCount(long lowStockCount) {
        this.lowStockCount = lowStockCount;
    }
    
    public BigDecimal getTotalStockValue() {
        return totalStockValue;
    }
    
    public void setTotalStockValue(BigDecimal totalStockValue) {
        this.totalStockValue = totalStockValue;
    }
    
    public long getItemsWithReorderRules() {
        return itemsWithReorderRules;
    }
    
    public void setItemsWithReorderRules(long itemsWithReorderRules) {
        this.itemsWithReorderRules = itemsWithReorderRules;
    }
}

