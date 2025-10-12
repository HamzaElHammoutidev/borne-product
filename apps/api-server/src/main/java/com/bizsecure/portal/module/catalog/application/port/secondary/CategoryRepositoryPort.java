package com.bizsecure.portal.module.catalog.application.port.secondary;

import com.bizsecure.portal.module.catalog.domain.entity.Category;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Category Repository Port
 * Defines persistence operations for categories
 */
public interface CategoryRepositoryPort {
    
    /**
     * Save a category
     */
    Category save(Category category);
    
    /**
     * Find category by ID
     */
    Optional<Category> findById(UUID id);
    
    /**
     * Find category by ID and business ID
     */
    Optional<Category> findByIdAndBusinessId(UUID id, UUID businessId);
    
    /**
     * Find all categories by business ID
     */
    List<Category> findByBusinessId(UUID businessId);
    
    /**
     * Find categories by parent ID
     */
    List<Category> findByParentId(UUID parentId, UUID businessId);
    
    /**
     * Find root categories (no parent)
     */
    List<Category> findRootCategories(UUID businessId);
    
    /**
     * Find category by code and business ID
     */
    Optional<Category> findByCodeAndBusinessId(String code, UUID businessId);
    
    /**
     * Check if category exists by name
     */
    boolean existsByNameAndBusinessId(String name, UUID businessId);
    
    /**
     * Check if category has children
     */
    boolean hasChildren(UUID categoryId);
    
    /**
     * Delete category
     */
    void delete(Category category);
}

