package com.bizsecure.portal.module.inventory.infrastructure.persistence.repository;

import com.bizsecure.portal.module.inventory.infrastructure.persistence.entity.InventoryTransferEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * JPA Repository for InventoryTransferEntity
 */
@Repository
public interface InventoryTransferJpaRepository extends JpaRepository<InventoryTransferEntity, UUID> {
    
    Optional<InventoryTransferEntity> findByIdAndBusinessId(UUID id, UUID businessId);
    
    List<InventoryTransferEntity> findByBusinessId(UUID businessId);
    
    List<InventoryTransferEntity> findByBusinessIdAndStatus(UUID businessId, String status);
    
    @Query("SELECT t FROM InventoryTransferEntity t WHERE t.businessId = :businessId " +
           "AND t.status IN ('PENDING', 'IN_TRANSIT') ORDER BY t.initiatedAt DESC")
    List<InventoryTransferEntity> findPendingTransfers(@Param("businessId") UUID businessId);
    
    List<InventoryTransferEntity> findByInventoryItemId(UUID inventoryItemId);
    
    @Query("SELECT t FROM InventoryTransferEntity t WHERE t.fromWarehouseId = :warehouseId " +
           "OR t.toWarehouseId = :warehouseId ORDER BY t.initiatedAt DESC")
    List<InventoryTransferEntity> findByWarehouse(@Param("warehouseId") UUID warehouseId);
}

