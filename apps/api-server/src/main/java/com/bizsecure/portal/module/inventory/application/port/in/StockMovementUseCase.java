package com.bizsecure.portal.module.inventory.application.port.in;

import com.bizsecure.portal.module.inventory.application.dto.RecordStockMovementRequest;
import com.bizsecure.portal.module.inventory.application.dto.StockMovementResponse;
import com.bizsecure.portal.module.inventory.application.dto.StockMovementFilterRequest;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Use Case Interface for Stock Movement Operations
 * Defines all operations for recording and querying stock movements
 */
public interface StockMovementUseCase {
    
    /**
     * Record a new stock movement
     */
    StockMovementResponse recordMovement(RecordStockMovementRequest request, UUID businessId, UUID userId);
    
    /**
     * Get stock movement by ID
     */
    StockMovementResponse getMovementById(UUID movementId, UUID businessId);
    
    /**
     * List stock movements with pagination
     */
    List<StockMovementResponse> listMovements(UUID businessId, int page, int size);
    
    /**
     * Get movements for a specific inventory item
     */
    List<StockMovementResponse> getItemMovements(UUID itemId, UUID businessId);
    
    /**
     * Get movements for a specific warehouse
     */
    List<StockMovementResponse> getWarehouseMovements(UUID warehouseId, UUID businessId);
    
    /**
     * Filter movements with advanced criteria
     */
    List<StockMovementResponse> filterMovements(StockMovementFilterRequest filter, UUID businessId);
    
    /**
     * Get movements within a date range
     */
    List<StockMovementResponse> getMovementsByDateRange(UUID businessId, LocalDateTime startDate, LocalDateTime endDate);
    
    /**
     * Count total movements for a business
     */
    long countMovements(UUID businessId);
    
    /**
     * Get recent movements (last N)
     */
    List<StockMovementResponse> getRecentMovements(UUID businessId, int limit);
}

