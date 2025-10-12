package com.bizsecure.portal.module.inventory.application.mapper;

import com.bizsecure.portal.module.inventory.domain.entity.InventoryItem;
import com.bizsecure.portal.module.inventory.application.dto.*;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Mapper for InventoryItem domain entity and DTOs
 */
@Component
public class InventoryItemMapper {
    
    /**
     * Map CreateInventoryItemRequest to InventoryItem domain entity
     */
    public InventoryItem toDomain(CreateInventoryItemRequest request, UUID businessId, UUID userId) {
        InventoryItem item = new InventoryItem(
            request.getName(),
            businessId,
            request.getUnitOfMeasure(),
            userId
        );
        
        if (request.getSku() != null && !request.getSku().trim().isEmpty()) {
            item.setSku(request.getSku().trim().toUpperCase());
        }
        
        if (request.getDescription() != null) {
            item.setDescription(request.getDescription());
        }
        
        if (request.getCategory() != null) {
            item.setCategory(request.getCategory());
        }
        
        if (request.getReorderPoint() != null || request.getReorderQuantity() != null) {
            item.setReorderPoint(request.getReorderPoint() != null ? request.getReorderPoint() : 0);
            item.setReorderQuantity(request.getReorderQuantity() != null ? request.getReorderQuantity() : 0);
        }
        
        return item;
    }
    
    /**
     * Map InventoryItem domain entity to InventoryItemResponse
     */
    public InventoryItemResponse toResponse(InventoryItem item) {
        InventoryItemResponse response = new InventoryItemResponse();
        response.setId(item.getId());
        response.setBusinessId(item.getBusinessId());
        response.setName(item.getName());
        response.setSku(item.getSku());
        response.setDescription(item.getDescription());
        response.setCategory(item.getCategory());
        response.setUnitOfMeasure(item.getUnitOfMeasure());
        response.setReorderPoint(item.getReorderPoint());
        response.setReorderQuantity(item.getReorderQuantity());
        response.setIsActive(item.getIsActive());
        response.setCreatedBy(item.getCreatedBy());
        response.setUpdatedBy(item.getUpdatedBy());
        response.setCreatedAt(item.getCreatedAt());
        response.setUpdatedAt(item.getUpdatedAt());
        return response;
    }
    
    /**
     * Update domain entity from UpdateInventoryItemRequest
     */
    public void updateDomain(InventoryItem item, UpdateInventoryItemRequest request, UUID userId) {
        item.updateItemInfo(
            request.getName(),
            request.getDescription(),
            request.getCategory(),
            request.getSku() != null ? request.getSku().toUpperCase() : null,
            userId
        );
        
        if (request.getUnitOfMeasure() != null) {
            item.changeUnitOfMeasure(request.getUnitOfMeasure(), userId);
        }
        
        if (request.getReorderPoint() != null || request.getReorderQuantity() != null) {
            item.setReorderRules(request.getReorderPoint(), request.getReorderQuantity(), userId);
        }
    }
}

