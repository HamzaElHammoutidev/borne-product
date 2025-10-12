package com.bizsecure.portal.module.inventory.application.service;

import com.bizsecure.portal.module.inventory.application.dto.*;
import com.bizsecure.portal.module.inventory.application.mapper.InventoryTransferMapper;
import com.bizsecure.portal.module.inventory.application.port.in.InventoryTransferUseCase;
import com.bizsecure.portal.module.inventory.application.port.out.*;
import com.bizsecure.portal.module.inventory.domain.entity.*;
import com.bizsecure.portal.module.inventory.domain.event.*;
import com.bizsecure.portal.module.inventory.domain.exception.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Inventory Transfer Application Service
 * Implements transfer use cases with two-phase commit pattern
 */
@Service
@Transactional
@RequiredArgsConstructor
@Slf4j
public class InventoryTransferApplicationService implements InventoryTransferUseCase {
    
    private final InventoryTransferRepositoryPort transferRepository;
    private final StockLevelRepositoryPort stockLevelRepository;
    private final InventoryItemRepositoryPort itemRepository;
    private final WarehouseRepositoryPort warehouseRepository;
    private final StockMovementRepositoryPort movementRepository;
    private final InventoryTransferMapper mapper;
    private final InventoryEventPublisher eventPublisher;
    
    @Override
    public TransferResponse initiateTransfer(InitiateTransferRequest request, UUID businessId, UUID userId) {
        log.info("Initiating transfer for item: {} from warehouse: {} to warehouse: {}", 
                 request.getInventoryItemId(), request.getFromWarehouseId(), request.getToWarehouseId());
        
        // Validate item exists
        itemRepository.findByIdAndBusinessId(request.getInventoryItemId(), businessId)
            .orElseThrow(() -> new InventoryItemNotFoundException(request.getInventoryItemId()));
        
        // Validate both warehouses exist
        warehouseRepository.findByIdAndBusinessId(request.getFromWarehouseId(), businessId)
            .orElseThrow(() -> new WarehouseNotFoundException(request.getFromWarehouseId()));
        
        warehouseRepository.findByIdAndBusinessId(request.getToWarehouseId(), businessId)
            .orElseThrow(() -> new WarehouseNotFoundException(request.getToWarehouseId()));
        
        // Check available stock at source warehouse
        StockLevel sourceStockLevel = stockLevelRepository
            .findByItemAndWarehouse(request.getInventoryItemId(), request.getFromWarehouseId())
            .orElseThrow(() -> new InsufficientStockException(
                "No stock available at source warehouse"
            ));
        
        if (sourceStockLevel.getAvailableQuantity().compareTo(request.getQuantity()) < 0) {
            throw new InsufficientStockException(
                request.getInventoryItemId(),
                request.getFromWarehouseId(),
                request.getQuantity(),
                sourceStockLevel.getAvailableQuantity()
            );
        }
        
        // Create transfer domain entity
        InventoryTransfer transfer = mapper.toDomain(request, businessId, userId);
        
        // Reserve stock at source
        sourceStockLevel.reserveStock(request.getQuantity());
        stockLevelRepository.update(sourceStockLevel);
        
        // Save transfer
        InventoryTransfer savedTransfer = transferRepository.save(transfer);
        
        // Publish event
        InventoryTransferInitiatedEvent event = new InventoryTransferInitiatedEvent(
            savedTransfer.getId(),
            businessId,
            request.getInventoryItemId(),
            request.getFromWarehouseId(),
            request.getToWarehouseId(),
            request.getQuantity(),
            userId
        );
        eventPublisher.publish(event);
        
        log.info("Transfer initiated successfully: {}", savedTransfer.getId());
        return mapper.toResponse(savedTransfer);
    }
    
