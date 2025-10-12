package com.bizsecure.portal.module.inventory.application.service;

import com.bizsecure.portal.module.inventory.application.dto.*;
import com.bizsecure.portal.module.inventory.application.mapper.WarehouseMapper;
import com.bizsecure.portal.module.inventory.application.port.in.WarehouseUseCase;
import com.bizsecure.portal.module.inventory.application.port.out.WarehouseRepositoryPort;
import com.bizsecure.portal.module.inventory.application.port.out.StockLevelRepositoryPort;
import com.bizsecure.portal.module.inventory.domain.entity.WarehouseLocation;
import com.bizsecure.portal.module.inventory.domain.entity.StockLevel;
import com.bizsecure.portal.module.inventory.domain.event.WarehouseCreatedEvent;
import com.bizsecure.portal.module.inventory.domain.event.WarehouseUpdatedEvent;
import com.bizsecure.portal.module.inventory.domain.exception.WarehouseNotFoundException;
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
 * Warehouse Application Service
 * Implements warehouse use cases with enterprise patterns
 */
@Service
@Transactional
@RequiredArgsConstructor
@Slf4j
public class WarehouseApplicationService implements WarehouseUseCase {
    
    private final WarehouseRepositoryPort warehouseRepository;
    private final StockLevelRepositoryPort stockLevelRepository;
    private final WarehouseMapper mapper;
    private final InventoryEventPublisher eventPublisher;
    
    @Override
    public WarehouseResponse createWarehouse(CreateWarehouseRequest request, UUID businessId) {
        log.info("Creating warehouse: {} for business: {}", request.getName(), businessId);
        
        // Validate code uniqueness
        if (warehouseRepository.existsByCodeAndBusinessId(request.getCode(), businessId)) {
            throw new IllegalArgumentException("Warehouse code already exists: " + request.getCode());
        }
        
        // Create domain entity
        WarehouseLocation warehouse = mapper.toDomain(request, businessId);
        
        // If marked as primary, ensure no other primary exists
        if (Boolean.TRUE.equals(request.getIsPrimary())) {
            warehouseRepository.findPrimaryWarehouse(businessId).ifPresent(existing -> {
                existing.unmarkAsPrimary();
                warehouseRepository.update(existing);
            });
        }
        
        // Save warehouse
        WarehouseLocation savedWarehouse = warehouseRepository.save(warehouse);
        
        // Publish domain event
        WarehouseCreatedEvent event = new WarehouseCreatedEvent(
            savedWarehouse.getId(),
            savedWarehouse.getBusinessId(),
            savedWarehouse.getName(),
            savedWarehouse.getCode(),
            savedWarehouse.getIsPrimary()
        );
        eventPublisher.publish(event);
        
        log.info("Warehouse created successfully: {}", savedWarehouse.getId());
        return mapper.toResponse(savedWarehouse);
    }
    
    @Override
    public WarehouseResponse updateWarehouse(UUID warehouseId, UpdateWarehouseRequest request, UUID businessId) {
        log.info("Updating warehouse: {}", warehouseId);
        
        // Find existing warehouse
        WarehouseLocation warehouse = warehouseRepository.findByIdAndBusinessId(warehouseId, businessId)
            .orElseThrow(() -> new WarehouseNotFoundException(warehouseId));
        
        // Track changed fields
        Map<String, Object> changedFields = new HashMap<>();
        if (request.getName() != null) changedFields.put("name", request.getName());
        if (request.getAddress() != null) changedFields.put("address", request.getAddress());
        if (request.getCapacity() != null) changedFields.put("capacity", request.getCapacity());
        
        // Update warehouse
        mapper.updateDomain(warehouse, request);
        
        // Save updated warehouse
        WarehouseLocation updatedWarehouse = warehouseRepository.update(warehouse);
        
        // Publish domain event
        if (!changedFields.isEmpty()) {
            WarehouseUpdatedEvent event = new WarehouseUpdatedEvent(
                warehouseId,
                businessId,
                changedFields
            );
            eventPublisher.publish(event);
        }
        
        log.info("Warehouse updated successfully: {}", warehouseId);
        return mapper.toResponse(updatedWarehouse);
    }
    
