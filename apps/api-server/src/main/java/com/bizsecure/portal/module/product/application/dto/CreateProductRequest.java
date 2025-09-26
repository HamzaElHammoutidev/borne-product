package com.bizsecure.portal.module.product.application.dto;

import com.bizsecure.portal.entity.ProductType;
import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * DTO for creating a new product
 */
@Data
public class CreateProductRequest {
    
    @NotBlank(message = "Product name is required")
    @Size(max = 255, message = "Product name must not exceed 255 characters")
    private String name;
    
    @Size(max = 100, message = "Product code must not exceed 100 characters")
    private String code;
    
    @NotNull(message = "Product type is required")
    private ProductType type;
    
    @Size(max = 1000, message = "Description must not exceed 1000 characters")
    private String description;
    
    @NotNull(message = "Unit price is required")
    @DecimalMin(value = "0.01", message = "Unit price must be greater than 0")
    @Digits(integer = 8, fraction = 2, message = "Unit price must have at most 8 integer digits and 2 decimal places")
    private BigDecimal unitPrice;
    
    @Min(value = 0, message = "VAT rate must be at least 0")
    @Max(value = 100, message = "VAT rate must not exceed 100")
    private Integer vatRate = 20;
    
    @DecimalMin(value = "0.0", message = "Cost price must be at least 0")
    @Digits(integer = 8, fraction = 2, message = "Cost price must have at most 8 integer digits and 2 decimal places")
    private BigDecimal costPrice;
    
    @Size(max = 50, message = "Unit must not exceed 50 characters")
    private String unit = "piece";
    
    @Min(value = 0, message = "Stock quantity must be at least 0")
    private Integer stockQuantity = 0;
    
    @Min(value = 0, message = "Stock alert threshold must be at least 0")
    private Integer stockAlertThreshold = 10;
    
    private UUID categoryId;
    
    private Boolean isActive = true;
    
    // Additional fields for services
    @Size(max = 500, message = "Service details must not exceed 500 characters")
    private String serviceDetails;
    
    @Size(max = 100, message = "Service duration must not exceed 100 characters")
    private String serviceDuration;
    
    // Validation methods
    /**
     * Validate that stock-related fields are only set for products
     */
    @AssertTrue(message = "Stock quantity can only be set for products")
    public boolean isValidStockQuantity() {
        if (type == ProductType.SERVICE) {
            return stockQuantity == null || stockQuantity == 0;
        }
        return true;
    }
    
    @AssertTrue(message = "Stock alert threshold can only be set for products")
    public boolean isValidStockAlertThreshold() {
        if (type == ProductType.SERVICE) {
            return stockAlertThreshold == null || stockAlertThreshold == 0;
        }
        return true;
    }
    
    @AssertTrue(message = "Cost price should be set for products")
    public boolean isValidCostPrice() {
        if (type == ProductType.PRODUCT && costPrice == null) {
            // Cost price is optional but recommended for products
            return true;
        }
        return true;
    }
}
