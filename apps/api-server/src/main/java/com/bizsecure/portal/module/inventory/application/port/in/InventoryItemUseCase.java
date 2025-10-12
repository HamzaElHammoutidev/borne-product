package com.bizsecure.portal.module.inventory.application.port.in;

import com.bizsecure.portal.module.inventory.application.dto.CreateInventoryItemRequest;
import com.bizsecure.portal.module.inventory.application.dto.UpdateInventoryItemRequest;
import com.bizsecure.portal.module.inventory.application.dto.InventoryItemResponse;
import com.bizsecure.portal.module.inventory.application.dto.InventoryItemStats;

import java.util.List;
import java.util.UUID;

/**
 * Use Case Interface for Inventory Item Operations
 * Defines all operations that can be performed on inventory items
 */
public interface InventoryItemUseCase {
    
    /**
     * Create a new inventory item
     */
    InventoryItemResponse createItem(CreateInventoryItemRequest request, UUID businessId, UUID userId);
    
    /**
     * Update an existing inventory item
     */
    InventoryItemResponse updateItem(UUID itemId, UpdateInventoryItemRequest request, UUID businessId, UUID userId);
    
    /**
     * Get inventory item by ID
     */
    InventoryItemResponse getItemById(UUID itemId, UUID businessId);
    
    /**
     * List all inventory items for a business
     */
    List<InventoryItemResponse> listItems(UUID businessId, Boolean isActive);
    
    /**
     * Search inventory items by name or SKU
     */
    List<InventoryItemResponse> searchItems(String query, UUID businessId);
    
    /**
     * Get items by category
     */
    List<InventoryItemResponse> getItemsByCategory(String category, UUID businessId);
    
    /**
     * Delete (soft delete) an inventory item
     */
    void deleteItem(UUID itemId, UUID businessId, UUID userId);
    
    /**
     * Activate an inventory item
     */
    InventoryItemResponse activateItem(UUID itemId, UUID businessId, UUID userId);
    
    /**
     * Deactivate an inventory item
     */
    InventoryItemResponse deactivateItem(UUID itemId, UUID businessId, UUID userId);
    
    /**
     * Get low stock items (below reorder point)
     */
    List<InventoryItemResponse> getLowStockItems(UUID businessId);
    
    /**
     * Get inventory statistics
     */
    InventoryItemStats getInventoryStats(UUID businessId);
    
    /**
     * Update reorder rules for an item
     */
    InventoryItemResponse updateReorderRules(UUID itemId, Integer reorderPoint, 
                                             Integer reorderQuantity, UUID businessId, UUID userId);
    
    /**
     * Check if SKU exists for business
     */
    boolean skuExists(String sku, UUID businessId);
    
    /**
     * Get item by SKU
     */
    InventoryItemResponse getItemBySku(String sku, UUID businessId);
    
    /**
     * Get items paginated
     */
    List<InventoryItemResponse> getItemsPaginated(UUID businessId, int page, int size);
}

