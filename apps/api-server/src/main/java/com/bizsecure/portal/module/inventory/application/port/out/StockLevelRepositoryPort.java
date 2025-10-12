package com.bizsecure.portal.module.inventory.application.port.out;

import com.bizsecure.portal.module.inventory.domain.entity.StockLevel;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Repository Port for Stock Level persistence
 * Defines the contract for stock level data access
 */
public interface StockLevelRepositoryPort {
    
    /**
     * Save a new stock level
     */
    StockLevel save(StockLevel stockLevel);
    
    /**
     * Update an existing stock level
     */
    StockLevel update(StockLevel stockLevel);
    
    /**
     * Find stock level by ID
     */
    Optional<StockLevel> findById(UUID id);
    
    /**
     * Find stock level by item and warehouse
     */
    Optional<StockLevel> findByItemAndWarehouse(UUID itemId, UUID warehouseId);
    
    /**
     * Find all stock levels for a warehouse
     */
    List<StockLevel> findByWarehouse(UUID warehouseId);
    
    /**
     * Find all stock levels for an item across all warehouses
     */
    List<StockLevel> findByItem(UUID itemId);
    
    /**
     * Find low stock levels for a business (below threshold)
     */
    List<StockLevel> findLowStockLevels(UUID businessId, Integer threshold);
    
    /**
     * Find stock levels for a business
     */
    List<StockLevel> findByBusinessId(UUID businessId);
    
    /**
     * Delete stock level
     */
    void delete(UUID id);
    
    /**
     * Check if stock level exists for item and warehouse
     */
    boolean existsByItemAndWarehouse(UUID itemId, UUID warehouseId);
}

