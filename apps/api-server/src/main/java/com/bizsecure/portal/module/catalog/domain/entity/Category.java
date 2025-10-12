package com.bizsecure.portal.module.catalog.domain.entity;

import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;

/**
 * Category Domain Entity
 * Represents a product category with hierarchical support
 * Implements enterprise-level validation and business rules
 */
public class Category {
    private UUID id;
    private UUID businessId;
    private String name;
    private String description;
    private String code;
    private UUID parentId;
    private Integer sortOrder;
    private Boolean isActive;
    private String icon;
    private String color;
    private Integer productCount;
    private Integer serviceCount;
    
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private UUID createdBy;
    private UUID updatedBy;
    
    // Constants
    private static final int MAX_NAME_LENGTH = 100;
    private static final int MAX_CODE_LENGTH = 20;
    private static final int MAX_DESCRIPTION_LENGTH = 1000;
    private static final int MAX_HIERARCHY_DEPTH = 5;
    
    // Constructor for JPA and adapters
    public Category() {}
    
    /**
     * Constructor for creating a new category
     */
    public Category(String name, UUID businessId) {
        validateCategoryName(name);
        validateBusinessId(businessId);
        
        this.id = UUID.randomUUID();
        this.name = name.trim();
        this.businessId = businessId;
        this.isActive = true;
        this.sortOrder = 0;
        this.productCount = 0;
        this.serviceCount = 0;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    // ===================== Business Methods =====================
    
    /**
     * Update category information
     */
    public void updateCategoryInfo(String name, String description, String code, String icon, String color) {
        if (name != null && !name.trim().isEmpty()) {
            validateCategoryName(name);
            this.name = name.trim();
        }
        
        if (description != null) {
            validateDescription(description);
            this.description = description.trim();
        }
        
        if (code != null) {
            validateCode(code);
            this.code = code.trim().toUpperCase();
        }
        
        if (icon != null) {
            this.icon = icon.trim();
        }
        
        if (color != null) {
            this.color = color.trim();
        }
        
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Set parent category (for hierarchical structure)
     */
    public void setParent(UUID parentId) {
        if (parentId != null && parentId.equals(this.id)) {
            throw new IllegalArgumentException("Category cannot be its own parent");
        }
        this.parentId = parentId;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Update sort order
     */
    public void updateSortOrder(Integer sortOrder) {
        if (sortOrder != null && sortOrder < 0) {
            throw new IllegalArgumentException("Sort order cannot be negative");
        }
        this.sortOrder = sortOrder;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Activate category
     */
    public void activate() {
        this.isActive = true;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Deactivate category (soft delete)
     */
    public void deactivate() {
        this.isActive = false;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Increment product count
     */
    public void incrementProductCount() {
        this.productCount = (this.productCount == null ? 0 : this.productCount) + 1;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Decrement product count
     */
    public void decrementProductCount() {
        if (this.productCount != null && this.productCount > 0) {
            this.productCount--;
            this.updatedAt = LocalDateTime.now();
        }
    }
    
    /**
     * Increment service count
     */
    public void incrementServiceCount() {
        this.serviceCount = (this.serviceCount == null ? 0 : this.serviceCount) + 1;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Decrement service count
     */
    public void decrementServiceCount() {
        if (this.serviceCount != null && this.serviceCount > 0) {
            this.serviceCount--;
            this.updatedAt = LocalDateTime.now();
        }
    }
    
    /**
     * Check if category is root (no parent)
     */
    public boolean isRoot() {
        return parentId == null;
    }
    
    /**
     * Check if category has products
     */
    public boolean hasProducts() {
        return (productCount != null && productCount > 0) || 
               (serviceCount != null && serviceCount > 0);
    }
    
    /**
     * Get total item count
     */
    public int getTotalItemCount() {
        int products = (productCount == null ? 0 : productCount);
        int services = (serviceCount == null ? 0 : serviceCount);
        return products + services;
    }
    
    // ===================== Validation Methods =====================
    
    private void validateCategoryName(String name) {
        if (name == null || name.trim().isEmpty()) {
            throw new IllegalArgumentException("Category name is required");
        }
        if (name.trim().length() > MAX_NAME_LENGTH) {
            throw new IllegalArgumentException("Category name must not exceed " + MAX_NAME_LENGTH + " characters");
        }
    }
    
    private void validateDescription(String description) {
        if (description != null && description.length() > MAX_DESCRIPTION_LENGTH) {
            throw new IllegalArgumentException("Description must not exceed " + MAX_DESCRIPTION_LENGTH + " characters");
        }
    }
    
    private void validateCode(String code) {
        if (code != null && code.trim().length() > MAX_CODE_LENGTH) {
            throw new IllegalArgumentException("Category code must not exceed " + MAX_CODE_LENGTH + " characters");
        }
    }
    
    private void validateBusinessId(UUID businessId) {
        if (businessId == null) {
            throw new IllegalArgumentException("Business ID is required");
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
    
    public String getName() {
        return name;
    }
    
    public void setName(String name) {
        this.name = name;
    }
    
    public String getDescription() {
        return description;
    }
    
    public void setDescription(String description) {
        this.description = description;
    }
    
    public String getCode() {
        return code;
    }
    
    public void setCode(String code) {
        this.code = code;
    }
    
    public UUID getParentId() {
        return parentId;
    }
    
    public void setParentId(UUID parentId) {
        this.parentId = parentId;
    }
    
    public Integer getSortOrder() {
        return sortOrder;
    }
    
    public void setSortOrder(Integer sortOrder) {
        this.sortOrder = sortOrder;
    }
    
    public Boolean getIsActive() {
        return isActive;
    }
    
    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }
    
    public String getIcon() {
        return icon;
    }
    
    public void setIcon(String icon) {
        this.icon = icon;
    }
    
    public String getColor() {
        return color;
    }
    
    public void setColor(String color) {
        this.color = color;
    }
    
    public Integer getProductCount() {
        return productCount;
    }
    
    public void setProductCount(Integer productCount) {
        this.productCount = productCount;
    }
    
    public Integer getServiceCount() {
        return serviceCount;
    }
    
    public void setServiceCount(Integer serviceCount) {
        this.serviceCount = serviceCount;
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
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Category category = (Category) o;
        return Objects.equals(id, category.id);
    }
    
    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
    
    @Override
    public String toString() {
        return "Category{" +
                "id=" + id +
                ", businessId=" + businessId +
                ", name='" + name + '\'' +
                ", parentId=" + parentId +
                ", isActive=" + isActive +
                '}';
    }
}

