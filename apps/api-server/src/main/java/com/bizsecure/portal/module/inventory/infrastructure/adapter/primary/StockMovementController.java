package com.bizsecure.portal.module.inventory.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.common.idempotency.Idempotent;
import com.bizsecure.portal.module.inventory.application.dto.*;
import com.bizsecure.portal.module.inventory.application.port.in.StockMovementUseCase;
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
 * Stock Movement REST Controller
 * Handles HTTP requests for stock movement operations
 * Enterprise features: Idempotency, RFC-7807 errors, tenant isolation
 */
@RestController
@RequestMapping("/api/v1/inventory/stock-movements")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Inventory - Stock Movements", description = "APIs for recording and querying stock movements")
public class StockMovementController extends BaseController {
    
    private final StockMovementUseCase stockMovementUseCase;
    private final SecurityUtils securityUtils;
    
    /**
     * Record a new stock movement
     */
    @PostMapping
    @Idempotent(required = true)
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'STOCK_MANAGER')")
    @Operation(summary = "Record stock movement", description = "Records a stock movement (purchase, sale, adjustment, etc.)")
    public ResponseEntity<ApiResponse<StockMovementResponse>> recordMovement(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Valid @RequestBody RecordStockMovementRequest request) {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            log.info("Recording stock movement for item: {}, warehouse: {}, type: {}", 
                     request.getInventoryItemId(), request.getWarehouseId(), request.getMovementType());
            
            StockMovementResponse movement = stockMovementUseCase.recordMovement(request, businessId, userId);
            log.info("Stock movement recorded successfully: {}", movement.getId());
            
            return createdResponse("Stock movement recorded successfully", movement);
        } catch (IllegalArgumentException e) {
            log.error("Validation error recording stock movement: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error recording stock movement", e);
            return errorResponse("Failed to record stock movement: " + e.getMessage());
        }
    }
    
    /**
     * Get stock movement by ID
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER', 'STOCK_MANAGER')")
    @Operation(summary = "Get stock movement", description = "Retrieves a stock movement by ID")
    public ResponseEntity<ApiResponse<StockMovementResponse>> getMovement(
            @Parameter(description = "Movement ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Fetching stock movement: {}", id);
            
            StockMovementResponse movement = stockMovementUseCase.getMovementById(id, businessId);
            return successResponse("Stock movement retrieved successfully", movement);
        } catch (Exception e) {
            log.error("Error fetching stock movement: {}", id, e);
            return errorResponse("Failed to retrieve stock movement: " + e.getMessage());
        }
    }
    
    /**
     * List stock movements with pagination
     */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER', 'STOCK_MANAGER')")
    @Operation(summary = "List stock movements", description = "Retrieves paginated list of stock movements")
    public ResponseEntity<ApiResponse<List<StockMovementResponse>>> listMovements(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Parameter(description = "Page number") 
            @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") 
            @RequestParam(defaultValue = "20") int size) {
        try {
            log.debug("Listing stock movements for business: {}, page: {}", businessId, page);
            
            List<StockMovementResponse> movements = stockMovementUseCase.listMovements(businessId, page, size);
            return successResponse("Stock movements retrieved successfully", movements);
        } catch (Exception e) {
            log.error("Error listing stock movements", e);
            return errorResponse("Failed to retrieve stock movements: " + e.getMessage());
        }
    }
    
    /**
     * Get movements for a specific item
     */
    @GetMapping("/items/{itemId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER', 'STOCK_MANAGER')")
    @Operation(summary = "Get item movements", description = "Retrieves movement history for an inventory item")
    public ResponseEntity<ApiResponse<List<StockMovementResponse>>> getItemMovements(
            @Parameter(description = "Item ID") @PathVariable UUID itemId,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Fetching movements for item: {}", itemId);
            
            List<StockMovementResponse> movements = stockMovementUseCase.getItemMovements(itemId, businessId);
            return successResponse("Item movements retrieved successfully", movements);
        } catch (Exception e) {
            log.error("Error fetching item movements: {}", itemId, e);
            return errorResponse("Failed to retrieve item movements: " + e.getMessage());
        }
    }
    
    /**
     * Get movements for a specific warehouse
     */
    @GetMapping("/warehouses/{warehouseId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'STOCK_MANAGER')")
    @Operation(summary = "Get warehouse movements", description = "Retrieves movement history for a warehouse")
    public ResponseEntity<ApiResponse<List<StockMovementResponse>>> getWarehouseMovements(
            @Parameter(description = "Warehouse ID") @PathVariable UUID warehouseId,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Fetching movements for warehouse: {}", warehouseId);
            
            List<StockMovementResponse> movements = stockMovementUseCase.getWarehouseMovements(warehouseId, businessId);
            return successResponse("Warehouse movements retrieved successfully", movements);
        } catch (Exception e) {
            log.error("Error fetching warehouse movements: {}", warehouseId, e);
            return errorResponse("Failed to retrieve warehouse movements: " + e.getMessage());
        }
    }
    
    /**
     * Filter stock movements with advanced criteria
     */
    @PostMapping("/filter")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'STOCK_MANAGER')")
    @Operation(summary = "Filter stock movements", description = "Filters stock movements with advanced criteria")
    public ResponseEntity<ApiResponse<List<StockMovementResponse>>> filterMovements(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Valid @RequestBody StockMovementFilterRequest filter) {
        try {
            log.debug("Filtering stock movements for business: {}", businessId);
            
            List<StockMovementResponse> movements = stockMovementUseCase.filterMovements(filter, businessId);
            return successResponse("Filtered movements retrieved successfully", movements);
        } catch (Exception e) {
            log.error("Error filtering stock movements", e);
            return errorResponse("Failed to filter stock movements: " + e.getMessage());
        }
    }
}

