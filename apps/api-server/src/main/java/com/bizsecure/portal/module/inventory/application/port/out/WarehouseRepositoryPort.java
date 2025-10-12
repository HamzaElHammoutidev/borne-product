package com.bizsecure.portal.module.inventory.application.port.out;

import com.bizsecure.portal.module.inventory.domain.entity.WarehouseLocation;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Repository Port for Warehouse Location persistence
 * Defines the contract for warehouse data access
 */
public interface WarehouseRepositoryPort {
    
    /**
     * Save a new warehouse location
     */
    WarehouseLocation save(WarehouseLocation warehouse);
    
    /**
     * Update an existing warehouse location
     */
    WarehouseLocation update(WarehouseLocation warehouse);
    
    /**
     * Find warehouse by ID
     */
    Optional<WarehouseLocation> findById(UUID id);
    
    /**
     * Find warehouse by ID and business ID (multi-tenant)
     */
    Optional<WarehouseLocation> findByIdAndBusinessId(UUID id, UUID businessId);
    
    /**
     * Find warehouse by code and business ID
     */
    Optional<WarehouseLocation> findByCodeAndBusinessId(String code, UUID businessId);
    
    /**
     * Find primary warehouse for a business
     */
    Optional<WarehouseLocation> findPrimaryWarehouse(UUID businessId);
    
    /**
     * Find all warehouses for a business
     */
    List<WarehouseLocation> findByBusinessId(UUID businessId);
    
    /**
     * Find active warehouses for a business
     */
    List<WarehouseLocation> findByBusinessIdAndIsActive(UUID businessId, Boolean isActive);
    
    /**
     * Delete warehouse
     */
    void delete(UUID id);
    
    /**
     * Check if warehouse code exists for business
     */
    boolean existsByCodeAndBusinessId(String code, UUID businessId);
    
    /**
     * Count warehouses for a business
     */
    long countByBusinessId(UUID businessId);
}

