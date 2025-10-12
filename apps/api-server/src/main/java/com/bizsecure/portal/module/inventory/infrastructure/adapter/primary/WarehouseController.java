package com.bizsecure.portal.module.inventory.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.common.idempotency.Idempotent;
import com.bizsecure.portal.module.inventory.application.dto.*;
import com.bizsecure.portal.module.inventory.application.port.in.WarehouseUseCase;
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
 * Warehouse REST Controller
 * Handles HTTP requests for warehouse management
 * Enterprise features: Idempotency, RFC-7807 errors, tenant isolation
 */
@RestController
@RequestMapping("/api/v1/inventory/warehouses")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Inventory - Warehouses", description = "APIs for managing warehouse locations")
public class WarehouseController extends BaseController {
    
    private final WarehouseUseCase warehouseUseCase;
    
    /**
     * Create a new warehouse
     */
    @PostMapping
    @Idempotent(required = true)
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Create warehouse", description = "Creates a new warehouse location")
    public ResponseEntity<ApiResponse<WarehouseResponse>> createWarehouse(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Valid @RequestBody CreateWarehouseRequest request) {
        try {
            log.info("Creating warehouse: {} for business: {}", request.getName(), businessId);
            
            WarehouseResponse warehouse = warehouseUseCase.createWarehouse(request, businessId);
            log.info("Warehouse created successfully: {}", warehouse.getId());
            
            return createdResponse("Warehouse created successfully", warehouse);
        } catch (IllegalArgumentException e) {
            log.error("Validation error creating warehouse: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error creating warehouse", e);
            return errorResponse("Failed to create warehouse: " + e.getMessage());
        }
    }
    
    /**
     * Update a warehouse
     */
    @PatchMapping("/{id}")
    @Idempotent(required = true)
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Update warehouse", description = "Updates an existing warehouse")
    public ResponseEntity<ApiResponse<WarehouseResponse>> updateWarehouse(
            @Parameter(description = "Warehouse ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Valid @RequestBody UpdateWarehouseRequest request) {
        try {
            log.info("Updating warehouse: {} for business: {}", id, businessId);
            
            WarehouseResponse warehouse = warehouseUseCase.updateWarehouse(id, request, businessId);
            log.info("Warehouse updated successfully: {}", id);
            
            return successResponse("Warehouse updated successfully", warehouse);
        } catch (IllegalArgumentException e) {
            log.error("Validation error updating warehouse: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error updating warehouse: {}", id, e);
            return errorResponse("Failed to update warehouse: " + e.getMessage());
        }
    }
    
    /**
     * Get warehouse by ID
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER', 'STOCK_MANAGER')")
    @Operation(summary = "Get warehouse", description = "Retrieves a warehouse by ID")
    public ResponseEntity<ApiResponse<WarehouseResponse>> getWarehouse(
            @Parameter(description = "Warehouse ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Fetching warehouse: {} for business: {}", id, businessId);
            
            WarehouseResponse warehouse = warehouseUseCase.getWarehouseById(id, businessId);
            return successResponse("Warehouse retrieved successfully", warehouse);
        } catch (Exception e) {
            log.error("Error fetching warehouse: {}", id, e);
            return errorResponse("Failed to retrieve warehouse: " + e.getMessage());
        }
    }
    
    /**
     * List warehouses
     */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER', 'STOCK_MANAGER')")
    @Operation(summary = "List warehouses", description = "Retrieves list of warehouses")
    public ResponseEntity<ApiResponse<List<WarehouseResponse>>> listWarehouses(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Parameter(description = "Active status filter") 
            @RequestParam(required = false) Boolean isActive) {
        try {
            log.debug("Listing warehouses for business: {}, active: {}", businessId, isActive);
            
            List<WarehouseResponse> warehouses = warehouseUseCase.listWarehouses(businessId, isActive);
            return successResponse("Warehouses retrieved successfully", warehouses);
        } catch (Exception e) {
            log.error("Error listing warehouses for business: {}", businessId, e);
            return errorResponse("Failed to retrieve warehouses: " + e.getMessage());
        }
    }
    
    /**
     * Get warehouse stock levels
     */
    @GetMapping("/{id}/stock-levels")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'STOCK_MANAGER')")
    @Operation(summary = "Get warehouse stock levels", description = "Retrieves all stock levels for a warehouse")
    public ResponseEntity<ApiResponse<List<StockLevelResponse>>> getWarehouseStockLevels(
            @Parameter(description = "Warehouse ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Fetching stock levels for warehouse: {}", id);
            
            List<StockLevelResponse> stockLevels = warehouseUseCase.getWarehouseStockLevels(id, businessId);
            return successResponse("Stock levels retrieved successfully", stockLevels);
        } catch (Exception e) {
            log.error("Error fetching stock levels for warehouse: {}", id, e);
            return errorResponse("Failed to retrieve stock levels: " + e.getMessage());
        }
    }
    
    /**
     * Set warehouse as primary
     */
    @PostMapping("/{id}/set-primary")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Set primary warehouse", description = "Sets a warehouse as the primary warehouse")
    public ResponseEntity<ApiResponse<WarehouseResponse>> setPrimaryWarehouse(
            @Parameter(description = "Warehouse ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.info("Setting warehouse as primary: {} for business: {}", id, businessId);
            
            WarehouseResponse warehouse = warehouseUseCase.setPrimaryWarehouse(id, businessId);
            return successResponse("Warehouse set as primary successfully", warehouse);
        } catch (Exception e) {
            log.error("Error setting primary warehouse: {}", id, e);
            return errorResponse("Failed to set primary warehouse: " + e.getMessage());
        }
    }
    
    /**
     * Delete warehouse (soft delete)
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Delete warehouse", description = "Soft deletes a warehouse")
    public ResponseEntity<ApiResponse<Void>> deleteWarehouse(
            @Parameter(description = "Warehouse ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.info("Deleting warehouse: {} for business: {}", id, businessId);
            
            warehouseUseCase.deleteWarehouse(id, businessId);
            log.info("Warehouse deleted successfully: {}", id);
            
            return successResponse("Warehouse deleted successfully", null);
        } catch (Exception e) {
            log.error("Error deleting warehouse: {}", id, e);
            return errorResponse("Failed to delete warehouse: " + e.getMessage());
        }
    }
}

