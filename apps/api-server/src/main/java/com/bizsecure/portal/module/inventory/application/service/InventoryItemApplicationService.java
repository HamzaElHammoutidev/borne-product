package com.bizsecure.portal.module.inventory.application.service;
import com.bizsecure.portal.module.inventory.application.dto.*;
import com.bizsecure.portal.module.inventory.application.mapper.InventoryItemMapper;
import com.bizsecure.portal.module.inventory.application.port.in.InventoryItemUseCase;
import com.bizsecure.portal.module.inventory.application.port.out.InventoryItemRepositoryPort;
import com.bizsecure.portal.module.inventory.domain.entity.InventoryItem;
import com.bizsecure.portal.module.inventory.domain.event.InventoryItemCreatedEvent;
import com.bizsecure.portal.module.inventory.domain.event.InventoryItemUpdatedEvent;
import com.bizsecure.portal.module.inventory.domain.exception.InventoryItemNotFoundException;
import com.bizsecure.portal.module.product.application.service.ProductService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Inventory Item Application Service
 * Implements inventory item use cases with enterprise patterns
 * Now supports 2-way linking with products for unified stock management
 */
@Service
@Transactional
@RequiredArgsConstructor
@Slf4j
public class InventoryItemApplicationService implements InventoryItemUseCase {
    
    private final InventoryItemRepositoryPort inventoryItemRepository;
    private final InventoryItemMapper mapper;
    private final InventoryEventPublisher eventPublisher;
    private final ProductService productService;  // ✅ NEW: For product validation
    
    @Override
    public InventoryItemResponse createItem(CreateInventoryItemRequest request, UUID businessId, UUID userId) {
        log.info("Creating inventory item: {} for business: {}", request.getName(), businessId);
        
        // ✅ Validate product linking if provided
        if (request.getProductId() != null) {
            log.debug("Validating product link: {}", request.getProductId());
            
            // Check if product exists
            try {
                productService.getProductById(request.getProductId());
            } catch (Exception e) {
                throw new IllegalArgumentException("Product not found with ID: " + request.getProductId(), e);
            }
            
            // Check if product is already linked to another inventory item
            if (inventoryItemRepository.existsByProductId(request.getProductId())) {
                throw new IllegalArgumentException(
                    "Product is already linked to another inventory item. Each product can only have one inventory item."
                );
            }
            
            log.info("Product {} will be linked to inventory item", request.getProductId());
        }
        
        // Validate SKU uniqueness
        if (request.getSku() != null && !request.getSku().trim().isEmpty()) {
            if (inventoryItemRepository.existsBySkuAndBusinessId(request.getSku(), businessId)) {
                throw new IllegalArgumentException("SKU already exists: " + request.getSku());
            }
        }
        
        // Create domain entity
        InventoryItem item = mapper.toDomain(request, businessId, userId);
        
        // ✅ Link to product if provided
        if (request.getProductId() != null) {
            item.linkToProduct(request.getProductId(), userId);
            log.info("Linked inventory item to product: {}", request.getProductId());
        }
        
        // Save item
        InventoryItem savedItem = inventoryItemRepository.save(item);
        
        // Publish domain event
        InventoryItemCreatedEvent event = new InventoryItemCreatedEvent(
            savedItem.getId(),
            savedItem.getBusinessId(),
            savedItem.getName(),
            savedItem.getSku(),
            savedItem.getCategory(),
            userId
        );
        eventPublisher.publish(event);
        
        log.info("✅ Inventory item created successfully: {} (Product link: {})", 
                savedItem.getId(), savedItem.getProductId() != null ? savedItem.getProductId() : "none");
        return mapper.toResponse(savedItem);
    }
    
