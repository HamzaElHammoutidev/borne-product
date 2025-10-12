package com.bizsecure.portal.module.business.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.module.business.application.dto.*;
import com.bizsecure.portal.module.business.application.port.primary.BusinessUseCase;
import com.bizsecure.portal.module.business.domain.entity.Business;
import com.bizsecure.portal.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * Business Management REST Controller
 * Provides comprehensive CRUD operations, search, and statistics for businesses
 */
@RestController
@RequestMapping("/business")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Business Management", description = "APIs for managing businesses and organizations")
public class BusinessController extends BaseController {
    
    private final BusinessUseCase businessUseCase;
    private final SecurityUtils securityUtils;
    
    /**
     * Create a new business
     */
    @PostMapping
    @PreAuthorize("hasRole('SUPERADMIN')")
    @Operation(summary = "Create a new business", description = "Creates a new business organization")
    public ResponseEntity<ApiResponse<BusinessResponse>> createBusiness(
            @Valid @RequestBody CreateBusinessRequest request) {
        try {
            log.info("Creating business: {}", request.getBusinessName());
            BusinessResponse business = businessUseCase.createBusiness(request);
            log.info("Business created successfully with ID: {}", business.getId());
            return createdResponse("Business created successfully", business);
        } catch (IllegalArgumentException e) {
            log.error("Validation error creating business: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error creating business: {}", e.getMessage(), e);
            return errorResponse("Failed to create business");
        }
    }
    
    /**
     * Get business by ID
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasRole('SUPERADMIN') or @securityUtils.isBusinessOwner(#id)")
    @Operation(summary = "Get business by ID", description = "Retrieves business details by ID")
    public ResponseEntity<ApiResponse<BusinessResponse>> getBusinessById(
            @Parameter(description = "Business ID") @PathVariable UUID id) {
        try {
            log.info("Getting business by ID: {}", id);
            BusinessResponse business = businessUseCase.getBusinessById(id);
            return successResponse("Business retrieved successfully", business);
        } catch (IllegalArgumentException e) {
            log.error("Business not found: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error retrieving business: {}", e.getMessage(), e);
            return errorResponse("Failed to retrieve business");
        }
    }
    
    /**
     * Get business settings (for current user)
     */
    @GetMapping("/settings")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Get business settings", description = "Retrieves business settings for current user")
    public ResponseEntity<ApiResponse<Business>> getBusinessSettings() {
        try {
            UUID ownerId = securityUtils.getCurrentUserId();
            log.info("Getting business settings for user: {}", ownerId);
            
            Business business = businessUseCase.getBusinessSettings(ownerId);
            return successResponse("Business settings retrieved successfully", business);
        } catch (Exception e) {
            log.error("Failed to get business settings", e);
            return errorResponse("Failed to retrieve business settings: " + e.getMessage());
        }
    }
    
    /**
     * Get current user's business
     */
    @GetMapping("/my-business")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Get my business", description = "Retrieves business for current authenticated user")
    public ResponseEntity<ApiResponse<BusinessResponse>> getMyBusiness() {
        try {
            UUID ownerId = securityUtils.getCurrentUserId();
            log.info("Getting business for user: {}", ownerId);
            
            BusinessResponse business = businessUseCase.getBusinessByOwnerId(ownerId);
            return successResponse("Business retrieved successfully", business);
        } catch (Exception e) {
            log.error("Failed to get business", e);
            return errorResponse("Failed to retrieve business: " + e.getMessage());
        }
    }
    
