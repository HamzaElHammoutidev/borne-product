package com.bizsecure.portal.module.inventory.application.dto;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * DTO for low stock report response
 */
public class LowStockReportResponse {
    
    private long totalLowStockItems;
    private List<LowStockItem> items;
    
    // Constructors
    public LowStockReportResponse() {
        this.items = new ArrayList<>();
    }
    
    public LowStockReportResponse(long totalLowStockItems, List<LowStockItem> items) {
        this.totalLowStockItems = totalLowStockItems;
        this.items = items;
    }
    
    // Getters and Setters
    public long getTotalLowStockItems() { return totalLowStockItems; }
    public void setTotalLowStockItems(long totalLowStockItems) { this.totalLowStockItems = totalLowStockItems; }
    
    public List<LowStockItem> getItems() { return items; }
    public void setItems(List<LowStockItem> items) { this.items = items; }
    
    /**
     * Inner class for individual low stock item
     */
    public static class LowStockItem {
        private UUID itemId;
        private String itemName;
        private String sku;
        private String category;
        private UUID warehouseId;
        private String warehouseName;
        private BigDecimal currentQuantity;
        private Integer reorderPoint;
        private Integer reorderQuantity;
        private Integer urgency; // 1-3: low, medium, high
        
        // Constructors
        public LowStockItem() {}
        
        // Getters and Setters
        public UUID getItemId() { return itemId; }
        public void setItemId(UUID itemId) { this.itemId = itemId; }
        
        public String getItemName() { return itemName; }
        public void setItemName(String itemName) { this.itemName = itemName; }
        
        public String getSku() { return sku; }
        public void setSku(String sku) { this.sku = sku; }
        
        public String getCategory() { return category; }
        public void setCategory(String category) { this.category = category; }
        
        public UUID getWarehouseId() { return warehouseId; }
        public void setWarehouseId(UUID warehouseId) { this.warehouseId = warehouseId; }
        
        public String getWarehouseName() { return warehouseName; }
        public void setWarehouseName(String warehouseName) { this.warehouseName = warehouseName; }
        
        public BigDecimal getCurrentQuantity() { return currentQuantity; }
        public void setCurrentQuantity(BigDecimal currentQuantity) { this.currentQuantity = currentQuantity; }
        
        public Integer getReorderPoint() { return reorderPoint; }
        public void setReorderPoint(Integer reorderPoint) { this.reorderPoint = reorderPoint; }
        
        public Integer getReorderQuantity() { return reorderQuantity; }
        public void setReorderQuantity(Integer reorderQuantity) { this.reorderQuantity = reorderQuantity; }
        
        public Integer getUrgency() { return urgency; }
        public void setUrgency(Integer urgency) { this.urgency = urgency; }
    }
}

