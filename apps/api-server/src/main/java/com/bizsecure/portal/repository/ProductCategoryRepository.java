package com.bizsecure.portal.repository;

import com.bizsecure.portal.entity.ProductCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ProductCategoryRepository extends JpaRepository<ProductCategory, UUID> {
    
    /**
     * Find all categories by business ID
     */
    @Query("SELECT pc FROM ProductCategory pc WHERE pc.businessId = :businessId ORDER BY pc.name")
    List<ProductCategory> findByBusinessId(@Param("businessId") UUID businessId);
    
    /**
     * Find category by name and business ID
     */
    @Query("SELECT pc FROM ProductCategory pc WHERE pc.name = :name AND pc.businessId = :businessId")
    Optional<ProductCategory> findByNameAndBusinessId(@Param("name") String name, @Param("businessId") UUID businessId);
    
    /**
     * Check if category exists by name and business ID
     */
    @Query("SELECT COUNT(pc) > 0 FROM ProductCategory pc WHERE pc.name = :name AND pc.businessId = :businessId")
    boolean existsByNameAndBusinessId(@Param("name") String name, @Param("businessId") UUID businessId);
    
    /**
     * Search categories by business ID and name pattern
     */
    @Query("SELECT pc FROM ProductCategory pc WHERE pc.businessId = :businessId AND " +
           "LOWER(pc.name) LIKE LOWER(CONCAT('%', :query, '%')) ORDER BY pc.name")
    List<ProductCategory> searchByBusinessIdAndName(@Param("businessId") UUID businessId, @Param("query") String query);
    
    /**
     * Count categories by business ID
     */
    @Query("SELECT COUNT(pc) FROM ProductCategory pc WHERE pc.businessId = :businessId")
    long countByBusinessId(@Param("businessId") UUID businessId);
    
    /**
     * Delete all categories by business ID
     */
    @Query("DELETE FROM ProductCategory pc WHERE pc.businessId = :businessId")
    void deleteByBusinessId(@Param("businessId") UUID businessId);
    
    /**
     * Find category by ID and business ID
     */
    @Query("SELECT pc FROM ProductCategory pc WHERE pc.id = :id AND pc.businessId = :businessId")
    Optional<ProductCategory> findByIdAndBusinessId(@Param("id") UUID id, @Param("businessId") UUID businessId);
    
    /**
     * Find category by business ID and code
     */
    @Query("SELECT pc FROM ProductCategory pc WHERE pc.businessId = :businessId AND pc.code = :code")
    Optional<ProductCategory> findByBusinessIdAndCode(@Param("businessId") UUID businessId, @Param("code") String code);
    
    /**
     * Find categories by business ID and parent ID
     */
    @Query("SELECT pc FROM ProductCategory pc WHERE pc.businessId = :businessId AND pc.parentId = :parentId ORDER BY pc.sortOrder, pc.name")
    List<ProductCategory> findByBusinessIdAndParentId(@Param("businessId") UUID businessId, @Param("parentId") UUID parentId);
    
    /**
     * Find categories by business ID ordered by sort order and name (with pagination)
     */
    @Query("SELECT pc FROM ProductCategory pc WHERE pc.businessId = :businessId ORDER BY pc.sortOrder ASC, pc.name ASC")
    org.springframework.data.domain.Page<ProductCategory> findByBusinessIdOrderBySortOrderAscNameAsc(@Param("businessId") UUID businessId, org.springframework.data.domain.Pageable pageable);
}
