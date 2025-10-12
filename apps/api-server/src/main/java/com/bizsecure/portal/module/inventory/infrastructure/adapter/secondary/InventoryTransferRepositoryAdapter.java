package com.bizsecure.portal.module.inventory.infrastructure.adapter.secondary;

import com.bizsecure.portal.module.inventory.application.port.out.InventoryTransferRepositoryPort;
import com.bizsecure.portal.module.inventory.domain.entity.InventoryTransfer;
import com.bizsecure.portal.module.inventory.domain.entity.InventoryTransfer.TransferStatus;
import com.bizsecure.portal.module.inventory.infrastructure.persistence.entity.InventoryTransferEntity;
import com.bizsecure.portal.module.inventory.infrastructure.persistence.mapper.InventoryEntityMapper;
import com.bizsecure.portal.module.inventory.infrastructure.persistence.repository.InventoryTransferJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Repository Adapter for InventoryTransfer
 * Implements InventoryTransferRepositoryPort using JPA
 */
@Component
@RequiredArgsConstructor
public class InventoryTransferRepositoryAdapter implements InventoryTransferRepositoryPort {
    
    private final InventoryTransferJpaRepository jpaRepository;
    private final InventoryEntityMapper entityMapper;
    
    @Override
    public InventoryTransfer save(InventoryTransfer transfer) {
        InventoryTransferEntity entity = entityMapper.toEntity(transfer);
        InventoryTransferEntity savedEntity = jpaRepository.save(entity);
        return entityMapper.toDomain(savedEntity);
    }
    
    @Override
    public InventoryTransfer update(InventoryTransfer transfer) {
        InventoryTransferEntity entity = entityMapper.toEntity(transfer);
        InventoryTransferEntity updatedEntity = jpaRepository.save(entity);
        return entityMapper.toDomain(updatedEntity);
    }
    
    @Override
    public Optional<InventoryTransfer> findById(UUID id) {
        return jpaRepository.findById(id)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public Optional<InventoryTransfer> findByIdAndBusinessId(UUID id, UUID businessId) {
        return jpaRepository.findByIdAndBusinessId(id, businessId)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public List<InventoryTransfer> findByBusinessId(UUID businessId) {
        return jpaRepository.findByBusinessId(businessId).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<InventoryTransfer> findByBusinessIdAndStatus(UUID businessId, TransferStatus status) {
        return jpaRepository.findByBusinessIdAndStatus(businessId, status.name()).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<InventoryTransfer> findPendingTransfers(UUID businessId) {
        return jpaRepository.findPendingTransfers(businessId).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<InventoryTransfer> findByItem(UUID itemId) {
        return jpaRepository.findByInventoryItemId(itemId).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<InventoryTransfer> findByWarehouse(UUID warehouseId) {
        return jpaRepository.findByWarehouse(warehouseId).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
}

