package com.bizsecure.portal.module.catalog.application.port.primary;

import com.bizsecure.portal.module.catalog.application.dto.AdvancedProductSearchRequest;
import com.bizsecure.portal.module.catalog.application.dto.ProductResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Search Products Use Case
 * Defines advanced search operations with full-text search and filtering
 */
public interface SearchProductsUseCase {
    
    /**
     * Full-text search with fuzzy matching
     */
    Page<ProductResponse> fullTextSearch(String query, java.util.UUID businessId, Pageable pageable);
    
    /**
     * Advanced search with multiple filters
     */
    Page<ProductResponse> advancedSearch(AdvancedProductSearchRequest request, Pageable pageable);
    
    /**
     * Search by SKU (exact or partial match)
     */
    Page<ProductResponse> searchBySku(String skuPattern, java.util.UUID businessId, Pageable pageable);
    
    /**
     * Search by barcode
     */
    java.util.Optional<ProductResponse> searchByBarcode(String barcode, java.util.UUID businessId);
    
    /**
     * Find products in price range
     */
    Page<ProductResponse> findByPriceRange(
        java.math.BigDecimal minPrice, 
        java.math.BigDecimal maxPrice, 
        java.util.UUID businessId, 
        Pageable pageable
    );
    
    /**
     * Find products by category (including child categories)
     */
    Page<ProductResponse> findByCategoryTree(
        java.util.UUID categoryId, 
        boolean includeChildren, 
        java.util.UUID businessId, 
        Pageable pageable
    );
    
    /**
     * Find low stock products
     */
    java.util.List<ProductResponse> findLowStockProducts(java.util.UUID businessId);
    
    /**
     * Find out of stock products
     */
    java.util.List<ProductResponse> findOutOfStockProducts(java.util.UUID businessId);
}

