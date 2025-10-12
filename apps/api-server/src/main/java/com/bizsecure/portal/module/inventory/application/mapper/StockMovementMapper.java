package com.bizsecure.portal.module.inventory.application.mapper;

import com.bizsecure.portal.module.inventory.domain.entity.StockMovement;
import com.bizsecure.portal.module.inventory.application.dto.*;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Mapper for StockMovement domain entity and DTOs
 */
@Component
public class StockMovementMapper {
    
    /**
     * Map RecordStockMovementRequest to StockMovement domain entity
     */
    public StockMovement toDomain(RecordStockMovementRequest request, UUID businessId, UUID userId) {
        StockMovement movement = new StockMovement(
            request.getInventoryItemId(),
            request.getWarehouseId(),
            businessId,
            request.getMovementType(),
            request.getQuantity(),
            userId
        );
        
        if (request.getUnitCost() != null) {
            movement.setUnitCost(request.getUnitCost());
        }
        
        if (request.getReference() != null) {
            movement.addReference(request.getReference());
        }
        
        if (request.getNotes() != null) {
            movement.addNotes(request.getNotes());
        }
        
        return movement;
    }
    
    /**
     * Map StockMovement domain entity to StockMovementResponse
     */
    public StockMovementResponse toResponse(StockMovement movement) {
        StockMovementResponse response = new StockMovementResponse();
        response.setId(movement.getId());
        response.setBusinessId(movement.getBusinessId());
        response.setInventoryItemId(movement.getInventoryItemId());
        response.setWarehouseId(movement.getWarehouseId());
        response.setMovementType(movement.getMovementType());
        response.setQuantity(movement.getQuantity());
        response.setPreviousQuantity(movement.getPreviousQuantity());
        response.setNewQuantity(movement.getNewQuantity());
        response.setUnitCost(movement.getUnitCost());
        response.setReference(movement.getReference());
        response.setNotes(movement.getNotes());
        response.setMovedBy(movement.getMovedBy());
        response.setMovementDate(movement.getMovementDate());
        response.setCreatedAt(movement.getCreatedAt());
        response.setUpdatedAt(movement.getUpdatedAt());
        return response;
    }
}

