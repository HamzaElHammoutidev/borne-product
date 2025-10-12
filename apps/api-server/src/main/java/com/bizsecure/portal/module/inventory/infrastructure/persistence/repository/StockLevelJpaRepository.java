package com.bizsecure.portal.module.inventory.infrastructure.persistence.repository;

import com.bizsecure.portal.module.inventory.infrastructure.persistence.entity.StockLevelEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * JPA Repository for StockLevelEntity
 */
@Repository
public interface StockLevelJpaRepository extends JpaRepository<StockLevelEntity, UUID> {
    
    Optional<StockLevelEntity> findByInventoryItemIdAndWarehouseId(UUID inventoryItemId, UUID warehouseId);
    
    List<StockLevelEntity> findByWarehouseId(UUID warehouseId);
    
    List<StockLevelEntity> findByInventoryItemId(UUID inventoryItemId);
    
    List<StockLevelEntity> findByBusinessId(UUID businessId);
    
    @Query("SELECT s FROM StockLevelEntity s WHERE s.businessId = :businessId " +
           "AND (s.quantityOnHand - s.quantityReserved) <= :threshold")
    List<StockLevelEntity> findLowStockLevels(@Param("businessId") UUID businessId, @Param("threshold") Integer threshold);
    
    boolean existsByInventoryItemIdAndWarehouseId(UUID inventoryItemId, UUID warehouseId);
}

