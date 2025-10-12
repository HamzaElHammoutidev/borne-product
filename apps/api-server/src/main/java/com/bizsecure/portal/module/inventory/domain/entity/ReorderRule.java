package com.bizsecure.portal.module.inventory.domain.entity;

import java.util.Objects;
import java.util.UUID;

/**
 * ReorderRule Value Object
 * Represents reorder rules for automatic stock replenishment alerts
 * Immutable value object with business logic
 */
public class ReorderRule {
    private final UUID itemId;
    private final UUID warehouseId;
    private final Integer reorderPoint;
    private final Integer reorderQuantity;
    private final Boolean autoReorder;
    private final UUID supplierId;
    
    /**
     * Private constructor - use static factory methods
     */
    private ReorderRule(UUID itemId, UUID warehouseId, Integer reorderPoint, 
                       Integer reorderQuantity, Boolean autoReorder, UUID supplierId) {
        this.itemId = itemId;
        this.warehouseId = warehouseId;
        this.reorderPoint = reorderPoint;
        this.reorderQuantity = reorderQuantity;
        this.autoReorder = autoReorder;
        this.supplierId = supplierId;
    }
    
    /**
     * Create a new reorder rule
     */
    public static ReorderRule create(UUID itemId, UUID warehouseId, 
                                    Integer reorderPoint, Integer reorderQuantity) {
        validateItemId(itemId);
        validateReorderPoint(reorderPoint);
        validateReorderQuantity(reorderQuantity);
        
        return new ReorderRule(itemId, warehouseId, reorderPoint, reorderQuantity, false, null);
    }
    
    /**
     * Create an automatic reorder rule with supplier
     */
    public static ReorderRule createAutomatic(UUID itemId, UUID warehouseId, 
                                             Integer reorderPoint, Integer reorderQuantity,
                                             UUID supplierId) {
        validateItemId(itemId);
        validateReorderPoint(reorderPoint);
        validateReorderQuantity(reorderQuantity);
        validateSupplierId(supplierId);
        
        return new ReorderRule(itemId, warehouseId, reorderPoint, reorderQuantity, true, supplierId);
    }
    
    /**
     * Create warehouse-specific reorder rule
     */
    public static ReorderRule forWarehouse(UUID itemId, UUID warehouseId, 
                                          Integer reorderPoint, Integer reorderQuantity) {
        validateItemId(itemId);
        validateWarehouseId(warehouseId);
        validateReorderPoint(reorderPoint);
        validateReorderQuantity(reorderQuantity);
        
        return new ReorderRule(itemId, warehouseId, reorderPoint, reorderQuantity, false, null);
    }
    
    // ===================== Business Methods =====================
    
    /**
     * Check if reorder should be triggered based on current stock level
     */
    public boolean shouldTriggerReorder(Integer currentStockLevel) {
        if (reorderPoint == null || reorderPoint <= 0) {
            return false;
        }
        if (currentStockLevel == null) {
            return false;
        }
        return currentStockLevel <= reorderPoint;
    }
    
    /**
     * Calculate reorder quantity needed to reach target level
     */
    public Integer calculateReorderQty() {
        return reorderQuantity != null && reorderQuantity > 0 ? reorderQuantity : 0;
    }
    
    /**
     * Calculate target stock level after reorder
     */
    public Integer calculateTargetLevel(Integer currentLevel) {
        if (currentLevel == null) {
            return reorderQuantity;
        }
        return currentLevel + calculateReorderQty();
    }
    
    /**
     * Check if rule is warehouse-specific
     */
    public boolean isWarehouseSpecific() {
        return warehouseId != null;
    }
    
    /**
     * Check if rule has automatic reorder enabled
     */
    public boolean isAutoReorderEnabled() {
        return autoReorder != null && autoReorder;
    }
    
    /**
     * Check if rule has supplier assigned
     */
    public boolean hasSupplier() {
        return supplierId != null;
    }
    
    /**
     * Check if reorder rule is valid
     */
    public boolean isValid() {
        return itemId != null && reorderPoint != null && 
               reorderPoint > 0 && reorderQuantity != null && reorderQuantity > 0;
    }
    
    /**
     * Get reorder urgency level based on current stock
     * Returns 0-3: 0=no reorder, 1=low, 2=medium, 3=high urgency
     */
    public int getReorderUrgency(Integer currentStock) {
        if (!shouldTriggerReorder(currentStock)) {
            return 0; // No reorder needed
        }
        
        if (currentStock == 0) {
            return 3; // Critical - out of stock
        }
        
        double ratio = (double) currentStock / reorderPoint;
        if (ratio <= 0.25) {
            return 3; // High urgency - 25% or less of reorder point
        } else if (ratio <= 0.50) {
            return 2; // Medium urgency - 50% or less of reorder point
        } else {
            return 1; // Low urgency - above 50% of reorder point
        }
    }
    
    // ===================== Validation Methods =====================
    
    private static void validateItemId(UUID itemId) {
        if (itemId == null) {
            throw new IllegalArgumentException("Item ID is required for reorder rule");
        }
    }
    
    private static void validateWarehouseId(UUID warehouseId) {
        if (warehouseId == null) {
            throw new IllegalArgumentException("Warehouse ID is required for warehouse-specific reorder rule");
        }
    }
    
    private static void validateReorderPoint(Integer reorderPoint) {
        if (reorderPoint == null || reorderPoint <= 0) {
            throw new IllegalArgumentException("Reorder point must be greater than zero");
        }
    }
    
    private static void validateReorderQuantity(Integer reorderQuantity) {
        if (reorderQuantity == null || reorderQuantity <= 0) {
            throw new IllegalArgumentException("Reorder quantity must be greater than zero");
        }
    }
    
    private static void validateSupplierId(UUID supplierId) {
        if (supplierId == null) {
            throw new IllegalArgumentException("Supplier ID is required for automatic reorder");
        }
    }
    
    // ===================== Getters (Immutable) =====================
    
    public UUID getItemId() {
        return itemId;
    }
    
    public UUID getWarehouseId() {
        return warehouseId;
    }
    
    public Integer getReorderPoint() {
        return reorderPoint;
    }
    
    public Integer getReorderQuantity() {
        return reorderQuantity;
    }
    
    public Boolean getAutoReorder() {
        return autoReorder;
    }
    
    public UUID getSupplierId() {
        return supplierId;
    }
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        ReorderRule that = (ReorderRule) o;
        return Objects.equals(itemId, that.itemId) &&
               Objects.equals(warehouseId, that.warehouseId);
    }
    
    @Override
    public int hashCode() {
        return Objects.hash(itemId, warehouseId);
    }
    
    @Override
    public String toString() {
        return "ReorderRule{" +
                "itemId=" + itemId +
                ", warehouseId=" + warehouseId +
                ", reorderPoint=" + reorderPoint +
                ", reorderQuantity=" + reorderQuantity +
                ", autoReorder=" + autoReorder +
                '}';
    }
}

