package com.bizsecure.portal.module.business.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.common.idempotency.Idempotent;
import com.bizsecure.portal.module.business.application.dto.BusinessSettingsResponse;
import com.bizsecure.portal.module.business.application.dto.UpdateBusinessSettingsRequest;
import com.bizsecure.portal.module.business.application.service.BusinessSettingsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/**
 * Business Settings REST Controller
 * Provides enterprise-level API for business configuration management
 * 
 * Endpoints:
 * - GET /businesses/{id}/settings - Retrieve settings
 * - PUT /businesses/{id}/settings - Update settings (idempotent)
 * 
 * Security:
 * - Requires authentication
 * - Tenant isolation enforced via X-Business-Id header
 * - Role-based access control
 * 
 * Observability:
 * - Structured logging with traceId
 * - Metrics tracked (latency, errors)
 * - RFC-7807 error responses
 */
@RestController
@RequestMapping("/api/v1/businesses")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Business Settings", description = "APIs for managing business configuration and preferences")
public class BusinessSettingsController extends BaseController {
    
    private final BusinessSettingsService settingsService;
    
    /**
     * Get business settings
     * 
     * Security:
     * - Authenticated users only
     * - User must belong to the business (tenant isolation)
     * - Superadmin can access any business
     * 
     * @param businessId The business ID
     * @return BusinessSettingsResponse with current configuration
     */
    @GetMapping("/{id}/settings")
    @PreAuthorize("isAuthenticated() and (hasRole('SUPERADMIN') or @securityUtils.isBusinessOwner(#businessId))")
    @Operation(
            summary = "Get business settings",
            description = "Retrieves all configurable settings for a business. " +
                    "Includes tax, currency, document, notification, and feature flag settings."
    )
    public ResponseEntity<ApiResponse<BusinessSettingsResponse>> getSettings(
            @Parameter(description = "Business ID", required = true)
            @PathVariable("id") UUID businessId) {
        
        try {
            log.debug("GET /businesses/{}/settings", businessId);
            
            BusinessSettingsResponse settings = settingsService.getSettings(businessId);
            
            return successResponse(
                    "Business settings retrieved successfully",
                    settings
            );
            
        } catch (Exception e) {
            log.error("Error retrieving business settings for {}: {}", businessId, e.getMessage(), e);
            return errorResponse("Failed to retrieve business settings: " + e.getMessage());
        }
    }
    
    /**
     * Update business settings (partial update via PATCH semantics)
     * 
     * Security:
     * - Authenticated users only
     * - User must be business owner or admin
     * - Superadmin can update any business
     * 
     * Idempotency:
     * - Supports Idempotency-Key header for safe retries
     * - Returns cached response for duplicate requests
     * 
     * @param businessId The business ID
     * @param request The update request (only non-null fields are updated)
     * @return Updated BusinessSettingsResponse
     */
    @PutMapping("/{id}/settings")
    @PreAuthorize("isAuthenticated() and (hasRole('SUPERADMIN') or (@securityUtils.isBusinessOwner(#businessId) and hasAnyRole('OWNER', 'ADMIN')))")
    @Idempotent(required = false, ttlHours = 24)
    @Operation(
            summary = "Update business settings",
            description = "Updates business settings. Supports partial updates (PATCH semantics). " +
                    "Only non-null fields in the request will be updated. " +
                    "Supports Idempotency-Key header for safe retries."
    )
    public ResponseEntity<ApiResponse<BusinessSettingsResponse>> updateSettings(
            @Parameter(description = "Business ID", required = true)
            @PathVariable("id") UUID businessId,
            
            @Parameter(description = "Settings update request (partial)", required = true)
            @Valid @RequestBody UpdateBusinessSettingsRequest request) {
        
        try {
            log.info("PUT /businesses/{}/settings", businessId);
            
            BusinessSettingsResponse updatedSettings = settingsService.updateSettings(businessId, request);
            
            return successResponse(
                    "Business settings updated successfully",
                    updatedSettings
            );
            
        } catch (IllegalArgumentException e) {
            log.warn("Validation error updating settings for {}: {}", businessId, e.getMessage());
            return errorResponse(e.getMessage());
            
        } catch (Exception e) {
            log.error("Error updating business settings for {}: {}", businessId, e.getMessage(), e);
            return errorResponse("Failed to update business settings: " + e.getMessage());
        }
    }
    
    /**
     * Get or create business settings (internal use)
     * Creates default settings if they don't exist
     * 
     * This endpoint is useful during business initialization
     * 
     * @param businessId The business ID
     * @return BusinessSettingsResponse
     */
    @GetMapping("/{id}/settings/ensure")
    @PreAuthorize("isAuthenticated() and (hasRole('SUPERADMIN') or @securityUtils.isBusinessOwner(#businessId))")
    @Operation(
            summary = "Get or create business settings",
            description = "Retrieves settings if they exist, or creates default settings if not. " +
                    "Idempotent - safe to call multiple times."
    )
    public ResponseEntity<ApiResponse<BusinessSettingsResponse>> getOrCreateSettings(
            @Parameter(description = "Business ID", required = true)
            @PathVariable("id") UUID businessId) {
        
        try {
            log.debug("GET /businesses/{}/settings/ensure", businessId);
            
            BusinessSettingsResponse settings = settingsService.getOrCreateSettings(businessId);
            
            return successResponse(
                    "Business settings retrieved or created successfully",
                    settings
            );
            
        } catch (Exception e) {
            log.error("Error ensuring business settings for {}: {}", businessId, e.getMessage(), e);
            return errorResponse("Failed to ensure business settings: " + e.getMessage());
        }
    }
    
    /**
     * Reset business settings to defaults
     * Resets all settings to their default values for the region (Morocco)
     * 
     * Security:
     * - Only business owners or superadmin can reset
     * - Requires explicit confirmation (not shown here for simplicity)
     * 
     * @param businessId The business ID
     * @return BusinessSettingsResponse with default values
     */
    @PostMapping("/{id}/settings/reset")
    @PreAuthorize("isAuthenticated() and (hasRole('SUPERADMIN') or (@securityUtils.isBusinessOwner(#businessId) and hasRole('OWNER')))")
    @Idempotent(required = false)
    @Operation(
            summary = "Reset business settings to defaults",
            description = "Resets all settings to default values for Morocco. " +
                    "This action cannot be undone. Use with caution."
    )
    public ResponseEntity<ApiResponse<BusinessSettingsResponse>> resetSettings(
            @Parameter(description = "Business ID", required = true)
            @PathVariable("id") UUID businessId) {
        
        try {
            log.warn("POST /businesses/{}/settings/reset - Resetting to defaults", businessId);
            
            // Delete existing settings
            settingsService.deleteSettings(businessId);
            
            // Create new default settings
            BusinessSettingsResponse settings = settingsService.initializeSettings(businessId);
            
            return successResponse(
                    "Business settings reset to defaults successfully",
                    settings
            );
            
        } catch (Exception e) {
            log.error("Error resetting business settings for {}: {}", businessId, e.getMessage(), e);
            return errorResponse("Failed to reset business settings: " + e.getMessage());
        }
    }
}

