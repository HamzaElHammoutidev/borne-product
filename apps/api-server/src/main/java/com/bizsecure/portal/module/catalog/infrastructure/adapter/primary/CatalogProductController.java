package com.bizsecure.portal.module.catalog.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.common.idempotency.Idempotent;
import com.bizsecure.portal.module.catalog.application.dto.*;
import com.bizsecure.portal.module.catalog.application.port.primary.ProductUseCase;
import com.bizsecure.portal.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/**
 * Catalog Product REST Controller
 * Handles HTTP requests for product management within the catalog module
 * Enterprise features: Idempotency, RFC-7807 errors, tenant isolation
 */
@RestController
@RequestMapping("/v1/catalog/products")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Catalog - Products", description = "APIs for managing products and services")
public class CatalogProductController extends BaseController {
    
    private final ProductUseCase productUseCase;
    private final SecurityUtils securityUtils;
    
    /**
     * Create a new product
     */
    @PostMapping
    // @Idempotent annotation temporarily disabled due to H2 table schema issues
    // TODO: Re-enable once idempotency_keys table is properly created in H2
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Create product", description = "Creates a new product")
    public ResponseEntity<ApiResponse<ProductResponse>> createProduct(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Valid @RequestBody CreateProductRequest request) {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            log.info("Creating product: {} for business: {}", request.getName(), businessId);
            
            // Ensure business ID matches
            request.setBusinessId(businessId);
            
            ProductResponse product = productUseCase.createProduct(request, userId);
            log.info("Product created successfully: {}", product.getId());
            
            return createdResponse("Product created successfully", product);
        } catch (IllegalArgumentException e) {
            log.error("Validation error creating product: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error creating product", e);
            return errorResponse("Failed to create product: " + e.getMessage());
        }
    }
    
    /**
     * Update a product
     */
    @PutMapping("/{id}")
    // @Idempotent annotation temporarily disabled due to H2 table schema issues
    // TODO: Re-enable once idempotency_keys table is properly created in H2
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Update product", description = "Updates an existing product")
    public ResponseEntity<ApiResponse<ProductResponse>> updateProduct(
            @Parameter(description = "Product ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Valid @RequestBody UpdateProductRequest request) {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            log.info("Updating product: {} for business: {}", id, businessId);
            
            ProductResponse product = productUseCase.updateProduct(id, request, userId);
            log.info("Product updated successfully: {}", id);
            
            return successResponse("Product updated successfully", product);
        } catch (IllegalArgumentException e) {
            log.error("Validation error updating product: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error updating product: {}", id, e);
            return errorResponse("Failed to update product: " + e.getMessage());
        }
    }
    
    /**
     * Get product by ID
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "Get product", description = "Retrieves a product by ID")
    public ResponseEntity<ApiResponse<ProductResponse>> getProduct(
            @Parameter(description = "Product ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Fetching product: {} for business: {}", id, businessId);
            
            ProductResponse product = productUseCase.getProductById(id, businessId);
            return successResponse("Product retrieved successfully", product);
        } catch (Exception e) {
            log.error("Error fetching product: {}", id, e);
            return errorResponse("Failed to retrieve product: " + e.getMessage());
        }
    }
    
    /**
     * List products with pagination and filtering
     * For SUPERADMIN: If X-Business-Id is not provided, returns all products across all businesses
     * For ADMIN/USER: X-Business-Id is required for tenant isolation
     */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "List products", description = "Retrieves paginated list of products with optional filters. Superadmin can omit X-Business-Id to see all products.")
    public ResponseEntity<ApiResponse<Page<ProductResponse>>> listProducts(
            @Parameter(description = "Business context (optional for superadmin)") 
            @RequestHeader(value = "X-Business-Id", required = false) UUID businessId,
            @Parameter(description = "Page number (0-based)") 
            @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") 
            @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Sort field") 
            @RequestParam(defaultValue = "name") String sortBy,
            @Parameter(description = "Sort direction") 
            @RequestParam(defaultValue = "asc") String sortDirection,
            @Parameter(description = "Search query") 
            @RequestParam(required = false) String q,
            @Parameter(description = "Product type (product/service)") 
            @RequestParam(required = false) String type,
            @Parameter(description = "Status (active/inactive)") 
            @RequestParam(required = false) String status,
            @Parameter(description = "Category") 
            @RequestParam(required = false) String category,
            @Parameter(description = "Stock filter (low/negative/ok)") 
            @RequestParam(required = false) String stockFilter,
            @Parameter(description = "Supplier filter") 
            @RequestParam(required = false) String supplier) {
        try {
            String userRole = securityUtils.getCurrentUserRole();
            boolean isSuperAdmin = "ROLE_SUPERADMIN".equals(userRole);
            
            // For non-superadmin users, businessId is required
            if (!isSuperAdmin && businessId == null) {
                log.warn("Non-superadmin user attempted to list products without business ID");
                return errorResponse("Business ID is required for this operation");
            }
            
            Sort sort = Sort.by(Sort.Direction.fromString(sortDirection), sortBy);
            Pageable pageable = PageRequest.of(page, size, sort);
            
            Page<ProductResponse> products;
            
            // Check if any filters are applied
            boolean hasFilters = (q != null && !q.trim().isEmpty()) || 
                                type != null || 
                                status != null || 
                                category != null || 
                                stockFilter != null ||
                                supplier != null;
            
            if (hasFilters) {
                // Use search with filters
                ProductSearchRequest searchRequest = new ProductSearchRequest();
                searchRequest.setBusinessId(businessId);
                searchRequest.setQuery(q);
                searchRequest.setType(type);
                searchRequest.setCategory(category);
                searchRequest.setSupplier(supplier);
                
                // Handle status filter
                if (status != null) {
                    searchRequest.setIsActive("active".equalsIgnoreCase(status));
                }
                
                // Handle stock filter
                if (stockFilter != null) {
                    switch (stockFilter.toLowerCase()) {
                        case "low":
                            searchRequest.setLowStockOnly(true);
                            break;
                        case "negative":
                        case "rupture":
                            searchRequest.setOutOfStockOnly(true);
                            break;
                        case "ok":
                            // Need to filter for products with good stock
                            searchRequest.setInStockOnly(true);
                            break;
                    }
                }
                
                log.debug("Searching products with filters - business: {}, type: {}, status: {}, category: {}, stockFilter: {}, supplier: {}, query: {}", 
                         businessId, type, status, category, stockFilter, supplier, q);
                products = productUseCase.searchProducts(searchRequest, pageable);
            } else {
                // No filters, use regular list
                if (businessId != null) {
                    // Specific business context
                    log.debug("Listing products for business: {} - page: {}, size: {}", businessId, page, size);
                    products = productUseCase.listProductsByBusiness(businessId, pageable);
                } else {
                    // Superadmin viewing all products across all businesses
                    log.debug("Superadmin listing ALL products across all businesses - page: {}, size: {}", page, size);
                    products = productUseCase.listAllProducts(pageable);
                }
            }
            
            return successResponse("Products retrieved successfully", products);
        } catch (Exception e) {
            log.error("Error listing products", e);
            return errorResponse("Failed to retrieve products: " + e.getMessage());
        }
    }
    
    /**
     * Search products with filters
     */
    @PostMapping("/search")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "Search products", description = "Searches products with advanced filters")
    public ResponseEntity<ApiResponse<Page<ProductResponse>>> searchProducts(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Valid @RequestBody ProductSearchRequest request,
            @Parameter(description = "Page number (0-based)") 
            @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") 
            @RequestParam(defaultValue = "20") int size) {
        try {
            log.debug("Searching products for business: {}", businessId);
            
            request.setBusinessId(businessId);
            Pageable pageable = PageRequest.of(page, size);
            
            Page<ProductResponse> products = productUseCase.searchProducts(request, pageable);
            return successResponse("Search completed successfully", products);
        } catch (Exception e) {
            log.error("Error searching products for business: {}", businessId, e);
            return errorResponse("Failed to search products: " + e.getMessage());
        }
    }
    
    /**
     * Delete product (soft delete)
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Delete product", description = "Soft deletes a product")
    public ResponseEntity<ApiResponse<Void>> deleteProduct(
            @Parameter(description = "Product ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            log.info("Deleting product: {} for business: {}", id, businessId);
            
            productUseCase.deleteProduct(id, businessId, userId);
            log.info("Product deleted successfully: {}", id);
            
            return successResponse("Product deleted successfully", null);
        } catch (Exception e) {
            log.error("Error deleting product: {}", id, e);
            return errorResponse("Failed to delete product: " + e.getMessage());
        }
    }
    
    /**
     * Activate product
     */
    @PostMapping("/{id}/activate")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Activate product", description = "Activates a deactivated product")
    public ResponseEntity<ApiResponse<Void>> activateProduct(
            @Parameter(description = "Product ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.info("Activating product: {} for business: {}", id, businessId);
            
            productUseCase.activateProduct(id, businessId);
            return successResponse("Product activated successfully", null);
        } catch (Exception e) {
            log.error("Error activating product: {}", id, e);
            return errorResponse("Failed to activate product: " + e.getMessage());
        }
    }
    
    /**
     * Deactivate product
     */
    @PostMapping("/{id}/deactivate")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Deactivate product", description = "Deactivates a product")
    public ResponseEntity<ApiResponse<Void>> deactivateProduct(
            @Parameter(description = "Product ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.info("Deactivating product: {} for business: {}", id, businessId);
            
            productUseCase.deactivateProduct(id, businessId);
            return successResponse("Product deactivated successfully", null);
        } catch (Exception e) {
            log.error("Error deactivating product: {}", id, e);
            return errorResponse("Failed to deactivate product: " + e.getMessage());
        }
    }
    
    /**
     * Adjust product stock
     */
    @PostMapping("/{id}/stock/adjust")
    @Idempotent(required = true)
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Adjust stock", description = "Adjusts product stock quantity with idempotency")
    public ResponseEntity<ApiResponse<Void>> adjustStock(
            @Parameter(description = "Product ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Parameter(description = "Stock adjustment") 
            @RequestParam Integer adjustment,
            @Parameter(description = "Reason for adjustment") 
            @RequestParam(required = false) String reason) {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            log.info("Adjusting stock for product: {} by: {}", id, adjustment);
            
            productUseCase.adjustStock(id, adjustment, reason, userId);
            return successResponse("Stock adjusted successfully", null);
        } catch (Exception e) {
            log.error("Error adjusting stock for product: {}", id, e);
            return errorResponse("Failed to adjust stock: " + e.getMessage());
        }
    }
    
    /**
     * Get product statistics
     * For SUPERADMIN: If X-Business-Id is not provided, returns aggregated stats across all businesses
     * For ADMIN: X-Business-Id is required for tenant isolation
     */
    @GetMapping("/stats")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Product statistics", description = "Retrieves product statistics. Superadmin can omit X-Business-Id to see global stats.")
    public ResponseEntity<ApiResponse<ProductStatsResponse>> getProductStats(
            @Parameter(description = "Business context (optional for superadmin)") 
            @RequestHeader(value = "X-Business-Id", required = false) UUID businessId) {
        try {
            String userRole = securityUtils.getCurrentUserRole();
            boolean isSuperAdmin = "ROLE_SUPERADMIN".equals(userRole);
            
            // For non-superadmin users, businessId is required
            if (!isSuperAdmin && businessId == null) {
                log.warn("Non-superadmin user attempted to fetch product stats without business ID");
                return errorResponse("Business ID is required for this operation");
            }
            
            ProductStatsResponse stats;
            if (businessId != null) {
                // Specific business stats
                log.debug("Fetching product statistics for business: {}", businessId);
                stats = productUseCase.getProductStats(businessId);
            } else {
                // Superadmin viewing global stats across all businesses
                log.debug("Superadmin fetching global product statistics across all businesses");
                stats = productUseCase.getGlobalProductStats();
            }
            
            return successResponse("Statistics retrieved successfully", stats);
        } catch (Exception e) {
            log.error("Error fetching product statistics", e);
            return errorResponse("Failed to retrieve statistics: " + e.getMessage());
        }
    }
}