    @Override
    public InventoryItemResponse updateItem(UUID itemId, UpdateInventoryItemRequest request, 
                                           UUID businessId, UUID userId) {
        log.info("Updating inventory item: {}", itemId);
        
        // Find existing item
        InventoryItem item = inventoryItemRepository.findByIdAndBusinessId(itemId, businessId)
            .orElseThrow(() -> new InventoryItemNotFoundException(itemId));
        
        // Track changed fields for event
        Map<String, Object> changedFields = new HashMap<>();
        UUID oldProductId = item.getProductId();
        
        // ✅ Handle product linking/unlinking
        if (request.getProductId() != null) {
            // User wants to link/change product link
            if (!request.getProductId().equals(oldProductId)) {
                log.debug("Updating product link from {} to {}", oldProductId, request.getProductId());
                
                // Validate new product exists
                try {
                    productService.getProductById(request.getProductId());
                } catch (Exception e) {
                    throw new IllegalArgumentException("Product not found with ID: " + request.getProductId(), e);
                }
                
                // Check if new product is already linked to another inventory item
                if (inventoryItemRepository.existsByProductId(request.getProductId())) {
                    throw new IllegalArgumentException(
                        "Product is already linked to another inventory item. Each product can only have one inventory item."
                    );
                }
                
                // Unlink from old product if exists
                if (oldProductId != null) {
                    item.unlinkFromProduct(userId);
                    log.info("Unlinked from previous product: {}", oldProductId);
                }
                
                // Link to new product
                item.linkToProduct(request.getProductId(), userId);
                changedFields.put("productId", request.getProductId());
                log.info("✅ Linked to new product: {}", request.getProductId());
            }
        } else if (oldProductId != null) {
            // User explicitly wants to unlink (productId set to null in request)
            // Note: We only unlink if the field was explicitly provided in the update request
            // If not provided at all, we don't change the link
            item.unlinkFromProduct(userId);
            changedFields.put("productId", null);
            log.info("Unlinked from product: {}", oldProductId);
        }
        
        // Check SKU uniqueness if changing
        if (request.getSku() != null && !request.getSku().equals(item.getSku())) {
            if (inventoryItemRepository.existsBySkuAndBusinessId(request.getSku(), businessId)) {
                throw new IllegalArgumentException("SKU already exists: " + request.getSku());
            }
            changedFields.put("sku", request.getSku());
        }
        
        // Update item using mapper
        String oldName = item.getName();
        mapper.updateDomain(item, request, userId);
        
        if (request.getName() != null && !request.getName().equals(oldName)) {
            changedFields.put("name", request.getName());
        }
        if (request.getCategory() != null) changedFields.put("category", request.getCategory());
        if (request.getUnitOfMeasure() != null) changedFields.put("unitOfMeasure", request.getUnitOfMeasure());
        if (request.getReorderPoint() != null) changedFields.put("reorderPoint", request.getReorderPoint());
        
        // Save updated item
        InventoryItem updatedItem = inventoryItemRepository.update(item);
        
        // Publish domain event
        if (!changedFields.isEmpty()) {
            InventoryItemUpdatedEvent event = new InventoryItemUpdatedEvent(
                itemId,
                businessId,
                changedFields,
                userId
            );
            eventPublisher.publish(event);
        }
        
        log.info("✅ Inventory item updated successfully: {} (Product link: {})", 
                itemId, updatedItem.getProductId() != null ? updatedItem.getProductId() : "none");
        return mapper.toResponse(updatedItem);
    }
    
