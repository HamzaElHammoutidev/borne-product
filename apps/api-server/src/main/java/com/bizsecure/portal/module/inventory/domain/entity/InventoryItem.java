package com.bizsecure.portal.module.inventory.domain.entity;

import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * InventoryItem Domain Entity
 * Represents an inventory item tracked across warehouses
 * Implements enterprise-level validation and business rules
 */
public class InventoryItem {
    private UUID id;
    private UUID businessId;
    private UUID productId;  // Link to products table for 2-way sync
    private String name;
    private String sku;
    private String description;
    private String category;
    private UnitOfMeasure unitOfMeasure;
    private Integer reorderPoint;
    private Integer reorderQuantity;
    private Boolean isActive;
    
    private UUID createdBy;
    private UUID updatedBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    // Validation patterns
    private static final Pattern SKU_PATTERN = Pattern.compile("^[A-Z0-9-]{3,100}$");
    private static final int MAX_NAME_LENGTH = 255;
    private static final int MAX_DESCRIPTION_LENGTH = 5000;
    private static final int MIN_NAME_LENGTH = 2;
    
    public enum UnitOfMeasure {
        UNIT, PIECE, BOX, CARTON, PALLET,
        KG, GRAM, TON,
        LITER, ML, GALLON,
        METER, CM, FOOT,
        HOUR, DAY
    }
    
    // Constructor for JPA and adapters
    public InventoryItem() {}
    
