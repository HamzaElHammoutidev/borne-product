package com.bizsecure.portal.module.inventory.application.service;

import com.bizsecure.portal.module.inventory.application.dto.*;
import com.bizsecure.portal.module.inventory.application.mapper.StockMovementMapper;
import com.bizsecure.portal.module.inventory.application.port.in.StockMovementUseCase;
import com.bizsecure.portal.module.inventory.application.port.out.*;
import com.bizsecure.portal.module.inventory.domain.entity.*;
import com.bizsecure.portal.module.inventory.domain.event.StockMovementRecordedEvent;
import com.bizsecure.portal.module.inventory.domain.event.StockLevelAdjustedEvent;
import com.bizsecure.portal.module.inventory.domain.exception.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Stock Movement Application Service
 * Implements stock movement use cases with idempotent operations
 */
@Service
@Transactional
@RequiredArgsConstructor
@Slf4j
public class StockMovementApplicationService implements StockMovementUseCase {
    
    private final StockMovementRepositoryPort movementRepository;
    private final StockLevelRepositoryPort stockLevelRepository;
    private final InventoryItemRepositoryPort itemRepository;
    private final WarehouseRepositoryPort warehouseRepository;
    private final StockMovementMapper mapper;
    private final InventoryEventPublisher eventPublisher;
    
    @Override
    public StockMovementResponse recordMovement(RecordStockMovementRequest request, UUID businessId, UUID userId) {
        log.info("Recording stock movement for item: {}, warehouse: {}, type: {}", 
                 request.getInventoryItemId(), request.getWarehouseId(), request.getMovementType());
        
        // Validate item exists
        itemRepository.findByIdAndBusinessId(request.getInventoryItemId(), businessId)
            .orElseThrow(() -> new InventoryItemNotFoundException(request.getInventoryItemId()));
        
        // Validate warehouse exists
        warehouseRepository.findByIdAndBusinessId(request.getWarehouseId(), businessId)
            .orElseThrow(() -> new WarehouseNotFoundException(request.getWarehouseId()));
        
        // Get or create stock level
        StockLevel stockLevel = stockLevelRepository
            .findByItemAndWarehouse(request.getInventoryItemId(), request.getWarehouseId())
            .orElseGet(() -> {
                StockLevel newLevel = new StockLevel(request.getInventoryItemId(), 
                                                     request.getWarehouseId(), businessId);
                return stockLevelRepository.save(newLevel);
            });
        
        BigDecimal previousQty = stockLevel.getQuantityOnHand();
        
        // Create movement domain entity
        StockMovement movement = mapper.toDomain(request, businessId, userId);
        
        // Adjust stock level based on movement type
        BigDecimal signedQuantity = movement.getSignedQuantity();
        
        try {
            stockLevel.adjustQuantity(signedQuantity);
        } catch (IllegalStateException e) {
            throw new InsufficientStockException(
                "Cannot complete movement: " + e.getMessage()
            );
        }
        
        BigDecimal newQty = stockLevel.getQuantityOnHand();
        
        // Record quantities in movement
        movement.recordQuantities(previousQty, newQty);
        
        // Save movement
        StockMovement savedMovement = movementRepository.save(movement);
        
        // Update stock level
        stockLevelRepository.update(stockLevel);
        
        // Publish events
        StockMovementRecordedEvent movementEvent = new StockMovementRecordedEvent(
            savedMovement.getId(),
            businessId,
            request.getInventoryItemId(),
            request.getWarehouseId(),
            request.getMovementType(),
            request.getQuantity(),
            previousQty,
            newQty,
            userId
        );
        eventPublisher.publish(movementEvent);
        
        StockLevelAdjustedEvent levelEvent = new StockLevelAdjustedEvent(
            stockLevel.getId(),
            businessId,
            request.getInventoryItemId(),
            request.getWarehouseId(),
            signedQuantity,
            previousQty,
            newQty
        );
        eventPublisher.publish(levelEvent);
        
        log.info("Stock movement recorded successfully: {}", savedMovement.getId());
        return mapper.toResponse(savedMovement);
    }
    
