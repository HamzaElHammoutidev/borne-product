package com.bizsecure.portal.module.inventory.application.port.out;

import com.bizsecure.portal.module.inventory.domain.entity.StockMovement;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Repository Port for Stock Movement persistence
 * Defines the contract for stock movement data access
 */
public interface StockMovementRepositoryPort {
    
    /**
     * Save a new stock movement
     */
    StockMovement save(StockMovement movement);
    
    /**
     * Find stock movement by ID
     */
    Optional<StockMovement> findById(UUID id);
    
    /**
     * Find stock movements for a business with pagination
     */
    List<StockMovement> findByBusinessId(UUID businessId, int page, int size);
    
    /**
     * Find stock movements for an item
     */
    List<StockMovement> findByItem(UUID itemId);
    
    /**
     * Find stock movements for a warehouse
     */
    List<StockMovement> findByWarehouse(UUID warehouseId);
    
    /**
     * Find stock movements within a date range
     */
    List<StockMovement> findByDateRange(UUID businessId, LocalDateTime startDate, LocalDateTime endDate);
    
    /**
     * Find stock movements by type
     */
    List<StockMovement> findByBusinessIdAndType(UUID businessId, StockMovement.MovementType type);
    
    /**
     * Find recent movements (last N)
     */
    List<StockMovement> findRecentMovements(UUID businessId, int limit);
    
    /**
     * Count total movements for a business
     */
    long countByBusinessId(UUID businessId);
}

