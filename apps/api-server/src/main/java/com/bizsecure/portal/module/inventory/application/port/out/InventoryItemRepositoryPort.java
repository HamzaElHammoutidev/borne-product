package com.bizsecure.portal.module.inventory.application.port.out;

import com.bizsecure.portal.module.inventory.domain.entity.InventoryItem;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Repository Port for Inventory Item persistence
 * Defines the contract for inventory item data access
 */
public interface InventoryItemRepositoryPort {
    
    /**
     * Save a new inventory item
     */
    InventoryItem save(InventoryItem item);
    
    /**
     * Update an existing inventory item
     */
    InventoryItem update(InventoryItem item);
    
    /**
     * Find inventory item by ID
     */
    Optional<InventoryItem> findById(UUID id);
    
    /**
     * Find inventory item by ID and business ID (multi-tenant)
     */
    Optional<InventoryItem> findByIdAndBusinessId(UUID id, UUID businessId);
    
    /**
     * Find inventory item by SKU and business ID
     */
    Optional<InventoryItem> findBySkuAndBusinessId(String sku, UUID businessId);
    
    /**
     * Find all inventory items for a business
     */
    List<InventoryItem> findByBusinessId(UUID businessId);
    
    /**
     * Find active inventory items for a business
     */
    List<InventoryItem> findByBusinessIdAndIsActive(UUID businessId, Boolean isActive);
    
    /**
     * Search inventory items by name or SKU
     */
    List<InventoryItem> searchByNameOrSku(String query, UUID businessId);
    
    /**
     * Find inventory items by category
     */
    List<InventoryItem> findByCategoryAndBusinessId(String category, UUID businessId);
    
    /**
     * Find low stock items (with reorder point set and stock below threshold)
     */
    List<InventoryItem> findLowStockItems(UUID businessId);
    
    /**
     * Find items paginated
     */
    List<InventoryItem> findPaginated(UUID businessId, int page, int size);
    
    /**
     * Count total items for a business
     */
    long countByBusinessId(UUID businessId);
    
    /**
     * Count active items for a business
     */
    long countByBusinessIdAndIsActive(UUID businessId, Boolean isActive);
    
    /**
     * Delete inventory item
     */
    void delete(UUID id);
    
    /**
     * Check if SKU exists
     */
    boolean existsBySkuAndBusinessId(String sku, UUID businessId);
    
    // ✅ Product linking methods
    
    /**
     * Find inventory item by product ID
     */
    Optional<InventoryItem> findByProductId(UUID productId);
    
    /**
     * Find inventory item by product ID and business ID
     */
    Optional<InventoryItem> findByProductIdAndBusinessId(UUID productId, UUID businessId);
    
    /**
     * Check if product is already linked to an inventory item
     */
    boolean existsByProductId(UUID productId);
    
    /**
     * Find all inventory items with product links for a business
     */
    List<InventoryItem> findByBusinessIdAndProductIdIsNotNull(UUID businessId);
    
    /**
     * Find all inventory items that have product links
     */
    List<InventoryItem> findAllWithProducts();
}

