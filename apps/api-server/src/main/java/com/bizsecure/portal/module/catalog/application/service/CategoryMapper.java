package com.bizsecure.portal.module.catalog.application.service;

import com.bizsecure.portal.module.catalog.application.dto.CreateCategoryRequest;
import com.bizsecure.portal.module.catalog.application.dto.CategoryResponse;
import com.bizsecure.portal.module.catalog.application.dto.CategoryTreeResponse;
import com.bizsecure.portal.module.catalog.domain.entity.Category;
import org.springframework.stereotype.Component;

/**
 * Category Mapper
 * Maps between domain entities and DTOs
 */
@Component
public class CategoryMapper {
    
    /**
     * Map CreateCategoryRequest to Category domain entity
     */
    public Category toDomain(CreateCategoryRequest request) {
        Category category = new Category(request.getName(), request.getBusinessId());
        
        category.setDescription(request.getDescription());
        category.setCode(request.getCode());
        category.setParentId(request.getParentId());
        category.setSortOrder(request.getSortOrder() != null ? request.getSortOrder() : 0);
        category.setIcon(request.getIcon());
        category.setColor(request.getColor());
        
        return category;
    }
    
    /**
     * Map Category domain entity to CategoryResponse
     */
    public CategoryResponse toResponse(Category category) {
        return CategoryResponse.builder()
            .id(category.getId())
            .businessId(category.getBusinessId())
            .name(category.getName())
            .description(category.getDescription())
            .code(category.getCode())
            .parentId(category.getParentId())
            .sortOrder(category.getSortOrder())
            .isActive(category.getIsActive())
            .icon(category.getIcon())
            .color(category.getColor())
            .productCount(category.getProductCount())
            .serviceCount(category.getServiceCount())
            .totalItemCount(category.getTotalItemCount())
            .createdAt(category.getCreatedAt())
            .updatedAt(category.getUpdatedAt())
            .createdBy(category.getCreatedBy())
            .updatedBy(category.getUpdatedBy())
            .build();
    }
    
    /**
     * Map Category to CategoryTreeResponse
     */
    public CategoryTreeResponse toTreeResponse(Category category) {
        return CategoryTreeResponse.builder()
            .id(category.getId())
            .businessId(category.getBusinessId())
            .name(category.getName())
            .description(category.getDescription())
            .code(category.getCode())
            .parentId(category.getParentId())
            .sortOrder(category.getSortOrder())
            .isActive(category.getIsActive())
            .icon(category.getIcon())
            .color(category.getColor())
            .productCount(category.getProductCount())
            .serviceCount(category.getServiceCount())
            .totalItemCount(category.getTotalItemCount())
            .build();
    }
}

