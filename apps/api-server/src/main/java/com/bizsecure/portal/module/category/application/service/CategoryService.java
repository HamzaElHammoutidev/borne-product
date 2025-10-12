package com.bizsecure.portal.module.category.application.service;

import com.bizsecure.portal.common.encryption.CategoryDataEncryptionService;
import com.bizsecure.portal.entity.ProductCategory;
import com.bizsecure.portal.module.category.application.dto.*;
import com.bizsecure.portal.repository.ProductCategoryRepository;
import com.bizsecure.portal.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Service for Category Management
 * Handles business logic for product categories
 * Includes encryption/decryption for sensitive category data
 * 
 * Enterprise-grade features:
 * - Hierarchical category support
 * - Duplicate detection
 * - Product/service counting
 * - Context-based business filtering
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class CategoryService {

    private final ProductCategoryRepository categoryRepo;
    private final CategoryDataEncryptionService encryptionSvc;
    private final SecurityUtils securityUtils;

    /**
     * Create a new category
     * Decrypts incoming request and encrypts outgoing response
     */
    public CategoryResponse createCategory(CreateCategoryRequest request) {
        log.info("Creating category with encrypted data");
        
        // Decrypt incoming request
        CreateCategoryRequest decryptedReq = encryptionSvc.decryptCreateCategoryRequest(request);
        log.info("Creating category: {}", decryptedReq.getName());
        
        // Get current business ID
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        
        // Check for duplicate category name
        if (categoryRepo.existsByNameAndBusinessId(decryptedReq.getName(), businessId)) {
            throw new IllegalArgumentException("Category name already exists: " + decryptedReq.getName());
        }
        
        // Check for duplicate category code if provided
        if (decryptedReq.getCode() != null && !decryptedReq.getCode().trim().isEmpty()) {
            if (categoryRepo.findByBusinessIdAndCode(businessId, decryptedReq.getCode()).isPresent()) {
                throw new IllegalArgumentException("Category code already exists: " + decryptedReq.getCode());
            }
        }
        
        // Validate parent category exists if provided
        if (decryptedReq.getParentId() != null) {
            validateParentCategory(decryptedReq.getParentId(), businessId);
        }
        
        // Create category entity from decrypted data
        ProductCategory category = new ProductCategory();
        category.setBusinessId(businessId);
        category.setName(decryptedReq.getName());
        category.setDescription(decryptedReq.getDescription());
        category.setCode(decryptedReq.getCode());
        category.setParentId(decryptedReq.getParentId());
        category.setSortOrder(decryptedReq.getSortOrder() != null ? decryptedReq.getSortOrder() : 0);
        category.setIsActive(decryptedReq.getIsActive() != null ? decryptedReq.getIsActive() : true);
        category.setIcon(decryptedReq.getIcon());
        category.setColor(decryptedReq.getColor());
        category.setProductCount(0);
        category.setServiceCount(0);
        
        // Save category
        ProductCategory savedCategory = categoryRepo.save(category);
        log.info("Category created successfully with ID: {}", savedCategory.getId());
        
        CategoryResponse response = mapToResponse(savedCategory);
        
        // Encrypt response before returning
        return encryptionSvc.encryptCategoryResponse(response);
    }

    /**
     * Get category by ID
     * Encrypts response before returning
     */
    @Transactional(readOnly = true)
    public CategoryResponse getCategoryById(UUID id) {
        log.info("Retrieving category with ID: {}", id);
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        ProductCategory category = categoryRepo.findByIdAndBusinessId(id, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Category not found: " + id));
        
        CategoryResponse response = mapToResponse(category);
        
        // Encrypt response before returning
        return encryptionSvc.encryptCategoryResponse(response);
    }

    /**
     * Update category
     * Decrypts incoming request and encrypts outgoing response
     */
    public CategoryResponse updateCategory(UUID id, UpdateCategoryRequest request) {
        log.info("Updating category with ID: {}", id);
        
        // Decrypt incoming request
        UpdateCategoryRequest decryptedReq = encryptionSvc.decryptUpdateCategoryRequest(request);
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        ProductCategory category = categoryRepo.findByIdAndBusinessId(id, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Category not found: " + id));
        
        // Update name if provided
        if (decryptedReq.getName() != null && !decryptedReq.getName().trim().isEmpty()) {
            // Check for duplicate name (excluding current category)
            categoryRepo.findByNameAndBusinessId(decryptedReq.getName(), businessId)
                    .ifPresent(existing -> {
                        if (!existing.getId().equals(id)) {
                            throw new IllegalArgumentException("Category name already exists: " + decryptedReq.getName());
                        }
                    });
            category.setName(decryptedReq.getName());
        }
        
        // Update code if provided
        if (decryptedReq.getCode() != null) {
            if (!decryptedReq.getCode().trim().isEmpty()) {
                categoryRepo.findByBusinessIdAndCode(businessId, decryptedReq.getCode())
                        .ifPresent(existing -> {
                            if (!existing.getId().equals(id)) {
                                throw new IllegalArgumentException("Category code already exists: " + decryptedReq.getCode());
                            }
                        });
            }
            category.setCode(decryptedReq.getCode());
        }
        
        // Update other fields if provided
        if (decryptedReq.getDescription() != null) {
            category.setDescription(decryptedReq.getDescription());
        }
        
        if (decryptedReq.getParentId() != null) {
            // Prevent circular reference
            if (decryptedReq.getParentId().equals(id)) {
                throw new IllegalArgumentException("Category cannot be its own parent");
            }
            validateParentCategory(decryptedReq.getParentId(), businessId);
            category.setParentId(decryptedReq.getParentId());
        }
        
        if (decryptedReq.getSortOrder() != null) {
            category.setSortOrder(decryptedReq.getSortOrder());
        }
        
        if (decryptedReq.getIsActive() != null) {
            category.setIsActive(decryptedReq.getIsActive());
        }
        
        if (decryptedReq.getIcon() != null) {
            category.setIcon(decryptedReq.getIcon());
        }
        
        if (decryptedReq.getColor() != null) {
            category.setColor(decryptedReq.getColor());
        }
        
        ProductCategory updatedCategory = categoryRepo.save(category);
        log.info("Category updated successfully");
        
        CategoryResponse response = mapToResponse(updatedCategory);
        
        // Encrypt response before returning
        return encryptionSvc.encryptCategoryResponse(response);
    }

    /**
     * Delete category
     */
    public void deleteCategory(UUID id) {
        log.info("Deleting category with ID: {}", id);
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        ProductCategory category = categoryRepo.findByIdAndBusinessId(id, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Category not found: " + id));
        
        // Check if category has products/services
        if ((category.getProductCount() != null && category.getProductCount() > 0) ||
            (category.getServiceCount() != null && category.getServiceCount() > 0)) {
            throw new IllegalStateException("Cannot delete category with associated products or services");
        }
        
        // Check if category has child categories
        List<ProductCategory> childCategories = categoryRepo.findByBusinessIdAndParentId(businessId, id);
        if (!childCategories.isEmpty()) {
            throw new IllegalStateException("Cannot delete category with child categories");
        }
        
        categoryRepo.delete(category);
        log.info("Category deleted successfully");
    }

    /**
     * List categories with pagination
     * Encrypts category responses before returning
     */
    @Transactional(readOnly = true)
    public CategoryListResponse listCategories(Pageable pageable) {
        log.info("Listing categories with pagination");
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        Page<ProductCategory> categories = categoryRepo.findByBusinessIdOrderBySortOrderAscNameAsc(businessId, pageable);
        
        List<CategoryResponse> categoryResponses = categories.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        
        // Encrypt all categories before returning
        List<CategoryResponse> encryptedCategories = encryptionSvc.encryptCategoryResponseList(categoryResponses);
        
        return CategoryListResponse.builder()
                .categories(encryptedCategories)
                .totalElements(categories.getTotalElements())
                .totalPages(categories.getTotalPages())
                .currentPage(categories.getNumber())
                .pageSize(categories.getSize())
                .build();
    }

    /**
     * List all categories without pagination
     * Encrypts category responses before returning
     */
    @Transactional(readOnly = true)
    public List<CategoryResponse> listAllCategories() {
        log.info("Listing all categories");
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        List<ProductCategory> categories = categoryRepo.findByBusinessId(businessId);
        
        List<CategoryResponse> categoryResponses = categories.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        
        // Encrypt all categories before returning
        return encryptionSvc.encryptCategoryResponseList(categoryResponses);
    }

    /**
     * Search categories by name
     * Encrypts category responses before returning
     */
    @Transactional(readOnly = true)
    public List<CategoryResponse> searchCategories(String query) {
        log.info("Searching categories with query: {}", query);
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        List<ProductCategory> categories = categoryRepo.searchByBusinessIdAndName(businessId, query);
        
        List<CategoryResponse> categoryResponses = categories.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        
        // Encrypt all categories before returning
        return encryptionSvc.encryptCategoryResponseList(categoryResponses);
    }

    /**
     * Get categories by parent ID
     * Encrypts category responses before returning
     */
    @Transactional(readOnly = true)
    public List<CategoryResponse> getCategoriesByParent(UUID parentId) {
        log.info("Getting categories by parent ID: {}", parentId);
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        List<ProductCategory> categories = categoryRepo.findByBusinessIdAndParentId(businessId, parentId);
        
        List<CategoryResponse> categoryResponses = categories.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        
        // Encrypt all categories before returning
        return encryptionSvc.encryptCategoryResponseList(categoryResponses);
    }

    /**
     * Validate parent category exists
     */
    private void validateParentCategory(UUID parentId, UUID businessId) {
        if (!categoryRepo.findByIdAndBusinessId(parentId, businessId).isPresent()) {
            throw new IllegalArgumentException("Parent category not found: " + parentId);
        }
    }

    /**
     * Map ProductCategory entity to CategoryResponse DTO
     */
    private CategoryResponse mapToResponse(ProductCategory category) {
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
                .createdAt(category.getCreatedAt())
                .updatedAt(category.getUpdatedAt())
                .build();
    }
}