    @Override
    public TransferResponse completeTransfer(UUID transferId, UUID businessId, UUID userId) {
        log.info("Completing transfer: {}", transferId);
        
        // Find transfer
        InventoryTransfer transfer = transferRepository.findByIdAndBusinessId(transferId, businessId)
            .orElseThrow(() -> new IllegalArgumentException("Transfer not found: " + transferId));
        
        if (!transfer.canBeCompleted()) {
            throw new IllegalStateException("Transfer cannot be completed. Current status: " + transfer.getStatus());
        }
        
        // Get stock levels
        StockLevel sourceLevel = stockLevelRepository
            .findByItemAndWarehouse(transfer.getInventoryItemId(), transfer.getFromWarehouseId())
            .orElseThrow(() -> new IllegalStateException("Source stock level not found"));
        
        StockLevel destLevel = stockLevelRepository
            .findByItemAndWarehouse(transfer.getInventoryItemId(), transfer.getToWarehouseId())
            .orElseGet(() -> {
                StockLevel newLevel = new StockLevel(transfer.getInventoryItemId(), 
                                                     transfer.getToWarehouseId(), businessId);
                return stockLevelRepository.save(newLevel);
            });
        
        // Complete transfer: release reservation and fulfill
        sourceLevel.fulfillReserved(transfer.getQuantity());
        destLevel.adjustQuantity(transfer.getQuantity());
        
        // Update stock levels
        stockLevelRepository.update(sourceLevel);
        stockLevelRepository.update(destLevel);
        
        // Record stock movements
        StockMovement outMovement = new StockMovement(
            transfer.getInventoryItemId(),
            transfer.getFromWarehouseId(),
            businessId,
            StockMovement.MovementType.TRANSFER_OUT,
            transfer.getQuantity().negate(),
            userId
        );
        outMovement.addReference("TRANSFER-" + transferId);
        movementRepository.save(outMovement);
        
        StockMovement inMovement = new StockMovement(
            transfer.getInventoryItemId(),
            transfer.getToWarehouseId(),
            businessId,
            StockMovement.MovementType.TRANSFER_IN,
            transfer.getQuantity(),
            userId
        );
        inMovement.addReference("TRANSFER-" + transferId);
        movementRepository.save(inMovement);
        
        // Complete transfer
        transfer.complete(userId);
        InventoryTransfer completedTransfer = transferRepository.update(transfer);
        
        // Publish event
        InventoryTransferCompletedEvent event = new InventoryTransferCompletedEvent(
            transferId,
            businessId,
            transfer.getInventoryItemId(),
            transfer.getFromWarehouseId(),
            transfer.getToWarehouseId(),
            transfer.getQuantity(),
            userId
        );
        eventPublisher.publish(event);
        
        log.info("Transfer completed successfully: {}", transferId);
        return mapper.toResponse(completedTransfer);
    }
    
    @Override
    public TransferResponse cancelTransfer(UUID transferId, String reason, UUID businessId, UUID userId) {
        log.info("Cancelling transfer: {} with reason: {}", transferId, reason);
        
        // Find transfer
        InventoryTransfer transfer = transferRepository.findByIdAndBusinessId(transferId, businessId)
            .orElseThrow(() -> new IllegalArgumentException("Transfer not found: " + transferId));
        
        if (!transfer.canBeCancelled()) {
            throw new IllegalStateException("Transfer cannot be cancelled. Current status: " + transfer.getStatus());
        }
        
        // Release reserved stock at source
        StockLevel sourceLevel = stockLevelRepository
            .findByItemAndWarehouse(transfer.getInventoryItemId(), transfer.getFromWarehouseId())
            .orElseThrow(() -> new IllegalStateException("Source stock level not found"));
        
        sourceLevel.releaseReserved(transfer.getQuantity());
        stockLevelRepository.update(sourceLevel);
        
        // Cancel transfer
        transfer.cancel(userId, reason);
        InventoryTransfer cancelledTransfer = transferRepository.update(transfer);
        
        log.info("Transfer cancelled successfully: {}", transferId);
        return mapper.toResponse(cancelledTransfer);
    }
    
    @Override
    @Transactional(readOnly = true)
    public TransferResponse getTransferById(UUID transferId, UUID businessId) {
        log.debug("Fetching transfer: {}", transferId);
        
        InventoryTransfer transfer = transferRepository.findByIdAndBusinessId(transferId, businessId)
            .orElseThrow(() -> new IllegalArgumentException("Transfer not found: " + transferId));
        
        return mapper.toResponse(transfer);
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<TransferResponse> listTransfers(UUID businessId) {
        log.debug("Listing all transfers for business: {}", businessId);
        
        List<InventoryTransfer> transfers = transferRepository.findByBusinessId(businessId);
        
        return transfers.stream()
            .map(mapper::toResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<TransferResponse> listTransfersByStatus(UUID businessId, String status) {
        log.debug("Listing transfers for business: {} with status: {}", businessId, status);
        
        InventoryTransfer.TransferStatus transferStatus = InventoryTransfer.TransferStatus.valueOf(status);
        List<InventoryTransfer> transfers = transferRepository.findByBusinessIdAndStatus(businessId, transferStatus);
        
        return transfers.stream()
            .map(mapper::toResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<TransferResponse> getPendingTransfers(UUID businessId) {
        log.debug("Fetching pending transfers for business: {}", businessId);
        
        List<InventoryTransfer> transfers = transferRepository.findPendingTransfers(businessId);
        
        return transfers.stream()
            .map(mapper::toResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public TransferTrackingResponse trackTransfer(UUID transferId, UUID businessId) {
        log.debug("Tracking transfer: {}", transferId);
        
        InventoryTransfer transfer = transferRepository.findByIdAndBusinessId(transferId, businessId)
            .orElseThrow(() -> new IllegalArgumentException("Transfer not found: " + transferId));
        
        return mapper.toTrackingResponse(transfer);
    }
}

