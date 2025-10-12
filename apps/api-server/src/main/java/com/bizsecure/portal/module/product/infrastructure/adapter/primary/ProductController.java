package com.bizsecure.portal.module.product.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.entity.ProductType;
import com.bizsecure.portal.module.product.application.dto.*;
import com.bizsecure.portal.module.product.application.service.ProductService;
import com.bizsecure.portal.security.SecurityUtils;
import com.bizsecure.portal.security.JwtService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.UUID;

/**
 * REST Controller for Product Management
 * Handles CRUD operations, search, stock management, and statistics
 * 
 * Implements context-based filtering:
 * - Regular users: Automatically filtered by their business context from JWT
 * - SuperAdmin: Can view any enterprise by passing X-Enterprise-Context header
 */
@RestController
@RequestMapping("/products")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Product Management", description = "APIs for managing products and services")
public class ProductController extends BaseController {

    private final ProductService productService;
    private final SecurityUtils securityUtils;
    private final JwtService jwtService;

    /**
     * Create a new product
     */
    @PostMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    @Operation(summary = "Create a new product", description = "Creates a new product or service")
    public ResponseEntity<ApiResponse<ProductResponse>> createProduct(
            @Valid @RequestBody CreateProductRequest request) {
        try {
            log.info("Creating product: {}", request.getName());
            ProductResponse product = productService.createProduct(request);
            log.info("Product created successfully with ID: {}", product.getId());
            return createdResponse("Product created successfully", product);
        } catch (Exception e) {
            log.error("Error creating product: {}", e.getMessage(), e);
            return errorResponse("Failed to create product");
        }
    }

