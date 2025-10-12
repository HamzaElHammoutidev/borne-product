package com.bizsecure.portal.module.inventory.application.port.out;

import com.bizsecure.portal.module.inventory.domain.entity.InventoryTransfer;
import com.bizsecure.portal.module.inventory.domain.entity.InventoryTransfer.TransferStatus;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Repository Port for Inventory Transfer persistence
 * Defines the contract for inventory transfer data access
 */
public interface InventoryTransferRepositoryPort {
    
    /**
     * Save a new inventory transfer
     */
    InventoryTransfer save(InventoryTransfer transfer);
    
    /**
     * Update an existing inventory transfer
     */
    InventoryTransfer update(InventoryTransfer transfer);
    
    /**
     * Find transfer by ID
     */
    Optional<InventoryTransfer> findById(UUID id);
    
    /**
     * Find transfer by ID and business ID (multi-tenant)
     */
    Optional<InventoryTransfer> findByIdAndBusinessId(UUID id, UUID businessId);
    
    /**
     * Find all transfers for a business
     */
    List<InventoryTransfer> findByBusinessId(UUID businessId);
    
    /**
     * Find transfers by business and status
     */
    List<InventoryTransfer> findByBusinessIdAndStatus(UUID businessId, TransferStatus status);
    
    /**
     * Find pending transfers for a business
     */
    List<InventoryTransfer> findPendingTransfers(UUID businessId);
    
    /**
     * Find transfers for an item
     */
    List<InventoryTransfer> findByItem(UUID itemId);
    
    /**
     * Find transfers involving a warehouse (from or to)
     */
    List<InventoryTransfer> findByWarehouse(UUID warehouseId);
}

