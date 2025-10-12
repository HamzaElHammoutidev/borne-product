package com.bizsecure.portal.module.catalog.infrastructure.adapter.secondary;

import com.bizsecure.portal.module.catalog.application.port.secondary.CategoryRepositoryPort;
import com.bizsecure.portal.module.catalog.domain.entity.Category;
import com.bizsecure.portal.module.catalog.infrastructure.persistence.entity.CategoryEntity;
import com.bizsecure.portal.module.catalog.infrastructure.persistence.repository.CategoryJpaRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Category Repository Adapter
 * Bridges domain layer with JPA infrastructure
 * Implements ports pattern for Clean Architecture
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class CategoryRepositoryAdapter implements CategoryRepositoryPort {
    
    private final CategoryJpaRepository jpaRepository;
    private final EntityMapper entityMapper;
    
    @Override
    public Category save(Category category) {
        log.debug("Saving category: {}", category.getId());
        CategoryEntity entity = entityMapper.toEntity(category);
        CategoryEntity saved = jpaRepository.save(entity);
        return entityMapper.toDomain(saved);
    }
    
    @Override
    public Optional<Category> findById(UUID id) {
        log.debug("Finding category by ID: {}", id);
        return jpaRepository.findById(id)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public Optional<Category> findByIdAndBusinessId(UUID id, UUID businessId) {
        log.debug("Finding category by ID: {} and business: {}", id, businessId);
        return jpaRepository.findByIdAndBusinessId(id, businessId)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public List<Category> findByBusinessId(UUID businessId) {
        log.debug("Finding categories by business: {}", businessId);
        return jpaRepository.findByBusinessIdOrderBySortOrderAsc(businessId)
            .stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<Category> findByParentId(UUID parentId, UUID businessId) {
        log.debug("Finding categories by parent: {} and business: {}", parentId, businessId);
        return jpaRepository.findByParentId(parentId, businessId)
            .stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<Category> findRootCategories(UUID businessId) {
        log.debug("Finding root categories for business: {}", businessId);
        return jpaRepository.findRootCategories(businessId)
            .stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public Optional<Category> findByCodeAndBusinessId(String code, UUID businessId) {
        log.debug("Finding category by code: {} and business: {}", code, businessId);
        return jpaRepository.findByCodeAndBusinessId(code, businessId)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public boolean existsByNameAndBusinessId(String name, UUID businessId) {
        log.debug("Checking if category exists by name: {} and business: {}", name, businessId);
        return jpaRepository.existsByNameAndBusinessId(name, businessId);
    }
    
    @Override
    public boolean hasChildren(UUID categoryId) {
        log.debug("Checking if category has children: {}", categoryId);
        return jpaRepository.hasChildren(categoryId);
    }
    
    @Override
    public void delete(Category category) {
        log.debug("Deleting category: {}", category.getId());
        CategoryEntity entity = entityMapper.toEntity(category);
        jpaRepository.delete(entity);
    }
}

