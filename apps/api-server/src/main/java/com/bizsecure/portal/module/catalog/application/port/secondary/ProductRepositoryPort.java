package com.bizsecure.portal.module.catalog.application.port.secondary;

import com.bizsecure.portal.module.catalog.domain.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Product Repository Port
 * Defines persistence operations for products
 */
public interface ProductRepositoryPort {
    
    /**
     * Save a product
     */
    Product save(Product product);
    
    /**
     * Find product by ID
     */
    Optional<Product> findById(UUID id);
    
    /**
     * Find product by ID and business ID
     */
    Optional<Product> findByIdAndBusinessId(UUID id, UUID businessId);
    
    /**
     * Find all products by business ID
     */
    Page<Product> findByBusinessId(UUID businessId, Pageable pageable);
    
    /**
     * Find products by category ID
     */
    List<Product> findByCategoryId(UUID categoryId, UUID businessId);
    
    /**
     * Find product by SKU and business ID
     */
    Optional<Product> findBySkuAndBusinessId(String sku, UUID businessId);
    
    /**
     * Check if product exists by SKU
     */
    boolean existsBySkuAndBusinessId(String sku, UUID businessId);
    
    /**
     * Count active products by business ID
     */
    long countActiveByBusinessId(UUID businessId);
    
    /**
     * Count products by type
     */
    long countByTypeAndBusinessId(Product.ProductType type, UUID businessId);
    
    /**
     * Find products with low stock
     */
    List<Product> findLowStockProducts(UUID businessId);
    
    /**
     * Search products by name
     */
    Page<Product> searchByName(String query, UUID businessId, Pageable pageable);
    
    /**
     * Advanced search with multiple filters
     * Note: Category filtering by name is handled at service layer
     */
    Page<Product> advancedSearch(
        UUID businessId,
        String query,
        String type,
        UUID categoryId,
        List<UUID> categoryIds,
        Boolean isActive,
        java.math.BigDecimal minPrice,
        java.math.BigDecimal maxPrice,
        Boolean lowStockOnly,
        Boolean inStockOnly,
        Boolean outOfStockOnly,
        String brand,
        String supplier,
        Pageable pageable
    );
    
    /**
     * Find products by barcode
     */
    Optional<Product> findByBarcodeAndBusinessId(String barcode, UUID businessId);
    
    /**
     * Find products in price range
     */
    Page<Product> findByPriceRange(
        java.math.BigDecimal minPrice,
        java.math.BigDecimal maxPrice,
        UUID businessId,
        Pageable pageable
    );
    
    /**
     * Find out of stock products
     */
    List<Product> findOutOfStockProducts(UUID businessId);
    
    /**
     * Delete product
     */
    void delete(Product product);
    
    /**
     * Find all products across all businesses (superadmin only)
     */
    Page<Product> findAll(Pageable pageable);
    
    /**
     * Count all products by type across all businesses (superadmin only)
     */
    long countByType(Product.ProductType type);
    
    /**
     * Count all active products across all businesses (superadmin only)
     */
    long countActive();
}

