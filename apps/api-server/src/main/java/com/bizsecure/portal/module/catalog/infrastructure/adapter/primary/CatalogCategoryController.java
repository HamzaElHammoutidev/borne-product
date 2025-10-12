package com.bizsecure.portal.module.catalog.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.common.idempotency.Idempotent;
import com.bizsecure.portal.module.catalog.application.dto.*;
import com.bizsecure.portal.module.catalog.application.port.primary.CategoryUseCase;
import com.bizsecure.portal.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * Catalog Category REST Controller
 * Handles HTTP requests for category management within the catalog module
 * Enterprise features: Idempotency, RFC-7807 errors, tenant isolation, hierarchical support
 */
@RestController
@RequestMapping("/v1/catalog/categories")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Catalog - Categories", description = "APIs for managing product categories with hierarchical support")
public class CatalogCategoryController extends BaseController {
    
    private final CategoryUseCase categoryUseCase;
    private final SecurityUtils securityUtils;
    
    /**
     * Create a new category
     */
    @PostMapping
    @Idempotent(required = true)
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Create category", description = "Creates a new category with idempotency support")
    public ResponseEntity<ApiResponse<CategoryResponse>> createCategory(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Valid @RequestBody CreateCategoryRequest request) {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            log.info("Creating category: {} for business: {}", request.getName(), businessId);
            
            // Ensure business ID matches
            request.setBusinessId(businessId);
            
            CategoryResponse category = categoryUseCase.createCategory(request, userId);
            log.info("Category created successfully: {}", category.getId());
            
            return createdResponse("Category created successfully", category);
        } catch (IllegalArgumentException e) {
            log.error("Validation error creating category: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error creating category", e);
            return errorResponse("Failed to create category: " + e.getMessage());
        }
    }
    
    /**
     * Update a category
     */
    @PutMapping("/{id}")
    @Idempotent(required = true)
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Update category", description = "Updates an existing category with idempotency support")
    public ResponseEntity<ApiResponse<CategoryResponse>> updateCategory(
            @Parameter(description = "Category ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Valid @RequestBody UpdateCategoryRequest request) {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            log.info("Updating category: {} for business: {}", id, businessId);
            
            CategoryResponse category = categoryUseCase.updateCategory(id, request, userId);
            log.info("Category updated successfully: {}", id);
            
            return successResponse("Category updated successfully", category);
        } catch (IllegalArgumentException e) {
            log.error("Validation error updating category: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error updating category: {}", id, e);
            return errorResponse("Failed to update category: " + e.getMessage());
        }
    }
    
    /**
     * Get category by ID
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "Get category", description = "Retrieves a category by ID")
    public ResponseEntity<ApiResponse<CategoryResponse>> getCategory(
            @Parameter(description = "Category ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Fetching category: {} for business: {}", id, businessId);
            
            CategoryResponse category = categoryUseCase.getCategoryById(id, businessId);
            return successResponse("Category retrieved successfully", category);
        } catch (Exception e) {
            log.error("Error fetching category: {}", id, e);
            return errorResponse("Failed to retrieve category: " + e.getMessage());
        }
    }
    
    /**
     * List all categories
     */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "List categories", description = "Retrieves all categories (flat list)")
    public ResponseEntity<ApiResponse<List<CategoryResponse>>> listCategories(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Listing categories for business: {}", businessId);
            
            List<CategoryResponse> categories = categoryUseCase.listCategories(businessId);
            return successResponse("Categories retrieved successfully", categories);
        } catch (Exception e) {
            log.error("Error listing categories for business: {}", businessId, e);
            return errorResponse("Failed to retrieve categories: " + e.getMessage());
        }
    }
    
    /**
     * Get category tree (hierarchical structure)
     */
    @GetMapping("/tree")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "Get category tree", description = "Retrieves categories as hierarchical tree structure")
    public ResponseEntity<ApiResponse<List<CategoryTreeResponse>>> getCategoryTree(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Building category tree for business: {}", businessId);
            
            List<CategoryTreeResponse> tree = categoryUseCase.getCategoryTree(businessId);
            return successResponse("Category tree retrieved successfully", tree);
        } catch (Exception e) {
            log.error("Error building category tree for business: {}", businessId, e);
            return errorResponse("Failed to retrieve category tree: " + e.getMessage());
        }
    }
    
    /**
     * Get categories by parent ID
     */
    @GetMapping("/parent/{parentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "Get child categories", description = "Retrieves categories by parent ID")
    public ResponseEntity<ApiResponse<List<CategoryResponse>>> getCategoriesByParent(
            @Parameter(description = "Parent category ID") @PathVariable UUID parentId,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Fetching categories by parent: {} for business: {}", parentId, businessId);
            
            List<CategoryResponse> categories = categoryUseCase.getCategoriesByParent(parentId, businessId);
            return successResponse("Child categories retrieved successfully", categories);
        } catch (Exception e) {
            log.error("Error fetching categories by parent: {}", parentId, e);
            return errorResponse("Failed to retrieve child categories: " + e.getMessage());
        }
    }
    
    /**
     * Get root categories (no parent)
     */
    @GetMapping("/root")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "Get root categories", description = "Retrieves top-level categories (without parent)")
    public ResponseEntity<ApiResponse<List<CategoryResponse>>> getRootCategories(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Fetching root categories for business: {}", businessId);
            
            List<CategoryResponse> categories = categoryUseCase.getCategoriesByParent(null, businessId);
            return successResponse("Root categories retrieved successfully", categories);
        } catch (Exception e) {
            log.error("Error fetching root categories for business: {}", businessId, e);
            return errorResponse("Failed to retrieve root categories: " + e.getMessage());
        }
    }
    
    /**
     * Delete category (soft delete)
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Delete category", description = "Soft deletes a category (fails if has children)")
    public ResponseEntity<ApiResponse<Void>> deleteCategory(
            @Parameter(description = "Category ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            log.info("Deleting category: {} for business: {}", id, businessId);
            
            categoryUseCase.deleteCategory(id, businessId, userId);
            log.info("Category deleted successfully: {}", id);
            
            return successResponse("Category deleted successfully", null);
        } catch (Exception e) {
            log.error("Error deleting category: {}", id, e);
            return errorResponse("Failed to delete category: " + e.getMessage());
        }
    }
    
    /**
     * Activate category
     */
    @PostMapping("/{id}/activate")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Activate category", description = "Activates a deactivated category")
    public ResponseEntity<ApiResponse<Void>> activateCategory(
            @Parameter(description = "Category ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.info("Activating category: {} for business: {}", id, businessId);
            
            categoryUseCase.activateCategory(id, businessId);
            return successResponse("Category activated successfully", null);
        } catch (Exception e) {
            log.error("Error activating category: {}", id, e);
            return errorResponse("Failed to activate category: " + e.getMessage());
        }
    }
    
    /**
     * Deactivate category
     */
    @PostMapping("/{id}/deactivate")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Deactivate category", description = "Deactivates a category")
    public ResponseEntity<ApiResponse<Void>> deactivateCategory(
            @Parameter(description = "Category ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.info("Deactivating category: {} for business: {}", id, businessId);
            
            categoryUseCase.deactivateCategory(id, businessId);
            return successResponse("Category deactivated successfully", null);
        } catch (Exception e) {
            log.error("Error deactivating category: {}", id, e);
            return errorResponse("Failed to deactivate category: " + e.getMessage());
        }
    }
}

