package com.bizsecure.portal.repository;

import com.bizsecure.portal.entity.Product;
import com.bizsecure.portal.entity.ProductType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ProductRepository extends JpaRepository<Product, UUID> {
    
    /**
     * Find all products by business ID
     */
    @Query("SELECT p FROM Product p WHERE p.businessId = :businessId ORDER BY p.name")
    List<Product> findByBusinessId(@Param("businessId") UUID businessId);
    
    /**
     * Find product by name and business ID
     */
    @Query("SELECT p FROM Product p WHERE p.name = :name AND p.businessId = :businessId")
    Optional<Product> findByNameAndBusinessId(@Param("name") String name, @Param("businessId") UUID businessId);
    
    /**
     * Find product by code and business ID
     */
    @Query("SELECT p FROM Product p WHERE p.code = :code AND p.businessId = :businessId")
    Optional<Product> findByCodeAndBusinessId(@Param("code") String code, @Param("businessId") UUID businessId);
    
    /**
     * Find products by category ID and business ID
     */
    @Query("SELECT p FROM Product p WHERE p.categoryId = :categoryId AND p.businessId = :businessId ORDER BY p.name")
    List<Product> findByCategoryIdAndBusinessId(@Param("categoryId") UUID categoryId, @Param("businessId") UUID businessId);
    
    /**
     * Find active products by business ID
     */
    @Query("SELECT p FROM Product p WHERE p.businessId = :businessId AND p.isActive = true ORDER BY p.name")
    List<Product> findActiveByBusinessId(@Param("businessId") UUID businessId);
    
    /**
     * Search products by business ID and query (name, code, or description)
     */
    @Query("SELECT p FROM Product p WHERE p.businessId = :businessId AND " +
           "(LOWER(p.name) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(p.code) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(p.description) LIKE LOWER(CONCAT('%', :query, '%'))) " +
           "ORDER BY p.name")
    List<Product> searchByBusinessIdAndQuery(@Param("businessId") UUID businessId, @Param("query") String query);
    
    /**
     * Check if product exists by name and business ID
     */
    @Query("SELECT COUNT(p) > 0 FROM Product p WHERE p.name = :name AND p.businessId = :businessId")
    boolean existsByNameAndBusinessId(@Param("name") String name, @Param("businessId") UUID businessId);
    
    /**
     * Check if product exists by code and business ID
     */
    @Query("SELECT COUNT(p) > 0 FROM Product p WHERE p.code = :code AND p.businessId = :businessId")
    boolean existsByCodeAndBusinessId(@Param("code") String code, @Param("businessId") UUID businessId);
    
    /**
     * Count products by business ID
     */
    @Query("SELECT COUNT(p) FROM Product p WHERE p.businessId = :businessId")
    long countByBusinessId(@Param("businessId") UUID businessId);
    
    /**
     * Count active products by business ID
     */
    @Query("SELECT COUNT(p) FROM Product p WHERE p.businessId = :businessId AND p.isActive = true")
    long countActiveByBusinessId(@Param("businessId") UUID businessId);
    
    /**
     * Delete all products by business ID
     */
    @Query("DELETE FROM Product p WHERE p.businessId = :businessId")
    void deleteByBusinessId(@Param("businessId") UUID businessId);

    /**
     * Find product by ID and business ID
     */
    @Query("SELECT p FROM Product p WHERE p.id = :id AND p.businessId = :businessId")
    Optional<Product> findByIdAndBusinessId(@Param("id") UUID id, @Param("businessId") UUID businessId);

    /**
     * Check if product exists by code and business ID excluding specific ID
     */
    @Query("SELECT COUNT(p) > 0 FROM Product p WHERE p.code = :code AND p.businessId = :businessId AND p.id != :id")
    boolean existsByCodeAndBusinessIdAndIdNot(@Param("code") String code, @Param("businessId") UUID businessId, @Param("id") UUID id);

    /**
     * Find products by business ID with pagination
     */
    @Query("SELECT p FROM Product p WHERE p.businessId = :businessId ORDER BY p.name")
    Page<Product> findByBusinessId(@Param("businessId") UUID businessId, Pageable pageable);

    /**
     * Find products by business ID and filters
     */
    @Query("SELECT p FROM Product p WHERE p.businessId = :businessId " +
           "AND (:name IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', :name, '%'))) " +
           "AND (:type IS NULL OR p.type = :type) " +
           "AND (:categoryId IS NULL OR p.categoryId = :categoryId) " +
           "AND (:minPrice IS NULL OR p.unitPrice >= :minPrice) " +
           "AND (:maxPrice IS NULL OR p.unitPrice <= :maxPrice) " +
           "AND (:isActive IS NULL OR p.isActive = :isActive) " +
           "AND (:hasStock IS NULL OR (:hasStock = true AND p.stockQuantity > 0) OR (:hasStock = false AND p.stockQuantity = 0)) " +
           "ORDER BY p.name")
    Page<Product> findByBusinessIdAndFilters(@Param("businessId") UUID businessId,
                                           @Param("name") String name,
                                           @Param("type") ProductType type,
                                           @Param("categoryId") UUID categoryId,
                                           @Param("minPrice") BigDecimal minPrice,
                                           @Param("maxPrice") BigDecimal maxPrice,
                                           @Param("isActive") Boolean isActive,
                                           @Param("hasStock") Boolean hasStock,
                                           Pageable pageable);

    /**
     * Find products by business ID and type
     */
    @Query("SELECT p FROM Product p WHERE p.businessId = :businessId AND p.type = :type ORDER BY p.name")
    Page<Product> findByBusinessIdAndType(@Param("businessId") UUID businessId, @Param("type") ProductType type, Pageable pageable);

    /**
     * Count products by business ID and type
     */
    @Query("SELECT COUNT(p) FROM Product p WHERE p.businessId = :businessId AND p.type = :type")
    long countByBusinessIdAndType(@Param("businessId") UUID businessId, @Param("type") ProductType type);

    /**
     * Count products by business ID and active status
     */
    @Query("SELECT COUNT(p) FROM Product p WHERE p.businessId = :businessId AND p.isActive = :isActive")
    long countByBusinessIdAndIsActive(@Param("businessId") UUID businessId, @Param("isActive") boolean isActive);

    /**
     * Count low stock products
     */
    @Query("SELECT COUNT(p) FROM Product p WHERE p.businessId = :businessId AND p.stockQuantity <= p.stockAlertThreshold")
    long countLowStockProducts(@Param("businessId") UUID businessId);

    /**
     * Count out of stock products
     */
    @Query("SELECT COUNT(p) FROM Product p WHERE p.businessId = :businessId AND p.stockQuantity = 0")
    long countOutOfStockProducts(@Param("businessId") UUID businessId);

    /**
     * Calculate total inventory value
     */
    @Query("SELECT COALESCE(SUM(p.unitPrice * p.stockQuantity), 0) FROM Product p WHERE p.businessId = :businessId")
    BigDecimal calculateTotalInventoryValue(@Param("businessId") UUID businessId);

    /**
     * Calculate total cost value
     */
    @Query("SELECT COALESCE(SUM(p.costPrice * p.stockQuantity), 0) FROM Product p WHERE p.businessId = :businessId AND p.costPrice IS NOT NULL")
    BigDecimal calculateTotalCostValue(@Param("businessId") UUID businessId);

    /**
     * Find low stock products
     */
    @Query("SELECT p FROM Product p WHERE p.businessId = :businessId AND p.stockQuantity <= p.stockAlertThreshold ORDER BY p.stockQuantity ASC")
    Page<Product> findLowStockProducts(@Param("businessId") UUID businessId, Pageable pageable);
}
