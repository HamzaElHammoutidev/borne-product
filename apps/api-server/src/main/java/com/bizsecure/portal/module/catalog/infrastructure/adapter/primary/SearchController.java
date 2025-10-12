package com.bizsecure.portal.module.catalog.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.module.catalog.application.dto.AdvancedProductSearchRequest;
import com.bizsecure.portal.module.catalog.application.dto.ProductResponse;
import com.bizsecure.portal.module.catalog.application.port.primary.SearchProductsUseCase;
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

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Search REST Controller
 * Provides advanced search capabilities for catalog
 * 
 * Enterprise features:
 * - Full-text search with fuzzy matching
 * - Advanced filtering (price, category, stock)
 * - SKU and barcode lookup
 * - Category hierarchy traversal
 */
@RestController
@RequestMapping("/v1/catalog/search")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Catalog - Search", description = "Advanced search APIs for products and categories")
public class SearchController extends BaseController {
    
    private final SearchProductsUseCase searchUseCase;
    
    /**
     * Full-text search across products
     */
    @GetMapping("/products")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "Full-text search", 
               description = "Search products using full-text search with fuzzy matching")
    public ResponseEntity<ApiResponse<Page<ProductResponse>>> fullTextSearch(
            @Parameter(description = "Search query") 
            @RequestParam String q,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Parameter(description = "Page number") 
            @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") 
            @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Sort by") 
            @RequestParam(defaultValue = "name") String sortBy,
            @Parameter(description = "Sort direction") 
            @RequestParam(defaultValue = "asc") String sortDirection) {
        try {
            log.debug("Full-text search: '{}' for business: {}", q, businessId);
            
            Sort sort = Sort.by(Sort.Direction.fromString(sortDirection), sortBy);
            Pageable pageable = PageRequest.of(page, size, sort);
            
            Page<ProductResponse> results = searchUseCase.fullTextSearch(q, businessId, pageable);
            
            log.debug("Search returned {} results", results.getTotalElements());
            return successResponse("Search completed successfully", results);
            
        } catch (Exception e) {
            log.error("Error in full-text search", e);
            return errorResponse("Search failed: " + e.getMessage());
        }
    }
    
    /**
     * Advanced search with multiple filters
     */
    @PostMapping("/products/advanced")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "Advanced search", 
               description = "Search products with advanced filters (price, category, stock, etc.)")
    public ResponseEntity<ApiResponse<Page<ProductResponse>>> advancedSearch(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Valid @RequestBody AdvancedProductSearchRequest request,
            @Parameter(description = "Page number") 
            @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") 
            @RequestParam(defaultValue = "20") int size) {
        try {
            log.debug("Advanced search for business: {} with filters: {}", businessId, request);
            
            request.setBusinessId(businessId);
            Pageable pageable = PageRequest.of(page, size);
            
            Page<ProductResponse> results = searchUseCase.advancedSearch(request, pageable);
            
            log.debug("Advanced search returned {} results", results.getTotalElements());
            return successResponse("Advanced search completed successfully", results);
            
        } catch (Exception e) {
            log.error("Error in advanced search", e);
            return errorResponse("Advanced search failed: " + e.getMessage());
        }
    }
    
    /**
     * Search by SKU
     */
    @GetMapping("/products/sku/{sku}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "Search by SKU", description = "Find products by SKU (exact or partial match)")
    public ResponseEntity<ApiResponse<Page<ProductResponse>>> searchBySku(
            @Parameter(description = "SKU pattern") @PathVariable String sku,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Parameter(description = "Page number") 
            @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") 
            @RequestParam(defaultValue = "10") int size) {
        try {
            log.debug("SKU search: '{}' for business: {}", sku, businessId);
            
            Pageable pageable = PageRequest.of(page, size);
            Page<ProductResponse> results = searchUseCase.searchBySku(sku, businessId, pageable);
            
            return successResponse("SKU search completed successfully", results);
            
        } catch (Exception e) {
            log.error("Error in SKU search", e);
            return errorResponse("SKU search failed: " + e.getMessage());
        }
    }
    
    /**
     * Search by barcode
     */
    @GetMapping("/products/barcode/{barcode}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "Search by barcode", description = "Find product by barcode")
    public ResponseEntity<ApiResponse<ProductResponse>> searchByBarcode(
            @Parameter(description = "Barcode") @PathVariable String barcode,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Barcode search: '{}' for business: {}", barcode, businessId);
            
            Optional<ProductResponse> result = searchUseCase.searchByBarcode(barcode, businessId);
            
            if (result.isPresent()) {
                return successResponse("Product found", result.get());
            } else {
                return errorResponse("Product not found with barcode: " + barcode, 
                    org.springframework.http.HttpStatus.NOT_FOUND);
            }
            
        } catch (Exception e) {
            log.error("Error in barcode search", e);
            return errorResponse("Barcode search failed: " + e.getMessage());
        }
    }
    
    /**
     * Search by price range
     */
    @GetMapping("/products/price-range")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "Search by price range", 
               description = "Find products within specified price range")
    public ResponseEntity<ApiResponse<Page<ProductResponse>>> searchByPriceRange(
            @Parameter(description = "Minimum price") @RequestParam BigDecimal minPrice,
            @Parameter(description = "Maximum price") @RequestParam BigDecimal maxPrice,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Parameter(description = "Page number") 
            @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") 
            @RequestParam(defaultValue = "20") int size) {
        try {
            log.debug("Price range search: {} - {} for business: {}", minPrice, maxPrice, businessId);
            
            Pageable pageable = PageRequest.of(page, size);
            Page<ProductResponse> results = searchUseCase.findByPriceRange(
                minPrice, maxPrice, businessId, pageable);
            
            return successResponse("Price range search completed successfully", results);
            
        } catch (Exception e) {
            log.error("Error in price range search", e);
            return errorResponse("Price range search failed: " + e.getMessage());
        }
    }
    
    /**
     * Find products by category (with hierarchy support)
     */
    @GetMapping("/products/category/{categoryId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "Search by category", 
               description = "Find products by category (optionally including child categories)")
    public ResponseEntity<ApiResponse<Page<ProductResponse>>> searchByCategory(
            @Parameter(description = "Category ID") @PathVariable UUID categoryId,
            @Parameter(description = "Include child categories") 
            @RequestParam(defaultValue = "false") boolean includeChildren,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Parameter(description = "Page number") 
            @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") 
            @RequestParam(defaultValue = "20") int size) {
        try {
            log.debug("Category search: {} (includeChildren: {}) for business: {}", 
                    categoryId, includeChildren, businessId);
            
            Pageable pageable = PageRequest.of(page, size);
            Page<ProductResponse> results = searchUseCase.findByCategoryTree(
                categoryId, includeChildren, businessId, pageable);
            
            return successResponse("Category search completed successfully", results);
            
        } catch (Exception e) {
            log.error("Error in category search", e);
            return errorResponse("Category search failed: " + e.getMessage());
        }
    }
    
    /**
     * Find low stock products
     */
    @GetMapping("/products/low-stock")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Low stock products", 
               description = "Find products with stock below alert threshold")
    public ResponseEntity<ApiResponse<List<ProductResponse>>> findLowStockProducts(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Finding low stock products for business: {}", businessId);
            
            List<ProductResponse> results = searchUseCase.findLowStockProducts(businessId);
            
            log.debug("Found {} low stock products", results.size());
            return successResponse("Low stock products retrieved successfully", results);
            
        } catch (Exception e) {
            log.error("Error finding low stock products", e);
            return errorResponse("Failed to retrieve low stock products: " + e.getMessage());
        }
    }
    
    /**
     * Find out of stock products
     */
    @GetMapping("/products/out-of-stock")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Out of stock products", 
               description = "Find products with zero stock")
    public ResponseEntity<ApiResponse<List<ProductResponse>>> findOutOfStockProducts(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Finding out of stock products for business: {}", businessId);
            
            List<ProductResponse> results = searchUseCase.findOutOfStockProducts(businessId);
            
            log.debug("Found {} out of stock products", results.size());
            return successResponse("Out of stock products retrieved successfully", results);
            
        } catch (Exception e) {
            log.error("Error finding out of stock products", e);
            return errorResponse("Failed to retrieve out of stock products: " + e.getMessage());
        }
    }
}