    /**
     * Constructor for creating a new inventory item
     */
    public InventoryItem(String name, UUID businessId, UnitOfMeasure unitOfMeasure, UUID createdBy) {
        validateItemName(name);
        validateBusinessId(businessId);
        validateUnitOfMeasure(unitOfMeasure);
        validateCreatedBy(createdBy);
        
        this.id = UUID.randomUUID();
        this.name = name.trim();
        this.businessId = businessId;
        this.unitOfMeasure = unitOfMeasure;
        this.createdBy = createdBy;
        this.isActive = true;
        this.reorderPoint = 0;
        this.reorderQuantity = 0;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    // ===================== Business Methods =====================
    
    /**
     * Update inventory item information
     */
    public void updateItemInfo(String name, String description, String category, 
                               String sku, UUID updatedBy) {
        if (name != null && !name.trim().isEmpty()) {
            validateItemName(name);
            this.name = name.trim();
        }
        
        if (description != null) {
            validateDescription(description);
            this.description = description.trim();
        }
        
        if (category != null) {
            this.category = category.trim();
        }
        
        if (sku != null && !sku.trim().isEmpty()) {
            validateSku(sku);
            this.sku = sku.trim().toUpperCase();
        }
        
        this.updatedBy = updatedBy;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Set reorder rules for automatic reorder alerts
     */
    public void setReorderRules(Integer reorderPoint, Integer reorderQuantity, UUID updatedBy) {
        if (reorderPoint != null) {
            validateReorderPoint(reorderPoint);
            this.reorderPoint = reorderPoint;
        }
        
        if (reorderQuantity != null) {
            validateReorderQuantity(reorderQuantity);
            this.reorderQuantity = reorderQuantity;
        }
        
        this.updatedBy = updatedBy;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Change unit of measure
     */
    public void changeUnitOfMeasure(UnitOfMeasure newUnitOfMeasure, UUID updatedBy) {
        validateUnitOfMeasure(newUnitOfMeasure);
        this.unitOfMeasure = newUnitOfMeasure;
        this.updatedBy = updatedBy;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Activate inventory item
     */
    public void activate(UUID updatedBy) {
        this.isActive = true;
        this.updatedBy = updatedBy;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Deactivate inventory item (soft delete)
     */
    public void deactivate(UUID updatedBy) {
        this.isActive = false;
        this.updatedBy = updatedBy;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Check if reorder is needed based on current stock level
     */
    public boolean isReorderNeeded(Integer currentStockLevel) {
        if (reorderPoint == null || reorderPoint == 0) {
            return false;
        }
        if (currentStockLevel == null) {
            return false;
        }
        return currentStockLevel <= reorderPoint;
    }
    
    /**
     * Get suggested reorder quantity
     */
    public Integer getSuggestedReorderQuantity() {
        return reorderQuantity != null && reorderQuantity > 0 ? reorderQuantity : null;
    }
    
    /**
     * Link this inventory item to a product for 2-way synchronization
     */
    public void linkToProduct(UUID productId, UUID updatedBy) {
        if (productId == null) {
            throw new IllegalArgumentException("Product ID cannot be null");
        }
        
        if (this.productId != null && !this.productId.equals(productId)) {
            throw new IllegalStateException(
                String.format("Inventory item %s is already linked to product %s. Unlink first.", 
                             this.id, this.productId)
            );
        }
        
        this.productId = productId;
        this.updatedBy = updatedBy;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Unlink from product
     */
    public void unlinkFromProduct(UUID updatedBy) {
        if (this.productId == null) {
            throw new IllegalStateException("Inventory item is not linked to any product");
        }
        
        this.productId = null;
        this.updatedBy = updatedBy;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Check if this inventory item is linked to a product
     */
    public boolean isLinkedToProduct() {
        return this.productId != null;
    }
    
    // ===================== Validation Methods =====================
    
    private void validateItemName(String name) {
        if (name == null || name.trim().isEmpty()) {
            throw new IllegalArgumentException("Inventory item name is required");
        }
        if (name.trim().length() < MIN_NAME_LENGTH) {
            throw new IllegalArgumentException("Inventory item name must be at least " + MIN_NAME_LENGTH + " characters");
        }
        if (name.trim().length() > MAX_NAME_LENGTH) {
            throw new IllegalArgumentException("Inventory item name must not exceed " + MAX_NAME_LENGTH + " characters");
        }
    }
    
    private void validateDescription(String description) {
        if (description != null && description.length() > MAX_DESCRIPTION_LENGTH) {
            throw new IllegalArgumentException("Description must not exceed " + MAX_DESCRIPTION_LENGTH + " characters");
        }
    }
    
    private void validateSku(String sku) {
        if (sku != null && !sku.trim().isEmpty()) {
            if (!SKU_PATTERN.matcher(sku.trim().toUpperCase()).matches()) {
                throw new IllegalArgumentException("SKU must be 3-100 characters (A-Z, 0-9, hyphen only)");
            }
        }
    }
    
    private void validateBusinessId(UUID businessId) {
        if (businessId == null) {
            throw new IllegalArgumentException("Business ID is required");
        }
    }
    
    private void validateUnitOfMeasure(UnitOfMeasure unit) {
        if (unit == null) {
            throw new IllegalArgumentException("Unit of measure is required");
        }
    }
    
    private void validateCreatedBy(UUID createdBy) {
        if (createdBy == null) {
            throw new IllegalArgumentException("Created by user ID is required");
        }
    }
    
    private void validateReorderPoint(Integer point) {
        if (point != null && point < 0) {
            throw new IllegalArgumentException("Reorder point cannot be negative");
        }
    }
    
    private void validateReorderQuantity(Integer quantity) {
        if (quantity != null && quantity < 0) {
            throw new IllegalArgumentException("Reorder quantity cannot be negative");
        }
    }
    
    // ===================== Getters and Setters =====================
    
    public UUID getId() {
        return id;
    }
    
    public void setId(UUID id) {
        this.id = id;
    }
    
    public UUID getBusinessId() {
        return businessId;
    }
    
    public void setBusinessId(UUID businessId) {
        this.businessId = businessId;
    }
    
    public UUID getProductId() {
        return productId;
    }
    
    public void setProductId(UUID productId) {
        this.productId = productId;
    }
    
    public String getName() {
        return name;
    }
    
    public void setName(String name) {
        this.name = name;
    }
    
    public String getSku() {
        return sku;
    }
    
    public void setSku(String sku) {
        this.sku = sku;
    }
    
    public String getDescription() {
        return description;
    }
    
    public void setDescription(String description) {
        this.description = description;
    }
    
    public String getCategory() {
        return category;
    }
    
    public void setCategory(String category) {
        this.category = category;
    }
    
    public UnitOfMeasure getUnitOfMeasure() {
        return unitOfMeasure;
    }
    
    public void setUnitOfMeasure(UnitOfMeasure unitOfMeasure) {
        this.unitOfMeasure = unitOfMeasure;
    }
    
    public Integer getReorderPoint() {
        return reorderPoint;
    }
    
    public void setReorderPoint(Integer reorderPoint) {
        this.reorderPoint = reorderPoint;
    }
    
    public Integer getReorderQuantity() {
        return reorderQuantity;
    }
    
    public void setReorderQuantity(Integer reorderQuantity) {
        this.reorderQuantity = reorderQuantity;
    }
    
    public Boolean getIsActive() {
        return isActive;
    }
    
    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }
    
    public UUID getCreatedBy() {
        return createdBy;
    }
    
    public void setCreatedBy(UUID createdBy) {
        this.createdBy = createdBy;
    }
    
    public UUID getUpdatedBy() {
        return updatedBy;
    }
    
    public void setUpdatedBy(UUID updatedBy) {
        this.updatedBy = updatedBy;
    }
    
    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
    
    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
    
    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
    
    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        InventoryItem that = (InventoryItem) o;
        return Objects.equals(id, that.id);
    }
    
    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
    
    @Override
    public String toString() {
        return "InventoryItem{" +
                "id=" + id +
                ", businessId=" + businessId +
                ", name='" + name + '\'' +
                ", sku='" + sku + '\'' +
                ", category='" + category + '\'' +
                ", unitOfMeasure=" + unitOfMeasure +
                ", isActive=" + isActive +
                '}';
    }
}

