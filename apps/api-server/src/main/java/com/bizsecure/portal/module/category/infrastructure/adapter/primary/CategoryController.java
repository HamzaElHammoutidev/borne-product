package com.bizsecure.portal.module.category.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.module.category.application.dto.*;
import com.bizsecure.portal.module.category.application.service.CategoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * REST Controller for Category Management
 * Handles CRUD operations for product categories
 * 
 * Enterprise Features:
 * - Encrypted data transmission for sensitive fields
 * - Context-based business filtering
 * - Hierarchical category support
 * - Role-based access control
 * - Comprehensive validation
 */
@RestController
@RequestMapping("/categories")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Category Management", description = "APIs for managing product categories")
public class CategoryController extends BaseController {

    private final CategoryService categoryService;

    /**
     * Create a new category
     */
    @PostMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    @Operation(summary = "Create a new category", description = "Creates a new product category with encrypted data")
    public ResponseEntity<ApiResponse<CategoryResponse>> createCategory(
            @Valid @RequestBody CreateCategoryRequest request) {
        try {
            log.info("Creating category");
            CategoryResponse category = categoryService.createCategory(request);
            log.info("Category created successfully with ID: {}", category.getId());
            return createdResponse("Category created successfully", category);
        } catch (IllegalArgumentException e) {
            log.error("Validation error creating category: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error creating category: {}", e.getMessage(), e);
            return errorResponse("Failed to create category");
        }
    }

    /**
     * Get a category by ID
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN') or hasRole('USER')")
    @Operation(summary = "Get category by ID", description = "Retrieves a category by its ID with encrypted data")
    public ResponseEntity<ApiResponse<CategoryResponse>> getCategory(
            @Parameter(description = "Category ID") @PathVariable UUID id) {
        try {
            log.info("Retrieving category with ID: {}", id);
            CategoryResponse category = categoryService.getCategoryById(id);
            return successResponse("Category retrieved successfully", category);
        } catch (IllegalArgumentException e) {
            log.error("Category not found: {}", e.getMessage());
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (Exception e) {
            log.error("Error retrieving category: {}", e.getMessage(), e);
            return errorResponse("Failed to retrieve category");
        }
    }

    /**
     * Update a category
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    @Operation(summary = "Update category", description = "Updates an existing category with encrypted data")
    public ResponseEntity<ApiResponse<CategoryResponse>> updateCategory(
            @Parameter(description = "Category ID") @PathVariable UUID id,
            @Valid @RequestBody UpdateCategoryRequest request) {
        try {
            log.info("Updating category with ID: {}", id);
            CategoryResponse category = categoryService.updateCategory(id, request);
            log.info("Category updated successfully");
            return successResponse("Category updated successfully", category);
        } catch (IllegalArgumentException e) {
            log.error("Validation error updating category: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error updating category: {}", e.getMessage(), e);
            return errorResponse("Failed to update category");
        }
    }

    /**
     * Delete a category
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    @Operation(summary = "Delete category", description = "Deletes a category (only if no products/services are assigned)")
    public ResponseEntity<ApiResponse<Void>> deleteCategory(
            @Parameter(description = "Category ID") @PathVariable UUID id) {
        try {
            log.info("Deleting category with ID: {}", id);
            categoryService.deleteCategory(id);
            log.info("Category deleted successfully");
            return successResponse("Category deleted successfully", null);
        } catch (IllegalArgumentException e) {
            log.error("Category not found: {}", e.getMessage());
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (IllegalStateException e) {
            log.error("Cannot delete category: {}", e.getMessage());
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.CONFLICT);
        } catch (Exception e) {
            log.error("Error deleting category: {}", e.getMessage(), e);
            return errorResponse("Failed to delete category");
        }
    }

    /**
     * List all categories with pagination
     */
    @GetMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN') or hasRole('USER')")
    @Operation(summary = "List categories", description = "Retrieves a paginated list of categories with encrypted data")
    public ResponseEntity<ApiResponse<CategoryListResponse>> listCategories(
            @Parameter(description = "Page number (0-based)") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "50") int size,
            @Parameter(description = "Sort field") @RequestParam(defaultValue = "sortOrder") String sortBy,
            @Parameter(description = "Sort direction") @RequestParam(defaultValue = "asc") String sortDirection) {
        try {
            log.info("Listing categories - page: {}, size: {}, sort: {} {}", page, size, sortBy, sortDirection);
            
            Sort sort = Sort.by(Sort.Direction.fromString(sortDirection), sortBy);
            Pageable pageable = PageRequest.of(page, size, sort);
            CategoryListResponse response = categoryService.listCategories(pageable);
            
            return successResponse("Categories retrieved successfully", response);
        } catch (Exception e) {
            log.error("Error listing categories: {}", e.getMessage(), e);
            return errorResponse("Failed to retrieve categories");
        }
    }

    /**
     * List all categories without pagination
     */
    @GetMapping("/all")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN') or hasRole('USER')")
    @Operation(summary = "List all categories", description = "Retrieves all categories without pagination")
    public ResponseEntity<ApiResponse<List<CategoryResponse>>> listAllCategories() {
        try {
            log.info("Listing all categories");
            List<CategoryResponse> categories = categoryService.listAllCategories();
            return successResponse("Categories retrieved successfully", categories);
        } catch (Exception e) {
            log.error("Error listing all categories: {}", e.getMessage(), e);
            return errorResponse("Failed to retrieve categories");
        }
    }

    /**
     * Search categories by name
     */
    @GetMapping("/search")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN') or hasRole('USER')")
    @Operation(summary = "Search categories", description = "Searches categories by name pattern")
    public ResponseEntity<ApiResponse<List<CategoryResponse>>> searchCategories(
            @Parameter(description = "Search query") @RequestParam String query) {
        try {
            log.info("Searching categories with query: {}", query);
            List<CategoryResponse> categories = categoryService.searchCategories(query);
            return successResponse("Categories search completed successfully", categories);
        } catch (Exception e) {
            log.error("Error searching categories: {}", e.getMessage(), e);
            return errorResponse("Failed to search categories");
        }
    }

    /**
     * Get categories by parent ID (hierarchical support)
     */
    @GetMapping("/parent/{parentId}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN') or hasRole('USER')")
    @Operation(summary = "Get categories by parent", description = "Retrieves child categories for a given parent category")
    public ResponseEntity<ApiResponse<List<CategoryResponse>>> getCategoriesByParent(
            @Parameter(description = "Parent category ID") @PathVariable UUID parentId) {
        try {
            log.info("Getting categories by parent ID: {}", parentId);
            List<CategoryResponse> categories = categoryService.getCategoriesByParent(parentId);
            return successResponse("Child categories retrieved successfully", categories);
        } catch (Exception e) {
            log.error("Error getting categories by parent: {}", e.getMessage(), e);
            return errorResponse("Failed to retrieve child categories");
        }
    }

    /**
     * Get root categories (categories without parent)
     */
    @GetMapping("/root")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN') or hasRole('USER')")
    @Operation(summary = "Get root categories", description = "Retrieves top-level categories (without parent)")
    public ResponseEntity<ApiResponse<List<CategoryResponse>>> getRootCategories() {
        try {
            log.info("Getting root categories");
            List<CategoryResponse> categories = categoryService.getCategoriesByParent(null);
            return successResponse("Root categories retrieved successfully", categories);
        } catch (Exception e) {
            log.error("Error getting root categories: {}", e.getMessage(), e);
            return errorResponse("Failed to retrieve root categories");
        }
    }
}

