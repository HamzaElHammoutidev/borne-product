package com.bizsecure.portal.module.inventory.application.mapper;

import com.bizsecure.portal.module.inventory.domain.entity.InventoryTransfer;
import com.bizsecure.portal.module.inventory.application.dto.*;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Mapper for InventoryTransfer domain entity and DTOs
 */
@Component
public class InventoryTransferMapper {
    
    /**
     * Map InitiateTransferRequest to InventoryTransfer domain entity
     */
    public InventoryTransfer toDomain(InitiateTransferRequest request, UUID businessId, UUID userId) {
        InventoryTransfer transfer = new InventoryTransfer(
            request.getInventoryItemId(),
            request.getFromWarehouseId(),
            request.getToWarehouseId(),
            request.getQuantity(),
            businessId,
            userId
        );
        
        if (request.getReference() != null) {
            transfer.addReference(request.getReference());
        }
        
        if (request.getNotes() != null) {
            transfer.addNotes(request.getNotes());
        }
        
        return transfer;
    }
    
    /**
     * Map InventoryTransfer domain entity to TransferResponse
     */
    public TransferResponse toResponse(InventoryTransfer transfer) {
        TransferResponse response = new TransferResponse();
        response.setId(transfer.getId());
        response.setBusinessId(transfer.getBusinessId());
        response.setInventoryItemId(transfer.getInventoryItemId());
        response.setFromWarehouseId(transfer.getFromWarehouseId());
        response.setToWarehouseId(transfer.getToWarehouseId());
        response.setQuantity(transfer.getQuantity());
        response.setStatus(transfer.getStatus());
        response.setReference(transfer.getReference());
        response.setNotes(transfer.getNotes());
        response.setInitiatedBy(transfer.getInitiatedBy());
        response.setInitiatedAt(transfer.getInitiatedAt());
        response.setCompletedBy(transfer.getCompletedBy());
        response.setCompletedAt(transfer.getCompletedAt());
        response.setCancelledBy(transfer.getCancelledBy());
        response.setCancelledAt(transfer.getCancelledAt());
        response.setCancellationReason(transfer.getCancellationReason());
        response.setCreatedAt(transfer.getCreatedAt());
        response.setUpdatedAt(transfer.getUpdatedAt());
        return response;
    }
    
    /**
     * Map InventoryTransfer domain entity to TransferTrackingResponse
     */
    public TransferTrackingResponse toTrackingResponse(InventoryTransfer transfer) {
        TransferTrackingResponse response = new TransferTrackingResponse();
        response.setId(transfer.getId());
        response.setBusinessId(transfer.getBusinessId());
        response.setInventoryItemId(transfer.getInventoryItemId());
        response.setFromWarehouseId(transfer.getFromWarehouseId());
        response.setToWarehouseId(transfer.getToWarehouseId());
        response.setQuantity(transfer.getQuantity());
        response.setStatus(transfer.getStatus());
        response.setReference(transfer.getReference());
        response.setInitiatedAt(transfer.getInitiatedAt());
        response.setCompletedAt(transfer.getCompletedAt());
        response.setCancelledAt(transfer.getCancelledAt());
        response.setCancellationReason(transfer.getCancellationReason());
        response.setTransferDurationMinutes(transfer.getTransferDurationMinutes());
        response.setTransferAgeHours(transfer.getTransferAgeHours());
        return response;
    }
}

