package com.bizsecure.portal.module.catalog.application.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/**
 * Advanced Product Search Request
 * Supports full-text search, filtering, and faceted search
 */
@Data
public class AdvancedProductSearchRequest {
    
    private UUID businessId;
    
    // Full-text search
    private String query; // Free-text search across name and description
    private Boolean fuzzyMatch; // Enable fuzzy matching
    
    // Type filtering
    private String type; // PRODUCT, SERVICE, BUNDLE, DIGITAL
    private List<String> types; // Multiple types
    
    // Category filtering
    private UUID categoryId;
    private List<UUID> categoryIds;
    private Boolean includeChildCategories; // Include products from child categories
    
    // Price filtering
    private BigDecimal minPrice;
    private BigDecimal maxPrice;
    
    // Stock filtering
    private Boolean inStockOnly; // stockQuantity > 0
    private Boolean lowStockOnly; // stockQuantity <= alertThreshold
    private Boolean outOfStockOnly; // stockQuantity = 0
    private Integer minStock;
    private Integer maxStock;
    
    // Attributes
    private String brand;
    private List<String> brands;
    private String sku; // Exact or partial match
    private String barcode;
    
    // Status
    private Boolean isActive;
    private Boolean trackInventory;
    
    // Tags (for future use)
    private List<String> tags;
    
    // Sorting hint
    private String sortBy; // name, price, stock, updatedAt
    private String sortDirection; // asc, desc
}

