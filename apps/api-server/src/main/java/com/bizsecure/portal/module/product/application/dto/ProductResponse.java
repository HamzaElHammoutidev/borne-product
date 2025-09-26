package com.bizsecure.portal.module.product.application.dto;

import com.bizsecure.portal.entity.ProductType;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * DTO for product responses
 */
@Data
@Builder
public class ProductResponse {
    
    private UUID id;
    private String name;
    private String code;
    private ProductType type;
    private String description;
    private BigDecimal unitPrice;
    private Integer vatRate;
    private BigDecimal costPrice;
    private String unit;
    private Integer stockQuantity;
    private Integer stockAlertThreshold;
    private Boolean isActive;
    private UUID categoryId;
    private String categoryName;
    private UUID businessId;
    private String businessName;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    // Calculated fields
    private BigDecimal profitMargin;
    private BigDecimal profitMarginPercentage;
    
    // Additional fields for services
    private String serviceDetails;
    private String serviceDuration;
}