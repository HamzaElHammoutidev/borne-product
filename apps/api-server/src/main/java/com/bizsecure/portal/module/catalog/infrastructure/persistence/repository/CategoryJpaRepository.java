package com.bizsecure.portal.module.catalog.infrastructure.persistence.repository;

import com.bizsecure.portal.module.catalog.infrastructure.persistence.entity.CategoryEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Category JPA Repository
 * Spring Data JPA interface for category persistence
 */
@Repository
public interface CategoryJpaRepository extends JpaRepository<CategoryEntity, UUID> {
    
    /**
     * Find category by ID and business ID
     */
    Optional<CategoryEntity> findByIdAndBusinessId(UUID id, UUID businessId);
    
    /**
     * Find all categories by business ID
     */
    List<CategoryEntity> findByBusinessIdOrderBySortOrderAsc(UUID businessId);
    
    /**
     * Find categories by parent ID
     */
    @Query("SELECT c FROM CategoryEntity c WHERE c.businessId = :businessId " +
           "AND (:parentId IS NULL AND c.parentId IS NULL OR c.parentId = :parentId) " +
           "ORDER BY c.sortOrder ASC")
    List<CategoryEntity> findByParentId(@Param("parentId") UUID parentId, 
                                       @Param("businessId") UUID businessId);
    
    /**
     * Find root categories (no parent)
     */
    @Query("SELECT c FROM CategoryEntity c WHERE c.businessId = :businessId " +
           "AND c.parentId IS NULL AND c.isActive = true " +
           "ORDER BY c.sortOrder ASC")
    List<CategoryEntity> findRootCategories(@Param("businessId") UUID businessId);
    
    /**
     * Find category by code and business ID
     */
    Optional<CategoryEntity> findByCodeAndBusinessId(String code, UUID businessId);
    
    /**
     * Check if category exists by name and business ID
     */
    boolean existsByNameAndBusinessId(String name, UUID businessId);
    
    /**
     * Check if category has children
     */
    @Query("SELECT CASE WHEN COUNT(c) > 0 THEN true ELSE false END " +
           "FROM CategoryEntity c WHERE c.parentId = :categoryId")
    boolean hasChildren(@Param("categoryId") UUID categoryId);
    
    /**
     * Find categories by business ID and active status
     */
    List<CategoryEntity> findByBusinessIdAndIsActiveOrderBySortOrderAsc(UUID businessId, Boolean isActive);
    
    /**
     * Search categories by name (case-insensitive)
     */
    @Query("SELECT c FROM CategoryEntity c WHERE c.businessId = :businessId " +
           "AND LOWER(c.name) LIKE LOWER(CONCAT('%', :query, '%')) " +
           "AND c.isActive = true " +
           "ORDER BY c.sortOrder ASC")
    List<CategoryEntity> searchByName(@Param("query") String query, 
                                     @Param("businessId") UUID businessId);
}

