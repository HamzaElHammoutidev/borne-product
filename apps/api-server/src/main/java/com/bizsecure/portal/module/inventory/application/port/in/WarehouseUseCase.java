package com.bizsecure.portal.module.inventory.application.port.in;

import com.bizsecure.portal.module.inventory.application.dto.CreateWarehouseRequest;
import com.bizsecure.portal.module.inventory.application.dto.UpdateWarehouseRequest;
import com.bizsecure.portal.module.inventory.application.dto.WarehouseResponse;
import com.bizsecure.portal.module.inventory.application.dto.WarehouseStockSummary;
import com.bizsecure.portal.module.inventory.application.dto.StockLevelResponse;

import java.util.List;
import java.util.UUID;

/**
 * Use Case Interface for Warehouse Operations
 * Defines all operations that can be performed on warehouse locations
 */
public interface WarehouseUseCase {
    
    /**
     * Create a new warehouse location
     */
    WarehouseResponse createWarehouse(CreateWarehouseRequest request, UUID businessId);
    
    /**
     * Update an existing warehouse
     */
    WarehouseResponse updateWarehouse(UUID warehouseId, UpdateWarehouseRequest request, UUID businessId);
    
    /**
     * Get warehouse by ID
     */
    WarehouseResponse getWarehouseById(UUID warehouseId, UUID businessId);
    
    /**
     * List all warehouses for a business
     */
    List<WarehouseResponse> listWarehouses(UUID businessId, Boolean isActive);
    
    /**
     * Delete (soft delete) a warehouse
     */
    void deleteWarehouse(UUID warehouseId, UUID businessId);
    
    /**
     * Set a warehouse as primary
     */
    WarehouseResponse setPrimaryWarehouse(UUID warehouseId, UUID businessId);
    
    /**
     * Get stock levels for a specific warehouse
     */
    List<StockLevelResponse> getWarehouseStockLevels(UUID warehouseId, UUID businessId);
    
    /**
     * Get stock summary for a warehouse
     */
    WarehouseStockSummary getWarehouseStockSummary(UUID warehouseId, UUID businessId);
    
    /**
     * Assign manager to warehouse
     */
    WarehouseResponse assignManager(UUID warehouseId, UUID managerId, UUID businessId);
    
    /**
     * Remove manager from warehouse
     */
    WarehouseResponse removeManager(UUID warehouseId, UUID businessId);
    
    /**
     * Count warehouses for a business
     */
    long countWarehouses(UUID businessId);
}

