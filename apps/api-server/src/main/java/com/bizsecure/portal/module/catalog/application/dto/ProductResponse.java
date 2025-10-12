package com.bizsecure.portal.module.catalog.application.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductResponse {
    
    private UUID id;
    private UUID businessId;
    private UUID categoryId;
    private String categoryName;
    private String name;
    private String code;
    private String sku;
    private String description;
    private String type;
    private BigDecimal unitPrice;
    private BigDecimal costPrice;
    private String unit;
    private Integer vatRate;
    private Integer stockQuantity;
    private Integer stockAlertThreshold;
    private Boolean isActive;
    private Boolean trackInventory;
    private String barcode;
    private String brand;
    private String supplier;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private UUID createdBy;
    private UUID updatedBy;
    
    // Computed fields
    private BigDecimal profitMargin;
    private BigDecimal profitMarginPercentage;
    private Boolean isStockLow;
}