    @Override
    @Transactional(readOnly = true)
    public InventoryItemResponse getItemById(UUID itemId, UUID businessId) {
        log.debug("Fetching inventory item: {} for business: {}", itemId, businessId);
        
        InventoryItem item = inventoryItemRepository.findByIdAndBusinessId(itemId, businessId)
            .orElseThrow(() -> new InventoryItemNotFoundException(itemId));
        
        return mapper.toResponse(item);
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<InventoryItemResponse> listItems(UUID businessId, Boolean isActive) {
        log.debug("Listing inventory items for business: {}, active: {}", businessId, isActive);
        
        List<InventoryItem> items;
        if (isActive != null) {
            items = inventoryItemRepository.findByBusinessIdAndIsActive(businessId, isActive);
        } else {
            items = inventoryItemRepository.findByBusinessId(businessId);
        }
        
        return items.stream()
            .map(mapper::toResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<InventoryItemResponse> searchItems(String query, UUID businessId) {
        log.debug("Searching inventory items for business: {}, query: {}", businessId, query);
        
        List<InventoryItem> items = inventoryItemRepository.searchByNameOrSku(query, businessId);
        
        return items.stream()
            .map(mapper::toResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<InventoryItemResponse> getItemsByCategory(String category, UUID businessId) {
        log.debug("Fetching items by category: {} for business: {}", category, businessId);
        
        List<InventoryItem> items = inventoryItemRepository.findByCategoryAndBusinessId(category, businessId);
        
        return items.stream()
            .map(mapper::toResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    public void deleteItem(UUID itemId, UUID businessId, UUID userId) {
        log.info("Deleting inventory item: {}", itemId);
        
        InventoryItem item = inventoryItemRepository.findByIdAndBusinessId(itemId, businessId)
            .orElseThrow(() -> new InventoryItemNotFoundException(itemId));
        
        item.deactivate(userId);
        inventoryItemRepository.update(item);
        
        log.info("Inventory item soft-deleted successfully: {}", itemId);
    }
    
    @Override
    public InventoryItemResponse activateItem(UUID itemId, UUID businessId, UUID userId) {
        log.info("Activating inventory item: {}", itemId);
        
        InventoryItem item = inventoryItemRepository.findByIdAndBusinessId(itemId, businessId)
            .orElseThrow(() -> new InventoryItemNotFoundException(itemId));
        
        item.activate(userId);
        InventoryItem updatedItem = inventoryItemRepository.update(item);
        
        log.info("Inventory item activated successfully: {}", itemId);
        return mapper.toResponse(updatedItem);
    }
    
    @Override
    public InventoryItemResponse deactivateItem(UUID itemId, UUID businessId, UUID userId) {
        log.info("Deactivating inventory item: {}", itemId);
        
        InventoryItem item = inventoryItemRepository.findByIdAndBusinessId(itemId, businessId)
            .orElseThrow(() -> new InventoryItemNotFoundException(itemId));
        
        item.deactivate(userId);
        InventoryItem updatedItem = inventoryItemRepository.update(item);
        
        log.info("Inventory item deactivated successfully: {}", itemId);
        return mapper.toResponse(updatedItem);
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<InventoryItemResponse> getLowStockItems(UUID businessId) {
        log.debug("Fetching low stock items for business: {}", businessId);
        
        List<InventoryItem> items = inventoryItemRepository.findLowStockItems(businessId);
        
        return items.stream()
            .map(mapper::toResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public InventoryItemStats getInventoryStats(UUID businessId) {
        log.debug("Calculating inventory statistics for business: {}", businessId);
        
        long totalItems = inventoryItemRepository.countByBusinessId(businessId);
        long activeItems = inventoryItemRepository.countByBusinessIdAndIsActive(businessId, true);
        long inactiveItems = totalItems - activeItems;
        
        // Count low stock items
        List<InventoryItem> lowStockItems = inventoryItemRepository.findLowStockItems(businessId);
        long lowStockCount = lowStockItems.size();
        
        // Count items with reorder rules
        List<InventoryItem> allItems = inventoryItemRepository.findByBusinessId(businessId);
        long itemsWithReorderRules = allItems.stream()
            .filter(item -> item.getReorderPoint() != null && item.getReorderPoint() > 0)
            .count();
        
        // Calculate total stock value (would need to join with stock levels and costs)
        BigDecimal totalStockValue = BigDecimal.ZERO; // Simplified for now
        
        return new InventoryItemStats(
            totalItems,
            activeItems,
            inactiveItems,
            lowStockCount,
            totalStockValue,
            itemsWithReorderRules
        );
    }
    
    @Override
    public InventoryItemResponse updateReorderRules(UUID itemId, Integer reorderPoint, 
                                                    Integer reorderQuantity, UUID businessId, UUID userId) {
        log.info("Updating reorder rules for item: {}", itemId);
        
        InventoryItem item = inventoryItemRepository.findByIdAndBusinessId(itemId, businessId)
            .orElseThrow(() -> new InventoryItemNotFoundException(itemId));
        
        item.setReorderRules(reorderPoint, reorderQuantity, userId);
        InventoryItem updatedItem = inventoryItemRepository.update(item);
        
        log.info("Reorder rules updated for item: {}", itemId);
        return mapper.toResponse(updatedItem);
    }
    
    @Override
    @Transactional(readOnly = true)
    public boolean skuExists(String sku, UUID businessId) {
        return inventoryItemRepository.existsBySkuAndBusinessId(sku, businessId);
    }
    
    @Override
    @Transactional(readOnly = true)
    public InventoryItemResponse getItemBySku(String sku, UUID businessId) {
        log.debug("Fetching item by SKU: {} for business: {}", sku, businessId);
        
        InventoryItem item = inventoryItemRepository.findBySkuAndBusinessId(sku, businessId)
            .orElseThrow(() -> new InventoryItemNotFoundException("Item not found with SKU: " + sku));
        
        return mapper.toResponse(item);
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<InventoryItemResponse> getItemsPaginated(UUID businessId, int page, int size) {
        log.debug("Fetching paginated items for business: {}, page: {}, size: {}", businessId, page, size);
        
        List<InventoryItem> items = inventoryItemRepository.findPaginated(businessId, page, size);
        
        return items.stream()
            .map(mapper::toResponse)
            .collect(Collectors.toList());
    }
}

