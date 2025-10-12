package com.bizsecure.portal.module.inventory.infrastructure.persistence.repository;

import com.bizsecure.portal.module.inventory.infrastructure.persistence.entity.InventoryItemEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * JPA Repository for InventoryItemEntity
 */
@Repository
public interface InventoryItemJpaRepository extends JpaRepository<InventoryItemEntity, UUID> {
    
    Optional<InventoryItemEntity> findByIdAndBusinessId(UUID id, UUID businessId);
    
    Optional<InventoryItemEntity> findBySkuAndBusinessId(String sku, UUID businessId);
    
    List<InventoryItemEntity> findByBusinessId(UUID businessId);
    
    List<InventoryItemEntity> findByBusinessIdAndIsActive(UUID businessId, Boolean isActive);
    
    Page<InventoryItemEntity> findByBusinessId(UUID businessId, Pageable pageable);
    
    @Query("SELECT i FROM InventoryItemEntity i WHERE i.businessId = :businessId " +
           "AND (LOWER(i.name) LIKE LOWER(CONCAT('%', :query, '%')) " +
           "OR LOWER(i.sku) LIKE LOWER(CONCAT('%', :query, '%')))")
    List<InventoryItemEntity> searchByNameOrSku(@Param("query") String query, @Param("businessId") UUID businessId);
    
    List<InventoryItemEntity> findByCategoryAndBusinessId(String category, UUID businessId);
    
    @Query("SELECT i FROM InventoryItemEntity i WHERE i.businessId = :businessId " +
           "AND i.reorderPoint IS NOT NULL AND i.reorderPoint > 0")
    List<InventoryItemEntity> findItemsWithReorderRules(@Param("businessId") UUID businessId);
    
    long countByBusinessId(UUID businessId);
    
    long countByBusinessIdAndIsActive(UUID businessId, Boolean isActive);
    
    boolean existsBySkuAndBusinessId(String sku, UUID businessId);
    
    // Product linking methods
    Optional<InventoryItemEntity> findByProductId(UUID productId);
    
    Optional<InventoryItemEntity> findByProductIdAndBusinessId(UUID productId, UUID businessId);
    
    boolean existsByProductId(UUID productId);
    
    List<InventoryItemEntity> findByBusinessIdAndProductIdIsNotNull(UUID businessId);
    
    @Query("SELECT i FROM InventoryItemEntity i WHERE i.productId IS NOT NULL")
    List<InventoryItemEntity> findAllWithProducts();
}

