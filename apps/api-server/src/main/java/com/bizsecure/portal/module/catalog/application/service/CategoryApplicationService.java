package com.bizsecure.portal.module.catalog.application.service;

import com.bizsecure.portal.common.events.DomainEventPublisher;
import com.bizsecure.portal.common.error.ResourceNotFoundException;
import com.bizsecure.portal.common.error.DuplicateResourceException;
import com.bizsecure.portal.module.catalog.application.dto.*;
import com.bizsecure.portal.module.catalog.application.port.primary.CategoryUseCase;
import com.bizsecure.portal.module.catalog.application.port.secondary.CategoryRepositoryPort;
import com.bizsecure.portal.module.catalog.domain.entity.Category;
import com.bizsecure.portal.module.catalog.domain.event.CategoryCreatedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Category Application Service
 * Implements category use cases with enterprise patterns
 */
@Service
@Transactional
@RequiredArgsConstructor
@Slf4j
public class CategoryApplicationService implements CategoryUseCase {
    
    private final CategoryRepositoryPort categoryRepository;
    private final CategoryMapper categoryMapper;
    private final DomainEventPublisher eventPublisher;
    
    @Override
    public CategoryResponse createCategory(CreateCategoryRequest request, UUID userId) {
        log.info("Creating category: {} for business: {}", request.getName(), request.getBusinessId());
        
        // Validate name uniqueness
        if (categoryRepository.existsByNameAndBusinessId(request.getName(), request.getBusinessId())) {
            throw new DuplicateResourceException("Category", "name", request.getName());
        }
        
        // Validate parent exists if specified
        if (request.getParentId() != null) {
            categoryRepository.findByIdAndBusinessId(request.getParentId(), request.getBusinessId())
                .orElseThrow(() -> new ResourceNotFoundException("Parent Category", request.getParentId().toString()));
        }
        
        // Create domain entity
        Category category = categoryMapper.toDomain(request);
        category.setCreatedBy(userId);
        category.setUpdatedBy(userId);
        
        // Save category
        Category savedCategory = categoryRepository.save(category);
        
        // Publish domain event
        CategoryCreatedEvent event = new CategoryCreatedEvent(
            savedCategory.getId(),
            savedCategory.getBusinessId(),
            savedCategory.getParentId(),
            savedCategory.getName(),
            savedCategory.getCode(),
            userId
        );
        eventPublisher.publish(event);
        
        log.info("Category created successfully: {}", savedCategory.getId());
        return categoryMapper.toResponse(savedCategory);
    }
    
    @Override
    public CategoryResponse updateCategory(UUID categoryId, UpdateCategoryRequest request, UUID userId) {
        log.info("Updating category: {}", categoryId);
        
        Category category = categoryRepository.findById(categoryId)
            .orElseThrow(() -> new ResourceNotFoundException("Category", categoryId.toString()));
        
        // Update category information
        category.updateCategoryInfo(
            request.getName(),
            request.getDescription(),
            request.getCode(),
            request.getIcon(),
            request.getColor()
        );
        
        // Update parent
        if (request.getParentId() != null) {
            if (request.getParentId().equals(categoryId)) {
                throw new IllegalArgumentException("Category cannot be its own parent");
            }
            category.setParent(request.getParentId());
        }
        
        // Update sort order
        if (request.getSortOrder() != null) {
            category.updateSortOrder(request.getSortOrder());
        }
        
        // Update active status
        if (request.getIsActive() != null) {
            if (request.getIsActive()) {
                category.activate();
            } else {
                category.deactivate();
            }
        }
        
        category.setUpdatedBy(userId);
        
        Category updatedCategory = categoryRepository.save(category);
        
        log.info("Category updated successfully: {}", categoryId);
        return categoryMapper.toResponse(updatedCategory);
    }
    
    @Override
    @Transactional(readOnly = true)
    public CategoryResponse getCategoryById(UUID categoryId, UUID businessId) {
        log.debug("Fetching category: {} for business: {}", categoryId, businessId);
        
        Category category = categoryRepository.findByIdAndBusinessId(categoryId, businessId)
            .orElseThrow(() -> new ResourceNotFoundException("Category", categoryId.toString()));
        
        return categoryMapper.toResponse(category);
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<CategoryResponse> listCategories(UUID businessId) {
        log.debug("Listing categories for business: {}", businessId);
        
        List<Category> categories = categoryRepository.findByBusinessId(businessId);
        return categories.stream()
            .map(categoryMapper::toResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<CategoryTreeResponse> getCategoryTree(UUID businessId) {
        log.debug("Building category tree for business: {}", businessId);
        
        List<Category> allCategories = categoryRepository.findByBusinessId(businessId);
        List<Category> rootCategories = allCategories.stream()
            .filter(c -> c.getParentId() == null)
            .collect(Collectors.toList());
        
        return rootCategories.stream()
            .map(root -> buildCategoryTree(root, allCategories, 0))
            .collect(Collectors.toList());
    }
    
    private CategoryTreeResponse buildCategoryTree(Category category, List<Category> allCategories, int depth) {
        CategoryTreeResponse treeNode = categoryMapper.toTreeResponse(category);
        treeNode.setDepth(depth);
        
        List<Category> children = allCategories.stream()
            .filter(c -> category.getId().equals(c.getParentId()))
            .collect(Collectors.toList());
        
        if (!children.isEmpty()) {
            List<CategoryTreeResponse> childNodes = children.stream()
                .map(child -> buildCategoryTree(child, allCategories, depth + 1))
                .collect(Collectors.toList());
            treeNode.setChildren(childNodes);
        }
        
        return treeNode;
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<CategoryResponse> getCategoriesByParent(UUID parentId, UUID businessId) {
        log.debug("Fetching categories by parent: {} for business: {}", parentId, businessId);
        
        List<Category> categories;
        if (parentId == null) {
            categories = categoryRepository.findRootCategories(businessId);
        } else {
            categories = categoryRepository.findByParentId(parentId, businessId);
        }
        
        return categories.stream()
            .map(categoryMapper::toResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    public void deleteCategory(UUID categoryId, UUID businessId, UUID userId) {
        log.info("Deleting category: {}", categoryId);
        
        Category category = categoryRepository.findByIdAndBusinessId(categoryId, businessId)
            .orElseThrow(() -> new ResourceNotFoundException("Category", categoryId.toString()));
        
        // Check if category has children
        if (categoryRepository.hasChildren(categoryId)) {
            throw new IllegalArgumentException("Cannot delete category with child categories");
        }
        
        // Check if category has products (would need product repository)
        // For now, just soft delete
        category.deactivate();
        category.setUpdatedBy(userId);
        categoryRepository.save(category);
        
        log.info("Category soft-deleted successfully: {}", categoryId);
    }
    
    @Override
    public void activateCategory(UUID categoryId, UUID businessId) {
        Category category = categoryRepository.findByIdAndBusinessId(categoryId, businessId)
            .orElseThrow(() -> new ResourceNotFoundException("Category", categoryId.toString()));
        
        category.activate();
        categoryRepository.save(category);
    }
    
    @Override
    public void deactivateCategory(UUID categoryId, UUID businessId) {
        Category category = categoryRepository.findByIdAndBusinessId(categoryId, businessId)
            .orElseThrow(() -> new ResourceNotFoundException("Category", categoryId.toString()));
        
        category.deactivate();
        categoryRepository.save(category);
    }
}

