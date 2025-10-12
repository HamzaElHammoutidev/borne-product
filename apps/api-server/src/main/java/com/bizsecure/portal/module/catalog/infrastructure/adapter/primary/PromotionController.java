package com.bizsecure.portal.module.catalog.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.common.idempotency.Idempotent;
import com.bizsecure.portal.module.catalog.application.dto.CreatePromotionRequest;
import com.bizsecure.portal.module.catalog.application.dto.PromotionResponse;
import com.bizsecure.portal.module.catalog.application.port.primary.PromotionUseCase;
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
 * Promotion REST Controller
 * Handles HTTP requests for promotion management
 * Enterprise features: Idempotency, RFC-7807 errors, tenant isolation
 */
@RestController
@RequestMapping("/v1/catalog/promotions")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Catalog - Promotions", description = "APIs for managing promotional pricing campaigns")
public class PromotionController extends BaseController {
    
    private final PromotionUseCase promotionUseCase;
    private final SecurityUtils securityUtils;
    
    /**
     * Create a new promotion
     */
    @PostMapping
    @Idempotent(required = true)
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Create promotion", description = "Creates a new promotional campaign with idempotency support")
    public ResponseEntity<ApiResponse<PromotionResponse>> createPromotion(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Valid @RequestBody CreatePromotionRequest request) {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            log.info("Creating promotion: {} for business: {}", request.getName(), businessId);
            
            request.setBusinessId(businessId);
            
            PromotionResponse promotion = promotionUseCase.createPromotion(request, userId);
            log.info("Promotion created successfully: {}", promotion.getId());
            
            return createdResponse("Promotion created successfully", promotion);
        } catch (IllegalArgumentException e) {
            log.error("Validation error creating promotion: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error creating promotion", e);
            return errorResponse("Failed to create promotion: " + e.getMessage());
        }
    }
    
    /**
     * Get promotion by ID
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "Get promotion", description = "Retrieves a promotion by ID")
    public ResponseEntity<ApiResponse<PromotionResponse>> getPromotion(
            @Parameter(description = "Promotion ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Fetching promotion: {} for business: {}", id, businessId);
            
            PromotionResponse promotion = promotionUseCase.getPromotionById(id, businessId);
            return successResponse("Promotion retrieved successfully", promotion);
        } catch (Exception e) {
            log.error("Error fetching promotion: {}", id, e);
            return errorResponse("Failed to retrieve promotion: " + e.getMessage());
        }
    }
    
    /**
     * Get promotion by code
     */
    @GetMapping("/code/{code}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "Get promotion by code", description = "Retrieves a promotion by promo code")
    public ResponseEntity<ApiResponse<PromotionResponse>> getPromotionByCode(
            @Parameter(description = "Promo code") @PathVariable String code,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Fetching promotion by code: {} for business: {}", code, businessId);
            
            PromotionResponse promotion = promotionUseCase.getPromotionByCode(code, businessId);
            return successResponse("Promotion retrieved successfully", promotion);
        } catch (Exception e) {
            log.error("Error fetching promotion by code: {}", code, e);
            return errorResponse("Failed to retrieve promotion: " + e.getMessage());
        }
    }
    
    /**
     * List all promotions
     */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "List promotions", description = "Retrieves all promotions for a business")
    public ResponseEntity<ApiResponse<List<PromotionResponse>>> listPromotions(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Listing promotions for business: {}", businessId);
            
            List<PromotionResponse> promotions = promotionUseCase.listPromotions(businessId);
            return successResponse("Promotions retrieved successfully", promotions);
        } catch (Exception e) {
            log.error("Error listing promotions for business: {}", businessId, e);
            return errorResponse("Failed to retrieve promotions: " + e.getMessage());
        }
    }
    
    /**
     * List active promotions
     */
    @GetMapping("/active")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "List active promotions", 
               description = "Retrieves currently active promotions (within date range)")
    public ResponseEntity<ApiResponse<List<PromotionResponse>>> listActivePromotions(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Listing active promotions for business: {}", businessId);
            
            List<PromotionResponse> promotions = promotionUseCase.listActivePromotions(businessId);
            return successResponse("Active promotions retrieved successfully", promotions);
        } catch (Exception e) {
            log.error("Error listing active promotions for business: {}", businessId, e);
            return errorResponse("Failed to retrieve active promotions: " + e.getMessage());
        }
    }
    
    /**
     * Get promotions applicable to a product
     */
    @GetMapping("/product/{productId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "Get applicable promotions", 
               description = "Retrieves promotions applicable to a specific product")
    public ResponseEntity<ApiResponse<List<PromotionResponse>>> getApplicablePromotions(
            @Parameter(description = "Product ID") @PathVariable UUID productId,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.debug("Fetching applicable promotions for product: {}", productId);
            
            List<PromotionResponse> promotions = promotionUseCase.getApplicablePromotions(
                productId, businessId);
            return successResponse("Applicable promotions retrieved successfully", promotions);
        } catch (Exception e) {
            log.error("Error fetching applicable promotions for product: {}", productId, e);
            return errorResponse("Failed to retrieve applicable promotions: " + e.getMessage());
        }
    }
    
    /**
     * Activate promotion
     */
    @PostMapping("/{id}/activate")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Activate promotion", description = "Activates a deactivated promotion")
    public ResponseEntity<ApiResponse<Void>> activatePromotion(
            @Parameter(description = "Promotion ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.info("Activating promotion: {}", id);
            
            promotionUseCase.activatePromotion(id, businessId);
            return successResponse("Promotion activated successfully", null);
        } catch (Exception e) {
            log.error("Error activating promotion: {}", id, e);
            return errorResponse("Failed to activate promotion: " + e.getMessage());
        }
    }
    
    /**
     * Deactivate promotion
     */
    @PostMapping("/{id}/deactivate")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Deactivate promotion", description = "Deactivates a promotion")
    public ResponseEntity<ApiResponse<Void>> deactivatePromotion(
            @Parameter(description = "Promotion ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.info("Deactivating promotion: {}", id);
            
            promotionUseCase.deactivatePromotion(id, businessId);
            return successResponse("Promotion deactivated successfully", null);
        } catch (Exception e) {
            log.error("Error deactivating promotion: {}", id, e);
            return errorResponse("Failed to deactivate promotion: " + e.getMessage());
        }
    }
    
    /**
     * Delete promotion
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN')")
    @Operation(summary = "Delete promotion", description = "Soft deletes a promotion")
    public ResponseEntity<ApiResponse<Void>> deletePromotion(
            @Parameter(description = "Promotion ID") @PathVariable UUID id,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            log.info("Deleting promotion: {}", id);
            
            promotionUseCase.deletePromotion(id, businessId, userId);
            return successResponse("Promotion deleted successfully", null);
        } catch (Exception e) {
            log.error("Error deleting promotion: {}", id, e);
            return errorResponse("Failed to delete promotion: " + e.getMessage());
        }
    }
    
    /**
     * Cleanup expired promotions
     */
    @PostMapping("/cleanup-expired")
    @PreAuthorize("hasRole('SUPERADMIN')")
    @Operation(summary = "Cleanup expired promotions", 
               description = "Deactivates promotions that have passed their end date")
    public ResponseEntity<ApiResponse<Integer>> cleanupExpiredPromotions(
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId) {
        try {
            log.info("Cleaning up expired promotions for business: {}", businessId);
            
            int count = promotionUseCase.deactivateExpiredPromotions(businessId);
            return successResponse("Expired promotions cleaned up successfully", count);
        } catch (Exception e) {
            log.error("Error cleaning up expired promotions", e);
            return errorResponse("Failed to cleanup expired promotions: " + e.getMessage());
        }
    }
}