    /**
     * Update business
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('SUPERADMIN') or (@securityUtils.isBusinessOwner(#id) and hasAnyRole('ADMIN'))")
    @Operation(summary = "Update business", description = "Updates an existing business")
    public ResponseEntity<ApiResponse<BusinessResponse>> updateBusiness(
            @Parameter(description = "Business ID") @PathVariable UUID id,
            @Valid @RequestBody UpdateBusinessRequest request) {
        try {
            log.info("Updating business with ID: {}", id);
            BusinessResponse business = businessUseCase.updateBusiness(id, request);
            log.info("Business updated successfully: {}", id);
            return successResponse("Business updated successfully", business);
        } catch (IllegalArgumentException e) {
            log.error("Validation error updating business: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error updating business: {}", e.getMessage(), e);
            return errorResponse("Failed to update business");
        }
    }
    
    /**
     * Update business settings (simplified endpoint)
     */
    @PatchMapping("/settings")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Update business settings", description = "Updates business settings for current user")
    public ResponseEntity<ApiResponse<Business>> updateBusinessSettings(
            @Valid @RequestBody BusinessSettingsRequest request) {
        try {
            UUID ownerId = securityUtils.getCurrentUserId();
            log.info("Updating business settings for user: {}", ownerId);
            
            Business updatedBusiness = businessUseCase.updateBusinessSettings(ownerId, request);
            return successResponse("Business settings updated successfully", updatedBusiness);
        } catch (IllegalArgumentException e) {
            log.warn("Business settings update validation failed", e);
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Failed to update business settings", e);
            return errorResponse("Failed to update business settings: " + e.getMessage());
        }
    }
    
    /**
     * Update business subscription
     */
    @PatchMapping("/{id}/subscription")
    @PreAuthorize("hasRole('SUPERADMIN')")
    @Operation(summary = "Update business subscription", description = "Updates subscription status and plan for a business")
    public ResponseEntity<ApiResponse<BusinessResponse>> updateSubscription(
            @Parameter(description = "Business ID") @PathVariable UUID id,
            @Valid @RequestBody UpdateSubscriptionRequest request) {
        try {
            log.info("Updating subscription for business ID: {}", id);
            BusinessResponse business = businessUseCase.updateSubscription(id, request);
            log.info("Subscription updated successfully for business: {}", id);
            return successResponse("Subscription updated successfully", business);
        } catch (IllegalArgumentException e) {
            log.error("Error updating subscription: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error updating subscription: {}", e.getMessage(), e);
            return errorResponse("Failed to update subscription");
        }
    }
    
    /**
     * Activate business
     */
    @PostMapping("/{id}/activate")
    @PreAuthorize("hasRole('SUPERADMIN')")
    @Operation(summary = "Activate business", description = "Activates a deactivated business")
    public ResponseEntity<ApiResponse<BusinessResponse>> activateBusiness(
            @Parameter(description = "Business ID") @PathVariable UUID id) {
        try {
            log.info("Activating business ID: {}", id);
            BusinessResponse business = businessUseCase.activateBusiness(id);
            return successResponse("Business activated successfully", business);
        } catch (Exception e) {
            log.error("Error activating business: {}", e.getMessage(), e);
            return errorResponse("Failed to activate business: " + e.getMessage());
        }
    }
    
    /**
     * Deactivate business
     */
    @PostMapping("/{id}/deactivate")
    @PreAuthorize("hasRole('SUPERADMIN')")
    @Operation(summary = "Deactivate business", description = "Deactivates an active business")
    public ResponseEntity<ApiResponse<BusinessResponse>> deactivateBusiness(
            @Parameter(description = "Business ID") @PathVariable UUID id) {
        try {
            log.info("Deactivating business ID: {}", id);
            BusinessResponse business = businessUseCase.deactivateBusiness(id);
            return successResponse("Business deactivated successfully", business);
        } catch (Exception e) {
            log.error("Error deactivating business: {}", e.getMessage(), e);
            return errorResponse("Failed to deactivate business: " + e.getMessage());
        }
    }
    
