package com.bizsecure.portal.module.catalog.infrastructure.persistence.repository;

import com.bizsecure.portal.module.catalog.infrastructure.persistence.entity.ProductEntity;
import com.bizsecure.portal.module.catalog.infrastructure.persistence.entity.ProductEntity.ProductTypeEnum;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Product JPA Repository
 * Spring Data JPA interface for product persistence
 * Supports dynamic queries via JpaSpecificationExecutor
 */
@Repository
public interface ProductJpaRepository extends JpaRepository<ProductEntity, UUID>, 
                                               JpaSpecificationExecutor<ProductEntity> {
    
    /**
     * Find product by ID and business ID
     */
    Optional<ProductEntity> findByIdAndBusinessId(UUID id, UUID businessId);
    
    /**
     * Find all products by business ID with pagination
     */
    Page<ProductEntity> findByBusinessId(UUID businessId, Pageable pageable);
    
    /**
     * Find products by category ID
     */
    List<ProductEntity> findByCategoryIdAndBusinessId(UUID categoryId, UUID businessId);
    
    /**
     * Find product by SKU and business ID
     */
    Optional<ProductEntity> findBySkuAndBusinessId(String sku, UUID businessId);
    
    /**
     * Check if product exists by SKU and business ID
     */
    boolean existsBySkuAndBusinessId(String sku, UUID businessId);
    
    /**
     * Count active products by business ID
     */
    @Query("SELECT COUNT(p) FROM ProductEntity p WHERE p.businessId = :businessId AND p.isActive = true")
    long countActiveByBusinessId(@Param("businessId") UUID businessId);
    
    /**
     * Count products by type and business ID
     */
    long countByTypeAndBusinessId(ProductTypeEnum type, UUID businessId);
    
    /**
     * Find products with low stock
     */
    @Query("SELECT p FROM ProductEntity p WHERE p.businessId = :businessId " +
           "AND p.trackInventory = true " +
           "AND p.stockQuantity <= p.stockAlertThreshold " +
           "AND p.isActive = true")
    List<ProductEntity> findLowStockProducts(@Param("businessId") UUID businessId);
    
    /**
     * Search products by name (case-insensitive)
     */
    @Query("SELECT p FROM ProductEntity p WHERE p.businessId = :businessId " +
           "AND LOWER(p.name) LIKE LOWER(CONCAT('%', :query, '%')) " +
           "AND p.isActive = true")
    Page<ProductEntity> searchByName(@Param("query") String query, 
                                     @Param("businessId") UUID businessId, 
                                     Pageable pageable);
    
    /**
     * Find products by business ID and active status
     */
    List<ProductEntity> findByBusinessIdAndIsActive(UUID businessId, Boolean isActive);
    
    /**
     * Find products by barcode
     */
    Optional<ProductEntity> findByBarcodeAndBusinessId(String barcode, UUID businessId);
    
    /**
     * Count all products by type across all businesses (superadmin only)
     */
    long countByType(ProductTypeEnum type);
    
    /**
     * Count all active products across all businesses (superadmin only)
     */
    long countByIsActive(Boolean isActive);
}

