package com.bizsecure.portal.module.catalog.application.port.primary;

import com.bizsecure.portal.module.catalog.application.dto.*;

import java.util.List;
import java.util.UUID;

/**
 * Category Use Case Interface
 * Defines primary operations for category management
 */
public interface CategoryUseCase {
    
    /**
     * Create a new category
     */
    CategoryResponse createCategory(CreateCategoryRequest request, UUID userId);
    
    /**
     * Update an existing category
     */
    CategoryResponse updateCategory(UUID categoryId, UpdateCategoryRequest request, UUID userId);
    
    /**
     * Get category by ID
     */
    CategoryResponse getCategoryById(UUID categoryId, UUID businessId);
    
    /**
     * List all categories for a business
     */
    List<CategoryResponse> listCategories(UUID businessId);
    
    /**
     * Get category tree (hierarchical structure)
     */
    List<CategoryTreeResponse> getCategoryTree(UUID businessId);
    
    /**
     * Get categories by parent ID
     */
    List<CategoryResponse> getCategoriesByParent(UUID parentId, UUID businessId);
    
    /**
     * Delete category (soft delete)
     */
    void deleteCategory(UUID categoryId, UUID businessId, UUID userId);
    
    /**
     * Activate category
     */
    void activateCategory(UUID categoryId, UUID businessId);
    
    /**
     * Deactivate category
     */
    void deactivateCategory(UUID categoryId, UUID businessId);
}

