package com.bizsecure.portal.module.catalog.application.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Data
public class ProductSearchRequest {
    
    private UUID businessId;
    private String query;
    private String type; // PRODUCT, SERVICE, BUNDLE, DIGITAL
    private UUID categoryId;
    private List<UUID> categoryIds;
    private String category; // Category name filter
    private Boolean isActive;
    private Boolean trackInventory;
    private BigDecimal minPrice;
    private BigDecimal maxPrice;
    private Boolean lowStockOnly;
    private Boolean inStockOnly; // Stock is OK
    private Boolean outOfStockOnly; // Out of stock or negative
    private String brand;
    private String supplier; // Supplier filter
    private List<String> tags;
}

