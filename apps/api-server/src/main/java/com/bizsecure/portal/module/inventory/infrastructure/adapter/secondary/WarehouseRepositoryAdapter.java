package com.bizsecure.portal.module.inventory.infrastructure.adapter.secondary;

import com.bizsecure.portal.module.inventory.application.port.out.WarehouseRepositoryPort;
import com.bizsecure.portal.module.inventory.domain.entity.WarehouseLocation;
import com.bizsecure.portal.module.inventory.infrastructure.persistence.entity.WarehouseLocationEntity;
import com.bizsecure.portal.module.inventory.infrastructure.persistence.mapper.InventoryEntityMapper;
import com.bizsecure.portal.module.inventory.infrastructure.persistence.repository.WarehouseJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Repository Adapter for WarehouseLocation
 * Implements WarehouseRepositoryPort using JPA
 */
@Component
@RequiredArgsConstructor
public class WarehouseRepositoryAdapter implements WarehouseRepositoryPort {
    
    private final WarehouseJpaRepository jpaRepository;
    private final InventoryEntityMapper entityMapper;
    
    @Override
    public WarehouseLocation save(WarehouseLocation warehouse) {
        WarehouseLocationEntity entity = entityMapper.toEntity(warehouse);
        WarehouseLocationEntity savedEntity = jpaRepository.save(entity);
        return entityMapper.toDomain(savedEntity);
    }
    
    @Override
    public WarehouseLocation update(WarehouseLocation warehouse) {
        WarehouseLocationEntity entity = entityMapper.toEntity(warehouse);
        WarehouseLocationEntity updatedEntity = jpaRepository.save(entity);
        return entityMapper.toDomain(updatedEntity);
    }
    
    @Override
    public Optional<WarehouseLocation> findById(UUID id) {
        return jpaRepository.findById(id)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public Optional<WarehouseLocation> findByIdAndBusinessId(UUID id, UUID businessId) {
        return jpaRepository.findByIdAndBusinessId(id, businessId)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public Optional<WarehouseLocation> findByCodeAndBusinessId(String code, UUID businessId) {
        return jpaRepository.findByCodeAndBusinessId(code, businessId)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public Optional<WarehouseLocation> findPrimaryWarehouse(UUID businessId) {
        return jpaRepository.findPrimaryWarehouse(businessId)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public List<WarehouseLocation> findByBusinessId(UUID businessId) {
        return jpaRepository.findByBusinessId(businessId).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<WarehouseLocation> findByBusinessIdAndIsActive(UUID businessId, Boolean isActive) {
        return jpaRepository.findByBusinessIdAndIsActive(businessId, isActive).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public void delete(UUID id) {
        jpaRepository.deleteById(id);
    }
    
    @Override
    public boolean existsByCodeAndBusinessId(String code, UUID businessId) {
        return jpaRepository.existsByCodeAndBusinessId(code, businessId);
    }
    
    @Override
    public long countByBusinessId(UUID businessId) {
        return jpaRepository.countByBusinessId(businessId);
    }
}