    /**
     * Delete business
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('SUPERADMIN')")
    @Operation(summary = "Delete business", description = "Permanently deletes a business")
    public ResponseEntity<ApiResponse<Void>> deleteBusiness(
            @Parameter(description = "Business ID") @PathVariable UUID id) {
        try {
            log.info("Deleting business ID: {}", id);
            businessUseCase.deleteBusiness(id);
            return successResponse("Business deleted successfully");
        } catch (Exception e) {
            log.error("Error deleting business: {}", e.getMessage(), e);
            return errorResponse("Failed to delete business: " + e.getMessage());
        }
    }
    
    /**
     * Get all businesses (paginated)
     */
    @GetMapping
    @PreAuthorize("hasRole('SUPERADMIN')")
    @Operation(summary = "Get all businesses", description = "Retrieves paginated list of all businesses")
    public ResponseEntity<ApiResponse<Page<BusinessListResponse>>> getAllBusinesses(
            @Parameter(description = "Page number") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Sort by field") @RequestParam(defaultValue = "businessName") String sortBy,
            @Parameter(description = "Sort direction") @RequestParam(defaultValue = "ASC") String sortDirection) {
        try {
            log.info("Getting all businesses - page: {}, size: {}", page, size);
            Page<BusinessListResponse> businesses = businessUseCase.getAllBusinesses(page, size, sortBy, sortDirection);
            return successResponse("Businesses retrieved successfully", businesses);
        } catch (Exception e) {
            log.error("Error retrieving businesses: {}", e.getMessage(), e);
            return errorResponse("Failed to retrieve businesses");
        }
    }
    
    /**
     * Search businesses
     */
    @PostMapping("/search")
    @PreAuthorize("hasRole('SUPERADMIN')")
    @Operation(summary = "Search businesses", description = "Searches businesses with advanced filters")
    public ResponseEntity<ApiResponse<Page<BusinessListResponse>>> searchBusinesses(
            @RequestBody BusinessSearchRequest searchRequest) {
        try {
            log.info("Searching businesses with criteria: {}", searchRequest);
            Page<BusinessListResponse> businesses = businessUseCase.searchBusinesses(searchRequest);
            return successResponse("Search completed successfully", businesses);
        } catch (Exception e) {
            log.error("Error searching businesses: {}", e.getMessage(), e);
            return errorResponse("Failed to search businesses");
        }
    }
    
    /**
     * Get business statistics
     */
    @GetMapping("/{id}/statistics")
    @PreAuthorize("hasRole('SUPERADMIN') or @securityUtils.isBusinessOwner(#id)")
    @Operation(summary = "Get business statistics", description = "Retrieves comprehensive statistics for a business")
    public ResponseEntity<ApiResponse<BusinessStatsResponse>> getBusinessStatistics(
            @Parameter(description = "Business ID") @PathVariable UUID id) {
        try {
            log.info("Getting statistics for business ID: {}", id);
            BusinessStatsResponse stats = businessUseCase.getBusinessStatistics(id);
            return successResponse("Statistics retrieved successfully", stats);
        } catch (Exception e) {
            log.error("Error retrieving statistics: {}", e.getMessage(), e);
            return errorResponse("Failed to retrieve statistics");
        }
    }
    
    /**
     * Get all active businesses
     */
    @GetMapping("/active")
    @PreAuthorize("hasRole('SUPERADMIN')")
    @Operation(summary = "Get active businesses", description = "Retrieves all active businesses")
    public ResponseEntity<ApiResponse<List<BusinessListResponse>>> getActiveBusinesses() {
        try {
            log.info("Getting all active businesses");
            List<BusinessListResponse> businesses = businessUseCase.getActiveBusinesses();
            return successResponse("Active businesses retrieved successfully", businesses);
        } catch (Exception e) {
            log.error("Error retrieving active businesses: {}", e.getMessage(), e);
            return errorResponse("Failed to retrieve active businesses");
        }
    }
    
    /**
     * Health check endpoint
     */
    @GetMapping("/health")
    @Operation(summary = "Health check", description = "Checks if the business service is healthy")
    public ResponseEntity<ApiResponse<String>> health() {
        return successResponse("Business service is healthy");
    }
}