    /**
     * Get a product by ID
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN') or hasRole('USER')")
    @Operation(summary = "Get product by ID", description = "Retrieves a product by its ID")
    public ResponseEntity<ApiResponse<ProductResponse>> getProduct(
            @Parameter(description = "Product ID") @PathVariable UUID id) {
        try {
            log.info("Retrieving product with ID: {}", id);
            ProductResponse product = productService.getProductById(id);
            return successResponse("Product retrieved successfully", product);
        } catch (Exception e) {
            log.error("Error retrieving product: {}", e.getMessage(), e);
            return errorResponse("Failed to retrieve product");
        }
    }

    /**
     * Update a product
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    @Operation(summary = "Update product", description = "Updates an existing product")
    public ResponseEntity<ApiResponse<ProductResponse>> updateProduct(
            @Parameter(description = "Product ID") @PathVariable UUID id,
            @Valid @RequestBody UpdateProductRequest request) {
        try {
            log.info("Updating product with ID: {}", id);
            ProductResponse product = productService.updateProduct(id, request);
            log.info("Product updated successfully");
            return successResponse("Product updated successfully", product);
        } catch (Exception e) {
            log.error("Error updating product: {}", e.getMessage(), e);
            return errorResponse("Failed to update product");
        }
    }

    /**
     * Delete a product
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    @Operation(summary = "Delete product", description = "Deletes a product (soft delete)")
    public ResponseEntity<ApiResponse<Void>> deleteProduct(
            @Parameter(description = "Product ID") @PathVariable UUID id) {
        try {
            log.info("Deleting product with ID: {}", id);
            productService.deleteProduct(id);
            log.info("Product deleted successfully");
            return successResponse("Product deleted successfully");
        } catch (Exception e) {
            log.error("Error deleting product: {}", e.getMessage(), e);
            return errorResponse("Failed to delete product");
        }
    }

    /**
     * List all products with pagination
     * Supports context-based filtering via X-Enterprise-Context header for SuperAdmin
     */
    @GetMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN') or hasRole('USER')")
    @Operation(summary = "List products", description = "Retrieves a paginated list of products filtered by business context")
    public ResponseEntity<ApiResponse<ProductListResponse>> listProducts(
            @Parameter(description = "Enterprise context for SuperAdmin (optional)") 
            @RequestHeader(value = "X-Enterprise-Context", required = false) String enterpriseContext,
            @Parameter(description = "Page number (0-based)") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Sort field") @RequestParam(defaultValue = "name") String sortBy,
            @Parameter(description = "Sort direction") @RequestParam(defaultValue = "asc") String sortDirection) {
        try {
            UUID businessId = getBusinessContext(enterpriseContext);
            log.info("Listing products for business: {} - page: {}, size: {}, sort: {} {}", 
                     businessId, page, size, sortBy, sortDirection);
            
            Sort sort = Sort.by(Sort.Direction.fromString(sortDirection), sortBy);
            Pageable pageable = PageRequest.of(page, size, sort);
            ProductListResponse response = productService.listProductsByBusiness(businessId, pageable);
            return successResponse("Products retrieved successfully", response);
        } catch (SecurityException e) {
            log.error("Security error listing products: {}", e.getMessage());
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.FORBIDDEN);
        } catch (Exception e) {
            log.error("Error listing products: {}", e.getMessage(), e);
            return errorResponse("Failed to retrieve products");
        }
    }

    /**
     * Search products with filters
     */
    @PostMapping("/search")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN') or hasRole('USER')")
    @Operation(summary = "Search products", description = "Searches products with advanced filters")
    public ResponseEntity<ApiResponse<ProductListResponse>> searchProducts(
            @Valid @RequestBody ProductSearchRequest searchRequest) {
        try {
            log.info("Searching products with filters: {}", searchRequest);
            ProductListResponse response = productService.searchProducts(searchRequest);
            return successResponse("Product search completed successfully", response);
        } catch (Exception e) {
            log.error("Error searching products: {}", e.getMessage(), e);
            return errorResponse("Failed to search products");
        }
    }

    /**
     * Get products by type (PRODUCT or SERVICE)
     */
    @GetMapping("/type/{type}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN') or hasRole('USER')")
    @Operation(summary = "Get products by type", description = "Retrieves products filtered by type")
    public ResponseEntity<ApiResponse<ProductListResponse>> getProductsByType(
            @Parameter(description = "Product type") @PathVariable ProductType type,
            @Parameter(description = "Page number") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Sort field") @RequestParam(defaultValue = "name") String sortBy,
            @Parameter(description = "Sort direction") @RequestParam(defaultValue = "asc") String sortDirection) {
        try {
            log.info("Getting products by type: {}", type);
            Sort sort = Sort.by(Sort.Direction.fromString(sortDirection), sortBy);
            Pageable pageable = PageRequest.of(page, size, sort);
            ProductListResponse response = productService.getProductsByType(type, pageable);
            return successResponse("Products retrieved successfully", response);
        } catch (Exception e) {
            log.error("Error getting products by type: {}", e.getMessage(), e);
            return errorResponse("Failed to retrieve products by type");
        }
    }

    /**
     * Get product statistics
     * Supports context-based filtering via X-Enterprise-Context header for SuperAdmin
     */
    @GetMapping("/stats")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    @Operation(summary = "Get product statistics", description = "Retrieves product statistics filtered by business context")
    public ResponseEntity<ApiResponse<ProductStatsResponse>> getProductStats(
            @Parameter(description = "Enterprise context for SuperAdmin (optional)") 
            @RequestHeader(value = "X-Enterprise-Context", required = false) String enterpriseContext) {
        try {
            UUID businessId = getBusinessContext(enterpriseContext);
            log.info("Retrieving product statistics for business: {}", businessId);
            
            ProductStatsResponse stats = productService.getProductStatsByBusiness(businessId);
            return successResponse("Product statistics retrieved successfully", stats);
        } catch (SecurityException e) {
            log.error("Security error retrieving stats: {}", e.getMessage());
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.FORBIDDEN);
        } catch (Exception e) {
            log.error("Error retrieving product statistics: {}", e.getMessage(), e);
            return errorResponse("Failed to retrieve product statistics");
        }
    }

    /**
     * Adjust product stock
     */
    @PostMapping("/{id}/stock/adjust")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN') or hasRole('STOCK_MANAGER')")
    @Operation(summary = "Adjust product stock", description = "Adjusts the stock quantity of a product")
    public ResponseEntity<ApiResponse<ProductResponse>> adjustStock(
            @Parameter(description = "Product ID") @PathVariable UUID id,
            @Valid @RequestBody StockAdjustmentRequest request) {
        try {
            log.info("Adjusting stock for product {}: {} {}", id, request.getMovementType(), request.getQuantity());
            ProductResponse product = productService.adjustStock(id, request);
            log.info("Stock adjusted successfully");
            return successResponse("Stock adjusted successfully", product);
        } catch (Exception e) {
            log.error("Error adjusting stock: {}", e.getMessage(), e);
            return errorResponse("Failed to adjust stock");
        }
    }

    /**
     * Get low stock products
     */
    @GetMapping("/low-stock")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN') or hasRole('STOCK_MANAGER')")
    @Operation(summary = "Get low stock products", description = "Retrieves products with stock below threshold")
    public ResponseEntity<ApiResponse<ProductListResponse>> getLowStockProducts(
            @Parameter(description = "Enterprise context for SuperAdmin (optional)") 
            @RequestHeader(value = "X-Enterprise-Context", required = false) String enterpriseContext,
            @Parameter(description = "Page number") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size) {
        try {
            UUID businessId = getBusinessContext(enterpriseContext);
            log.info("Retrieving low stock products for business: {}", businessId);
            
            Pageable pageable = PageRequest.of(page, size, Sort.by("stockQuantity").ascending());
            ProductListResponse response = productService.getLowStockProductsByBusiness(businessId, pageable);
            return successResponse("Low stock products retrieved successfully", response);
        } catch (SecurityException e) {
            log.error("Security error retrieving low stock products: {}", e.getMessage());
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.FORBIDDEN);
        } catch (Exception e) {
            log.error("Error retrieving low stock products: {}", e.getMessage(), e);
            return errorResponse("Failed to retrieve low stock products");
        }
    }
    
    /**
     * Get the business context for the current request
     * - For regular users: Returns their business ID from JWT
     * - For SuperAdmin with X-Enterprise-Context header: Returns the enterprise ID from header (if valid)
     * - For SuperAdmin without header: Returns default/system business ID
     */
    private UUID getBusinessContext(String enterpriseContextHeader) {
        try {
            // Get current user's role
            String userRole = getCurrentUserRole();
            boolean isSuperAdmin = "SUPERADMIN".equalsIgnoreCase(userRole) || 
                                   "ROLE_SUPERADMIN".equalsIgnoreCase(userRole);
            
            // If SuperAdmin provided enterprise context header
            if (isSuperAdmin && enterpriseContextHeader != null && !enterpriseContextHeader.trim().isEmpty()) {
                try {
                    // Handle special case for default-enterprise
                    if ("default-enterprise".equals(enterpriseContextHeader)) {
                        log.info("SuperAdmin accessing default enterprise context");
                        return UUID.fromString("123e4567-e89b-12d3-a456-426614174000");
                    }
                    
                    UUID enterpriseId = UUID.fromString(enterpriseContextHeader);
                    log.info("SuperAdmin accessing enterprise context: {}", enterpriseId);
                    
                    // TODO: Add validation that the enterprise exists
                    // enterpriseService.validateEnterpriseExists(enterpriseId);
                    
                    return enterpriseId;
                } catch (IllegalArgumentException e) {
                    log.error("Invalid enterprise context format: {}", enterpriseContextHeader);
                    throw new SecurityException("Invalid enterprise context format");
                }
            }
            
            // For regular users or SuperAdmin without context header, use their business ID
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.debug("Using business context from JWT: {}", businessId);
            return businessId;
            
        } catch (Exception e) {
            log.error("Error determining business context: {}", e.getMessage());
            throw new SecurityException("Unable to determine business context: " + e.getMessage());
        }
    }
    
    /**
     * Get the current user's role from JWT token
     */
    private String getCurrentUserRole() {
        try {
            String token = extractTokenFromRequest();
            if (token != null) {
                return jwtService.extractUserRole(token);
            }
        } catch (Exception e) {
            log.error("Error extracting user role: {}", e.getMessage());
        }
        throw new SecurityException("Unable to determine user role");
    }
    
    /**
     * Extract JWT token from the current HTTP request
     */
    private String extractTokenFromRequest() {
        ServletRequestAttributes requestAttributes = 
            (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        if (requestAttributes != null) {
            HttpServletRequest request = requestAttributes.getRequest();
            String authHeader = request.getHeader("Authorization");
            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                return authHeader.substring(7);
            }
        }
        return null;
    }
}