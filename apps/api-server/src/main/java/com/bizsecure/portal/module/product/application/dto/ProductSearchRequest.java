package com.bizsecure.portal.module.product.application.dto;

import com.bizsecure.portal.entity.ProductType;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * DTO for product search and filtering
 */
@Data
public class ProductSearchRequest {
    
    private String searchTerm;
    private ProductType type;
    private UUID categoryId;
    private BigDecimal minPrice;
    private BigDecimal maxPrice;
    private Integer minStock;
    private Integer maxStock;
    private Boolean isActive;
    private Boolean isStockBelowThreshold;
    private String sortBy = "name";
    private String sortDirection = "asc";
    private int page = 0;
    private int size = 20;
}