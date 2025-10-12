package com.bizsecure.portal.module.catalog.application.port.primary;

import com.bizsecure.portal.module.catalog.application.dto.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

/**
 * Product Use Case Interface
 * Defines primary operations for product management
 */
public interface ProductUseCase {
    
    /**
     * Create a new product
     */
    ProductResponse createProduct(CreateProductRequest request, UUID userId);
    
    /**
     * Update an existing product
     */
    ProductResponse updateProduct(UUID productId, UpdateProductRequest request, UUID userId);
    
    /**
     * Get product by ID
     */
    ProductResponse getProductById(UUID productId, UUID businessId);
    
    /**
     * List products by business with pagination
     */
    Page<ProductResponse> listProductsByBusiness(UUID businessId, Pageable pageable);
    
    /**
     * Search products with filters
     */
    Page<ProductResponse> searchProducts(ProductSearchRequest request, Pageable pageable);
    
    /**
     * Soft delete product
     */
    void deleteProduct(UUID productId, UUID businessId, UUID userId);
    
    /**
     * Activate product
     */
    void activateProduct(UUID productId, UUID businessId);
    
    /**
     * Deactivate product
     */
    void deactivateProduct(UUID productId, UUID businessId);
    
    /**
     * Adjust product stock
     */
    void adjustStock(UUID productId, Integer adjustment, String reason, UUID userId);
    
    /**
     * Get product statistics for a specific business
     */
    ProductStatsResponse getProductStats(UUID businessId);
    
    /**
     * List all products across all businesses (superadmin only)
     */
    Page<ProductResponse> listAllProducts(Pageable pageable);
    
    /**
     * Get global product statistics across all businesses (superadmin only)
     */
    ProductStatsResponse getGlobalProductStats();
}

