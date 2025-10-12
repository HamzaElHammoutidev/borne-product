package com.bizsecure.portal.module.inventory.infrastructure.adapter.secondary;

import com.bizsecure.portal.module.inventory.application.port.out.StockLevelRepositoryPort;
import com.bizsecure.portal.module.inventory.domain.entity.StockLevel;
import com.bizsecure.portal.module.inventory.infrastructure.persistence.entity.StockLevelEntity;
import com.bizsecure.portal.module.inventory.infrastructure.persistence.mapper.InventoryEntityMapper;
import com.bizsecure.portal.module.inventory.infrastructure.persistence.repository.StockLevelJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Repository Adapter for StockLevel
 * Implements StockLevelRepositoryPort using JPA
 */
@Component
@RequiredArgsConstructor
public class StockLevelRepositoryAdapter implements StockLevelRepositoryPort {
    
    private final StockLevelJpaRepository jpaRepository;
    private final InventoryEntityMapper entityMapper;
    
    @Override
    public StockLevel save(StockLevel stockLevel) {
        StockLevelEntity entity = entityMapper.toEntity(stockLevel);
        StockLevelEntity savedEntity = jpaRepository.save(entity);
        return entityMapper.toDomain(savedEntity);
    }
    
    @Override
    public StockLevel update(StockLevel stockLevel) {
        StockLevelEntity entity = entityMapper.toEntity(stockLevel);
        StockLevelEntity updatedEntity = jpaRepository.save(entity);
        return entityMapper.toDomain(updatedEntity);
    }
    
    @Override
    public Optional<StockLevel> findById(UUID id) {
        return jpaRepository.findById(id)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public Optional<StockLevel> findByItemAndWarehouse(UUID itemId, UUID warehouseId) {
        return jpaRepository.findByInventoryItemIdAndWarehouseId(itemId, warehouseId)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public List<StockLevel> findByWarehouse(UUID warehouseId) {
        return jpaRepository.findByWarehouseId(warehouseId).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<StockLevel> findByItem(UUID itemId) {
        return jpaRepository.findByInventoryItemId(itemId).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<StockLevel> findLowStockLevels(UUID businessId, Integer threshold) {
        return jpaRepository.findLowStockLevels(businessId, threshold).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<StockLevel> findByBusinessId(UUID businessId) {
        return jpaRepository.findByBusinessId(businessId).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public void delete(UUID id) {
        jpaRepository.deleteById(id);
    }
    
    @Override
    public boolean existsByItemAndWarehouse(UUID itemId, UUID warehouseId) {
        return jpaRepository.existsByInventoryItemIdAndWarehouseId(itemId, warehouseId);
    }
}