    @Override
    @Transactional(readOnly = true)
    public WarehouseResponse getWarehouseById(UUID warehouseId, UUID businessId) {
        log.debug("Fetching warehouse: {} for business: {}", warehouseId, businessId);
        
        WarehouseLocation warehouse = warehouseRepository.findByIdAndBusinessId(warehouseId, businessId)
            .orElseThrow(() -> new WarehouseNotFoundException(warehouseId));
        
        return mapper.toResponse(warehouse);
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<WarehouseResponse> listWarehouses(UUID businessId, Boolean isActive) {
        log.debug("Listing warehouses for business: {}, active: {}", businessId, isActive);
        
        List<WarehouseLocation> warehouses;
        if (isActive != null) {
            warehouses = warehouseRepository.findByBusinessIdAndIsActive(businessId, isActive);
        } else {
            warehouses = warehouseRepository.findByBusinessId(businessId);
        }
        
        return warehouses.stream()
            .map(mapper::toResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    public void deleteWarehouse(UUID warehouseId, UUID businessId) {
        log.info("Deleting warehouse: {}", warehouseId);
        
        WarehouseLocation warehouse = warehouseRepository.findByIdAndBusinessId(warehouseId, businessId)
            .orElseThrow(() -> new WarehouseNotFoundException(warehouseId));
        
        // Soft delete (deactivate)
        warehouse.deactivate();
        warehouseRepository.update(warehouse);
        
        log.info("Warehouse soft-deleted successfully: {}", warehouseId);
    }
    
    @Override
    public WarehouseResponse setPrimaryWarehouse(UUID warehouseId, UUID businessId) {
        log.info("Setting warehouse as primary: {}", warehouseId);
        
        // Find the warehouse to make primary
        WarehouseLocation warehouse = warehouseRepository.findByIdAndBusinessId(warehouseId, businessId)
            .orElseThrow(() -> new WarehouseNotFoundException(warehouseId));
        
        // Unmark current primary
        warehouseRepository.findPrimaryWarehouse(businessId).ifPresent(existing -> {
            if (!existing.getId().equals(warehouseId)) {
                existing.unmarkAsPrimary();
                warehouseRepository.update(existing);
            }
        });
        
        // Mark as primary
        warehouse.markAsPrimary();
        WarehouseLocation updatedWarehouse = warehouseRepository.update(warehouse);
        
        log.info("Warehouse set as primary successfully: {}", warehouseId);
        return mapper.toResponse(updatedWarehouse);
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<StockLevelResponse> getWarehouseStockLevels(UUID warehouseId, UUID businessId) {
        log.debug("Fetching stock levels for warehouse: {}", warehouseId);
        
        // Verify warehouse exists and belongs to business
        warehouseRepository.findByIdAndBusinessId(warehouseId, businessId)
            .orElseThrow(() -> new WarehouseNotFoundException(warehouseId));
        
        List<StockLevel> stockLevels = stockLevelRepository.findByWarehouse(warehouseId);
        
        return stockLevels.stream()
            .map(this::mapStockLevelToResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public WarehouseStockSummary getWarehouseStockSummary(UUID warehouseId, UUID businessId) {
        log.debug("Calculating warehouse stock summary: {}", warehouseId);
        
        WarehouseLocation warehouse = warehouseRepository.findByIdAndBusinessId(warehouseId, businessId)
            .orElseThrow(() -> new WarehouseNotFoundException(warehouseId));
        
        List<StockLevel> stockLevels = stockLevelRepository.findByWarehouse(warehouseId);
        
        WarehouseStockSummary summary = new WarehouseStockSummary();
        summary.setWarehouseId(warehouse.getId());
        summary.setWarehouseName(warehouse.getName());
        summary.setWarehouseCode(warehouse.getCode());
        summary.setTotalItemsStocked(stockLevels.size());
        
        BigDecimal totalOnHand = stockLevels.stream()
            .map(StockLevel::getQuantityOnHand)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        
        BigDecimal totalReserved = stockLevels.stream()
            .map(StockLevel::getQuantityReserved)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        
        summary.setTotalQuantityOnHand(totalOnHand);
        summary.setTotalQuantityReserved(totalReserved);
        summary.setTotalQuantityAvailable(totalOnHand.subtract(totalReserved));
        
        // Count low stock items (would need item reorder points - simplified for now)
        summary.setLowStockItemsCount(0L);
        
        return summary;
    }
    
    @Override
    public WarehouseResponse assignManager(UUID warehouseId, UUID managerId, UUID businessId) {
        log.info("Assigning manager {} to warehouse: {}", managerId, warehouseId);
        
        WarehouseLocation warehouse = warehouseRepository.findByIdAndBusinessId(warehouseId, businessId)
            .orElseThrow(() -> new WarehouseNotFoundException(warehouseId));
        
        warehouse.assignManager(managerId);
        WarehouseLocation updatedWarehouse = warehouseRepository.update(warehouse);
        
        log.info("Manager assigned successfully to warehouse: {}", warehouseId);
        return mapper.toResponse(updatedWarehouse);
    }
    
    @Override
    public WarehouseResponse removeManager(UUID warehouseId, UUID businessId) {
        log.info("Removing manager from warehouse: {}", warehouseId);
        
        WarehouseLocation warehouse = warehouseRepository.findByIdAndBusinessId(warehouseId, businessId)
            .orElseThrow(() -> new WarehouseNotFoundException(warehouseId));
        
        warehouse.removeManager();
        WarehouseLocation updatedWarehouse = warehouseRepository.update(warehouse);
        
        log.info("Manager removed successfully from warehouse: {}", warehouseId);
        return mapper.toResponse(updatedWarehouse);
    }
    
    @Override
    @Transactional(readOnly = true)
    public long countWarehouses(UUID businessId) {
        return warehouseRepository.countByBusinessId(businessId);
    }
    
    // Helper method to map StockLevel to StockLevelResponse
    private StockLevelResponse mapStockLevelToResponse(StockLevel stockLevel) {
        StockLevelResponse response = new StockLevelResponse();
        response.setId(stockLevel.getId());
        response.setBusinessId(stockLevel.getBusinessId());
        response.setInventoryItemId(stockLevel.getInventoryItemId());
        response.setWarehouseId(stockLevel.getWarehouseId());
        response.setQuantityOnHand(stockLevel.getQuantityOnHand());
        response.setQuantityReserved(stockLevel.getQuantityReserved());
        response.setQuantityAvailable(stockLevel.getAvailableQuantity());
        response.setLastCountedAt(stockLevel.getLastCountedAt());
        response.setLastMovementAt(stockLevel.getLastMovementAt());
        response.setCreatedAt(stockLevel.getCreatedAt());
        response.setUpdatedAt(stockLevel.getUpdatedAt());
        return response;
    }
}

