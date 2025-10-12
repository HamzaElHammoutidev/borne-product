package com.bizsecure.portal.module.inventory.infrastructure.adapter.secondary;

import com.bizsecure.portal.module.inventory.application.port.out.InventoryItemRepositoryPort;
import com.bizsecure.portal.module.inventory.domain.entity.InventoryItem;
import com.bizsecure.portal.module.inventory.infrastructure.persistence.entity.InventoryItemEntity;
import com.bizsecure.portal.module.inventory.infrastructure.persistence.mapper.InventoryEntityMapper;
import com.bizsecure.portal.module.inventory.infrastructure.persistence.repository.InventoryItemJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Repository Adapter for InventoryItem
 * Implements InventoryItemRepositoryPort using JPA
 */
@Component
@RequiredArgsConstructor
public class InventoryItemRepositoryAdapter implements InventoryItemRepositoryPort {
    
    private final InventoryItemJpaRepository jpaRepository;
    private final InventoryEntityMapper entityMapper;
    
    @Override
    public InventoryItem save(InventoryItem item) {
        InventoryItemEntity entity = entityMapper.toEntity(item);
        InventoryItemEntity savedEntity = jpaRepository.save(entity);
        return entityMapper.toDomain(savedEntity);
    }
    
    @Override
    public InventoryItem update(InventoryItem item) {
        InventoryItemEntity entity = entityMapper.toEntity(item);
        InventoryItemEntity updatedEntity = jpaRepository.save(entity);
        return entityMapper.toDomain(updatedEntity);
    }
    
    @Override
    public Optional<InventoryItem> findById(UUID id) {
        return jpaRepository.findById(id)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public Optional<InventoryItem> findByIdAndBusinessId(UUID id, UUID businessId) {
        return jpaRepository.findByIdAndBusinessId(id, businessId)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public Optional<InventoryItem> findBySkuAndBusinessId(String sku, UUID businessId) {
        return jpaRepository.findBySkuAndBusinessId(sku, businessId)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public List<InventoryItem> findByBusinessId(UUID businessId) {
        return jpaRepository.findByBusinessId(businessId).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<InventoryItem> findByBusinessIdAndIsActive(UUID businessId, Boolean isActive) {
        return jpaRepository.findByBusinessIdAndIsActive(businessId, isActive).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<InventoryItem> searchByNameOrSku(String query, UUID businessId) {
        return jpaRepository.searchByNameOrSku(query, businessId).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<InventoryItem> findByCategoryAndBusinessId(String category, UUID businessId) {
        return jpaRepository.findByCategoryAndBusinessId(category, businessId).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<InventoryItem> findLowStockItems(UUID businessId) {
        return jpaRepository.findItemsWithReorderRules(businessId).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<InventoryItem> findPaginated(UUID businessId, int page, int size) {
        return jpaRepository.findByBusinessId(businessId, PageRequest.of(page, size))
            .stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public long countByBusinessId(UUID businessId) {
        return jpaRepository.countByBusinessId(businessId);
    }
    
    @Override
    public long countByBusinessIdAndIsActive(UUID businessId, Boolean isActive) {
        return jpaRepository.countByBusinessIdAndIsActive(businessId, isActive);
    }
    
    @Override
    public void delete(UUID id) {
        jpaRepository.deleteById(id);
    }
    
    @Override
    public boolean existsBySkuAndBusinessId(String sku, UUID businessId) {
        return jpaRepository.existsBySkuAndBusinessId(sku, businessId);
    }
    
    // ✅ Product linking implementations
    
    @Override
    public Optional<InventoryItem> findByProductId(UUID productId) {
        return jpaRepository.findByProductId(productId)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public Optional<InventoryItem> findByProductIdAndBusinessId(UUID productId, UUID businessId) {
        return jpaRepository.findByProductIdAndBusinessId(productId, businessId)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public boolean existsByProductId(UUID productId) {
        return jpaRepository.existsByProductId(productId);
    }
    
    @Override
    public List<InventoryItem> findByBusinessIdAndProductIdIsNotNull(UUID businessId) {
        return jpaRepository.findByBusinessIdAndProductIdIsNotNull(businessId).stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<InventoryItem> findAllWithProducts() {
        return jpaRepository.findAllWithProducts().stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
}

