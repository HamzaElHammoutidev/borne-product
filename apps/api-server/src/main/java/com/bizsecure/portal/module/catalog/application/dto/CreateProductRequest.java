package com.bizsecure.portal.module.catalog.application.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

@Data
public class CreateProductRequest {
    
    @NotNull(message = "Business ID is required")
    private UUID businessId;
    
    private UUID categoryId;
    
    @NotBlank(message = "Product name is required")
    @Size(max = 255, message = "Product name must not exceed 255 characters")
    private String name;
    
    @Size(max = 100, message = "Product code must not exceed 100 characters")
    private String code;
    
    @Size(max = 50, message = "SKU must not exceed 50 characters")
    private String sku;
    
    @Size(max = 5000, message = "Description must not exceed 5000 characters")
    private String description;
    
    @NotNull(message = "Product type is required")
    private String type; // PRODUCT, SERVICE, BUNDLE, DIGITAL
    
    @NotNull(message = "Unit price is required")
    @DecimalMin(value = "0.01", message = "Unit price must be greater than 0")
    @DecimalMax(value = "999999.99", message = "Unit price exceeds maximum allowed value")
    private BigDecimal unitPrice;
    
    @DecimalMin(value = "0.00", message = "Cost price cannot be negative")
    private BigDecimal costPrice;
    
    @Size(max = 50, message = "Unit must not exceed 50 characters")
    private String unit;
    
    @Min(value = 0, message = "VAT rate must be at least 0")
    @Max(value = 100, message = "VAT rate must not exceed 100")
    private Integer vatRate;
    
    @Min(value = 0, message = "Stock quantity cannot be negative")
    private Integer stockQuantity;
    
    @Min(value = 0, message = "Stock alert threshold cannot be negative")
    private Integer stockAlertThreshold;
    
    private Boolean trackInventory;
    
    @Size(max = 100, message = "Barcode must not exceed 100 characters")
    private String barcode;
    
    @Size(max = 100, message = "Brand must not exceed 100 characters")
    private String brand;
    
    @Size(max = 255, message = "Supplier must not exceed 255 characters")
    private String supplier;
}

