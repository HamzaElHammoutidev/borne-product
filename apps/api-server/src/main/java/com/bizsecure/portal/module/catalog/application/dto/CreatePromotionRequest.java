package com.bizsecure.portal.module.catalog.application.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
public class CreatePromotionRequest {
    
    @NotNull(message = "Business ID is required")
    private UUID businessId;
    
    @NotBlank(message = "Promotion name is required")
    @Size(max = 255, message = "Promotion name must not exceed 255 characters")
    private String name;
    
    @Size(max = 1000, message = "Description must not exceed 1000 characters")
    private String description;
    
    @Size(max = 50, message = "Promo code must not exceed 50 characters")
    private String code; // e.g., "SUMMER2025"
    
    @NotNull(message = "Promotion type is required")
    private String promotionType; // PERCENTAGE, FIXED_AMOUNT, BUY_X_GET_Y, FREE_SHIPPING, BUNDLE_DISCOUNT
    
    @DecimalMin(value = "0.00", message = "Discount value must be positive")
    private BigDecimal discountValue; // For FIXED_AMOUNT
    
    @DecimalMin(value = "0.01", message = "Discount percentage must be greater than 0")
    @DecimalMax(value = "100.00", message = "Discount percentage cannot exceed 100")
    private BigDecimal discountPercentage; // For PERCENTAGE
    
    @NotNull(message = "Applicability scope is required")
    private String applicableTo; // ALL_PRODUCTS, SPECIFIC_PRODUCTS, CATEGORY, PRODUCT_TYPE
    
    private List<UUID> applicableIds; // Product or category IDs
    
    @NotNull(message = "Start date is required")
    private LocalDateTime startDate;
    
    @NotNull(message = "End date is required")
    private LocalDateTime endDate;
    
    private Boolean isStackable;
    
    @Min(value = 0, message = "Priority cannot be negative")
    private Integer priority;
    
    @Min(value = 1, message = "Usage limit must be at least 1")
    private Integer usageLimit;
}

