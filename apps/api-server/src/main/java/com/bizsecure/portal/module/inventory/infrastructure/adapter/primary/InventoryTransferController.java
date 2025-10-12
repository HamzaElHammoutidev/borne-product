package com.bizsecure.portal.module.inventory.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.common.idempotency.Idempotent;
import com.bizsecure.portal.module.inventory.application.dto.*;
import com.bizsecure.portal.module.inventory.application.port.in.InventoryTransferUseCase;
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
 * Inventory Transfer REST Controller
 * Handles HTTP requests for inventory transfers between warehouses
 * Enterprise features: Idempotency, RFC-7807 errors, tenant isolation
 */
@RestController
@RequestMapping("/api/v1/inventory/transfers")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Inventory - Transfers", description = "APIs for managing inventory transfers between warehouses")
public class InventoryTransferController extends BaseController {
    
    private final InventoryTransferUseCase transferUseCase;
    private final SecurityUtils securityUtils;
    
    /**
     * Initiate a new inventory transfer
     */
    @PostMapping
    @Idempotent(required = true)
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'STOCK_MANAGER')")
    @Operation(summary = "Initiate transfer", description = "Initiates an inventory transfer between warehouses")
    public ResponseEntity<ApiResponse<TransferResponse>> initiateTransfer(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Valid @RequestBody InitiateTransferRequest request) {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            log.info("Initiating transfer for item: {} from warehouse: {} to warehouse: {}", 
                     request.getInventoryItemId(), request.getFromWarehouseId(), request.getToWarehouseId());
            
            TransferResponse transfer = transferUseCase.initiateTransfer(request, businessId, userId);
            log.info("Transfer initiated successfully: {}", transfer.getId());
            
            return createdResponse("Transfer initiated successfully", transfer);
        } catch (IllegalArgumentException e) {
            log.error("Validation error initiating transfer: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error initiating transfer", e);
            return errorResponse("Failed to initiate transfer: " + e.getMessage());
        }
    }
    
    /**
     * Complete an inventory transfer
     */
    @PostMapping("/{id}/complete")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'STOCK_MANAGER')")
    @Operation(summary = "Complete transfer", description = "Completes an inventory transfer")
    public ResponseEntity<ApiResponse<TransferResponse>> completeTransfer(
            @Parameter(description = "Transfer ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            log.info("Completing transfer: {}", id);
            
            TransferResponse transfer = transferUseCase.completeTransfer(id, businessId, userId);
            log.info("Transfer completed successfully: {}", id);
            
            return successResponse("Transfer completed successfully", transfer);
        } catch (IllegalStateException e) {
            log.error("State error completing transfer: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error completing transfer: {}", id, e);
            return errorResponse("Failed to complete transfer: " + e.getMessage());
        }
    }
    
    /**
     * Cancel an inventory transfer
     */
    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'STOCK_MANAGER')")
    @Operation(summary = "Cancel transfer", description = "Cancels an inventory transfer")
    public ResponseEntity<ApiResponse<TransferResponse>> cancelTransfer(
            @Parameter(description = "Transfer ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Parameter(description = "Cancellation reason") 
            @RequestParam(required = false) String reason) {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            log.info("Cancelling transfer: {} with reason: {}", id, reason);
            
            TransferResponse transfer = transferUseCase.cancelTransfer(id, reason, businessId, userId);
            log.info("Transfer cancelled successfully: {}", id);
            
            return successResponse("Transfer cancelled successfully", transfer);
        } catch (IllegalStateException e) {
            log.error("State error cancelling transfer: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error cancelling transfer: {}", id, e);
            return errorResponse("Failed to cancel transfer: " + e.getMessage());
        }
    }
    
    /**
     * Get transfer by ID
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER', 'STOCK_MANAGER')")
    @Operation(summary = "Get transfer", description = "Retrieves a transfer by ID")
    public ResponseEntity<ApiResponse<TransferResponse>> getTransfer(
            @Parameter(description = "Transfer ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Fetching transfer: {}", id);
            
            TransferResponse transfer = transferUseCase.getTransferById(id, businessId);
            return successResponse("Transfer retrieved successfully", transfer);
        } catch (Exception e) {
            log.error("Error fetching transfer: {}", id, e);
            return errorResponse("Failed to retrieve transfer: " + e.getMessage());
        }
    }
    
    /**
     * List transfers
     */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'STOCK_MANAGER')")
    @Operation(summary = "List transfers", description = "Retrieves list of inventory transfers")
    public ResponseEntity<ApiResponse<List<TransferResponse>>> listTransfers(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Parameter(description = "Status filter") 
            @RequestParam(required = false) String status) {
        try {
            log.debug("Listing transfers for business: {}, status: {}", businessId, status);
            
            List<TransferResponse> transfers;
            if (status != null) {
                transfers = transferUseCase.listTransfersByStatus(businessId, status);
            } else {
                transfers = transferUseCase.listTransfers(businessId);
            }
            
            return successResponse("Transfers retrieved successfully", transfers);
        } catch (Exception e) {
            log.error("Error listing transfers", e);
            return errorResponse("Failed to retrieve transfers: " + e.getMessage());
        }
    }
    
    /**
     * Get pending transfers
     */
    @GetMapping("/pending")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'STOCK_MANAGER')")
    @Operation(summary = "Get pending transfers", description = "Retrieves all pending transfers")
    public ResponseEntity<ApiResponse<List<TransferResponse>>> getPendingTransfers(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Fetching pending transfers for business: {}", businessId);
            
            List<TransferResponse> transfers = transferUseCase.getPendingTransfers(businessId);
            return successResponse("Pending transfers retrieved successfully", transfers);
        } catch (Exception e) {
            log.error("Error fetching pending transfers", e);
            return errorResponse("Failed to retrieve pending transfers: " + e.getMessage());
        }
    }
    
    /**
     * Track transfer (get detailed status)
     */
    @GetMapping("/{id}/track")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER', 'STOCK_MANAGER')")
    @Operation(summary = "Track transfer", description = "Retrieves detailed tracking information for a transfer")
    public ResponseEntity<ApiResponse<TransferTrackingResponse>> trackTransfer(
            @Parameter(description = "Transfer ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Tracking transfer: {}", id);
            
            TransferTrackingResponse tracking = transferUseCase.trackTransfer(id, businessId);
            return successResponse("Transfer tracking retrieved successfully", tracking);
        } catch (Exception e) {
            log.error("Error tracking transfer: {}", id, e);
            return errorResponse("Failed to retrieve transfer tracking: " + e.getMessage());
        }
    }
}