    @Override
    @Transactional(readOnly = true)
    public StockMovementResponse getMovementById(UUID movementId, UUID businessId) {
        log.debug("Fetching stock movement: {}", movementId);
        
        StockMovement movement = movementRepository.findById(movementId)
            .orElseThrow(() -> new InvalidStockMovementException("Movement not found: " + movementId));
        
        // Verify tenant isolation
        if (!movement.getBusinessId().equals(businessId)) {
            throw new InvalidStockMovementException("Movement not found for this business");
        }
        
        return mapper.toResponse(movement);
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<StockMovementResponse> listMovements(UUID businessId, int page, int size) {
        log.debug("Listing stock movements for business: {}, page: {}", businessId, page);
        
        List<StockMovement> movements = movementRepository.findByBusinessId(businessId, page, size);
        
        return movements.stream()
            .map(mapper::toResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<StockMovementResponse> getItemMovements(UUID itemId, UUID businessId) {
        log.debug("Fetching movements for item: {}", itemId);
        
        // Verify item exists and belongs to business
        itemRepository.findByIdAndBusinessId(itemId, businessId)
            .orElseThrow(() -> new InventoryItemNotFoundException(itemId));
        
        List<StockMovement> movements = movementRepository.findByItem(itemId);
        
        return movements.stream()
            .map(mapper::toResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<StockMovementResponse> getWarehouseMovements(UUID warehouseId, UUID businessId) {
        log.debug("Fetching movements for warehouse: {}", warehouseId);
        
        // Verify warehouse exists and belongs to business
        warehouseRepository.findByIdAndBusinessId(warehouseId, businessId)
            .orElseThrow(() -> new WarehouseNotFoundException(warehouseId));
        
        List<StockMovement> movements = movementRepository.findByWarehouse(warehouseId);
        
        return movements.stream()
            .map(mapper::toResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<StockMovementResponse> filterMovements(StockMovementFilterRequest filter, UUID businessId) {
        log.debug("Filtering stock movements for business: {}", businessId);
        
        // Apply filters based on request
        List<StockMovement> movements;
        
        if (filter.getDateFrom() != null && filter.getDateTo() != null) {
            movements = movementRepository.findByDateRange(businessId, filter.getDateFrom(), filter.getDateTo());
        } else if (filter.getInventoryItemId() != null) {
            movements = movementRepository.findByItem(filter.getInventoryItemId());
        } else if (filter.getWarehouseId() != null) {
            movements = movementRepository.findByWarehouse(filter.getWarehouseId());
        } else {
            int page = filter.getPage() != null ? filter.getPage() : 0;
            int size = filter.getSize() != null ? filter.getSize() : 20;
            movements = movementRepository.findByBusinessId(businessId, page, size);
        }
        
        // Filter by movement type if specified
        if (filter.getMovementType() != null) {
            movements = movements.stream()
                .filter(m -> m.getMovementType() == filter.getMovementType())
                .collect(Collectors.toList());
        }
        
        return movements.stream()
            .map(mapper::toResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<StockMovementResponse> getMovementsByDateRange(UUID businessId, 
                                                               LocalDateTime startDate, 
                                                               LocalDateTime endDate) {
        log.debug("Fetching movements for business: {} between {} and {}", businessId, startDate, endDate);
        
        List<StockMovement> movements = movementRepository.findByDateRange(businessId, startDate, endDate);
        
        return movements.stream()
            .map(mapper::toResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public long countMovements(UUID businessId) {
        return movementRepository.countByBusinessId(businessId);
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<StockMovementResponse> getRecentMovements(UUID businessId, int limit) {
        log.debug("Fetching recent {} movements for business: {}", limit, businessId);
        
        List<StockMovement> movements = movementRepository.findRecentMovements(businessId, limit);
        
        return movements.stream()
            .map(mapper::toResponse)
            .collect(Collectors.toList());
    }
}

