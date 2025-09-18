package com.bizsecure.portal.repository;

import com.bizsecure.portal.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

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
}
