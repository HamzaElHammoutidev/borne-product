package com.bizsecure.portal.module.inventory.infrastructure.adapter.secondary;

import com.bizsecure.portal.module.inventory.application.port.out.StockMovementRepositoryPort;
import com.bizsecure.portal.module.inventory.domain.entity.StockMovement;
import com.bizsecure.portal.module.inventory.infrastructure.persistence.entity.StockMovementEntity;
import com.bizsecure.portal.module.inventory.infrastructure.persistence.mapper.InventoryEntityMapper;
import com.bizsecure.portal.module.inventory.infrastructure.persistence.repository.StockMovementJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Repository Adapter for StockMovement
 * Implements StockMovementRepositoryPort using JPA
 */
@Component
@RequiredArgsConstructor
public class StockMovementRepositoryAdapter implements StockMovementRepositoryPort {
    
    private final StockMovementJpaRepository jpaRepository;
    private final InventoryEntityMapper entityMapper;
    
    @Override
    public StockMovement save(StockMovement movement) {
        StockMovementEntity entity = entityMapper.toEntity(movement);
        StockMovementEntity savedEntity = jpaRepository.save(entity);
        return entityMapper.toDomain(savedEntity);
    }
    
    @Override
    public Optional<StockMovement> findById(UUID id) {
        return jpaRepository.findById(id)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public List<StockMovement> findByBusinessId(UUID businessId, int page, int size) {
        Page<StockMovementEntity> entities = jpaRepository.findByBusinessId(businessId, PageRequest.of(page, size));
        return entities.stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<StockMovement> findByItem(UUID itemId) {
        return jpaRepository.findByInventoryItemIdOrderByMovementDateDesc(itemId).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<StockMovement> findByWarehouse(UUID warehouseId) {
        return jpaRepository.findByWarehouseIdOrderByMovementDateDesc(warehouseId).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<StockMovement> findByDateRange(UUID businessId, LocalDateTime startDate, LocalDateTime endDate) {
        return jpaRepository.findByBusinessIdAndMovementDateBetween(businessId, startDate, endDate).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<StockMovement> findByBusinessIdAndType(UUID businessId, StockMovement.MovementType type) {
        return jpaRepository.findByBusinessIdAndMovementType(businessId, type.name()).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<StockMovement> findRecentMovements(UUID businessId, int limit) {
        return jpaRepository.findRecentMovements(businessId, PageRequest.of(0, limit)).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public long countByBusinessId(UUID businessId) {
        return jpaRepository.countByBusinessId(businessId);
    }
}

