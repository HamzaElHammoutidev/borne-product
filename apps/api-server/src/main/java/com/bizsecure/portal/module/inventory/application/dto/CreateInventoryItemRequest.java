package com.bizsecure.portal.module.inventory.application.dto;

import com.bizsecure.portal.module.inventory.domain.entity.InventoryItem.UnitOfMeasure;
import jakarta.validation.constraints.*;
import java.util.UUID;

/**
 * DTO for creating a new inventory item
 */
public class CreateInventoryItemRequest {
    
    private UUID productId;  // Link to product for 2-way sync (optional)
    
    @NotBlank(message = "Item name is required")
    @Size(min = 2, max = 255, message = "Item name must be between 2 and 255 characters")
    private String name;
    
    @Pattern(regexp = "^[A-Z0-9-]{3,100}$", message = "SKU must be 3-100 characters (A-Z, 0-9, hyphen only)")
    private String sku;
    
    @Size(max = 5000, message = "Description cannot exceed 5000 characters")
    private String description;
    
    @Size(max = 100, message = "Category cannot exceed 100 characters")
    private String category;
    
    @NotNull(message = "Unit of measure is required")
    private UnitOfMeasure unitOfMeasure;
    
    @Min(value = 0, message = "Reorder point cannot be negative")
    private Integer reorderPoint;
    
    @Min(value = 0, message = "Reorder quantity cannot be negative")
    private Integer reorderQuantity;
    
    // Constructors
    public CreateInventoryItemRequest() {}
    
    public CreateInventoryItemRequest(String name, UnitOfMeasure unitOfMeasure) {
        this.name = name;
        this.unitOfMeasure = unitOfMeasure;
    }
    
    // Getters and Setters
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
}

