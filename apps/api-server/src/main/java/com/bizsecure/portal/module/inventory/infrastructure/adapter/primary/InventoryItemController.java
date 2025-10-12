package com.bizsecure.portal.module.inventory.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.common.idempotency.Idempotent;
import com.bizsecure.portal.module.inventory.application.dto.*;
import com.bizsecure.portal.module.inventory.application.port.in.InventoryItemUseCase;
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
 * Inventory Item REST Controller
 * Handles HTTP requests for inventory item management
 * Enterprise features: Idempotency, RFC-7807 errors, tenant isolation
 */
@RestController
@RequestMapping("/api/v1/inventory/items")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Inventory - Items", description = "APIs for managing inventory items")
public class InventoryItemController extends BaseController {
    
    private final InventoryItemUseCase inventoryItemUseCase;
    private final SecurityUtils securityUtils;
    
    /**
     * Create a new inventory item
     */
    @PostMapping
    @Idempotent(required = false)
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'STOCK_MANAGER')")
    @Operation(summary = "Create inventory item", description = "Creates a new inventory item")
    public ResponseEntity<ApiResponse<InventoryItemResponse>> createItem(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Valid @RequestBody CreateInventoryItemRequest request) {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            log.info("Creating inventory item: {} for business: {}", request.getName(), businessId);
            
            InventoryItemResponse item = inventoryItemUseCase.createItem(request, businessId, userId);
            log.info("Inventory item created successfully: {}", item.getId());
            
            return createdResponse("Inventory item created successfully", item);
        } catch (IllegalArgumentException e) {
            log.error("Validation error creating inventory item: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error creating inventory item", e);
            return errorResponse("Failed to create inventory item: " + e.getMessage());
        }
    }
    
    /**
     * Update an inventory item
     */
    @PatchMapping("/{id}")
    @Idempotent(required = false)
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'STOCK_MANAGER')")
    @Operation(summary = "Update inventory item", description = "Updates an existing inventory item")
    public ResponseEntity<ApiResponse<InventoryItemResponse>> updateItem(
            @Parameter(description = "Item ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Valid @RequestBody UpdateInventoryItemRequest request) {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            log.info("Updating inventory item: {} for business: {}", id, businessId);
            
            InventoryItemResponse item = inventoryItemUseCase.updateItem(id, request, businessId, userId);
            log.info("Inventory item updated successfully: {}", id);
            
            return successResponse("Inventory item updated successfully", item);
        } catch (IllegalArgumentException e) {
            log.error("Validation error updating inventory item: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error updating inventory item: {}", id, e);
            return errorResponse("Failed to update inventory item: " + e.getMessage());
        }
    }
    
    /**
     * Get inventory item by ID
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER', 'STOCK_MANAGER')")
    @Operation(summary = "Get inventory item", description = "Retrieves an inventory item by ID")
    public ResponseEntity<ApiResponse<InventoryItemResponse>> getItem(
            @Parameter(description = "Item ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Fetching inventory item: {} for business: {}", id, businessId);
            
            InventoryItemResponse item = inventoryItemUseCase.getItemById(id, businessId);
            return successResponse("Inventory item retrieved successfully", item);
        } catch (Exception e) {
            log.error("Error fetching inventory item: {}", id, e);
            return errorResponse("Failed to retrieve inventory item: " + e.getMessage());
        }
    }
    
    /**
     * List inventory items
     */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER', 'STOCK_MANAGER')")
    @Operation(summary = "List inventory items", description = "Retrieves paginated list of inventory items")
    public ResponseEntity<ApiResponse<List<InventoryItemResponse>>> listItems(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Parameter(description = "Active status filter") 
            @RequestParam(required = false) Boolean isActive) {
        try {
            log.debug("Listing inventory items for business: {}, active: {}", businessId, isActive);
            
            List<InventoryItemResponse> items = inventoryItemUseCase.listItems(businessId, isActive);
            return successResponse("Inventory items retrieved successfully", items);
        } catch (Exception e) {
            log.error("Error listing inventory items for business: {}", businessId, e);
            return errorResponse("Failed to retrieve inventory items: " + e.getMessage());
        }
    }
    
    /**
     * Search inventory items
     */
    @GetMapping("/search")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER', 'STOCK_MANAGER')")
    @Operation(summary = "Search inventory items", description = "Searches inventory items by name or SKU")
    public ResponseEntity<ApiResponse<List<InventoryItemResponse>>> searchItems(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Parameter(description = "Search query") 
            @RequestParam String q) {
        try {
            log.debug("Searching inventory items for business: {}, query: {}", businessId, q);
            
            List<InventoryItemResponse> items = inventoryItemUseCase.searchItems(q, businessId);
            return successResponse("Search completed successfully", items);
        } catch (Exception e) {
            log.error("Error searching inventory items", e);
            return errorResponse("Failed to search inventory items: " + e.getMessage());
        }
    }
    
    /**
     * Get low stock items
     */
    @GetMapping("/low-stock")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'STOCK_MANAGER')")
    @Operation(summary = "Get low stock items", description = "Retrieves items below reorder point")
    public ResponseEntity<ApiResponse<List<InventoryItemResponse>>> getLowStockItems(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Fetching low stock items for business: {}", businessId);
            
            List<InventoryItemResponse> items = inventoryItemUseCase.getLowStockItems(businessId);
            return successResponse("Low stock items retrieved successfully", items);
        } catch (Exception e) {
            log.error("Error fetching low stock items", e);
            return errorResponse("Failed to retrieve low stock items: " + e.getMessage());
        }
    }
    
    /**
     * Get inventory statistics
     */
    @GetMapping("/stats")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'STOCK_MANAGER')")
    @Operation(summary = "Inventory statistics", description = "Retrieves inventory statistics for a business")
    public ResponseEntity<ApiResponse<InventoryItemStats>> getInventoryStats(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Fetching inventory statistics for business: {}", businessId);
            
            InventoryItemStats stats = inventoryItemUseCase.getInventoryStats(businessId);
            return successResponse("Statistics retrieved successfully", stats);
        } catch (Exception e) {
            log.error("Error fetching inventory statistics", e);
            return errorResponse("Failed to retrieve statistics: " + e.getMessage());
        }
    }
    
    /**
     * Delete inventory item (soft delete)
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Delete inventory item", description = "Soft deletes an inventory item")
    public ResponseEntity<ApiResponse<Void>> deleteItem(
            @Parameter(description = "Item ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            log.info("Deleting inventory item: {} for business: {}", id, businessId);
            
            inventoryItemUseCase.deleteItem(id, businessId, userId);
            log.info("Inventory item deleted successfully: {}", id);
            
            return successResponse("Inventory item deleted successfully", null);
        } catch (Exception e) {
            log.error("Error deleting inventory item: {}", id, e);
            return errorResponse("Failed to delete inventory item: " + e.getMessage());
        }
    }
}

