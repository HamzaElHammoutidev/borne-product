package com.bizsecure.portal.module.inventory.infrastructure.persistence.repository;

import com.bizsecure.portal.module.inventory.infrastructure.persistence.entity.StockMovementEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * JPA Repository for StockMovementEntity
 */
@Repository
public interface StockMovementJpaRepository extends JpaRepository<StockMovementEntity, UUID> {
    
    Page<StockMovementEntity> findByBusinessId(UUID businessId, Pageable pageable);
    
    List<StockMovementEntity> findByInventoryItemIdOrderByMovementDateDesc(UUID inventoryItemId);
    
    List<StockMovementEntity> findByWarehouseIdOrderByMovementDateDesc(UUID warehouseId);
    
    @Query("SELECT s FROM StockMovementEntity s WHERE s.businessId = :businessId " +
           "AND s.movementDate BETWEEN :startDate AND :endDate " +
           "ORDER BY s.movementDate DESC")
    List<StockMovementEntity> findByBusinessIdAndMovementDateBetween(
        @Param("businessId") UUID businessId,
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate
    );
    
    List<StockMovementEntity> findByBusinessIdAndMovementType(UUID businessId, String movementType);
    
    @Query("SELECT s FROM StockMovementEntity s WHERE s.businessId = :businessId " +
           "ORDER BY s.movementDate DESC")
    List<StockMovementEntity> findRecentMovements(@Param("businessId") UUID businessId, Pageable pageable);
    
    long countByBusinessId(UUID businessId);
}

