package com.bizsecure.portal.controller;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.module.business.application.dto.BusinessListResponse;
import com.bizsecure.portal.module.business.application.dto.BusinessResponse;
import com.bizsecure.portal.module.business.application.dto.CreateBusinessRequest;
import com.bizsecure.portal.module.business.application.dto.UpdateBusinessRequest;
import com.bizsecure.portal.module.business.application.port.primary.BusinessUseCase;
import com.bizsecure.portal.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.Parameter;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * Enterprise Controller (Legacy Adapter)
 * Delegates to modular BusinessUseCase
 * Maintains backward compatibility for frontend
 */
@RestController
@RequestMapping("/enterprises")
@Tag(name = "Enterprise", description = "Enterprise management endpoints (Legacy - use /business instead)")
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class EnterpriseController extends BaseController {
    
    private static final Logger logger = LoggerFactory.getLogger(EnterpriseController.class);
    
    private final BusinessUseCase businessUseCase;
    private final SecurityUtils securityUtils;
    
    /**
     * Get enterprise by ID
     */
    @GetMapping("/{id}")
    @Operation(
        summary = "Get Enterprise", 
        description = "Get enterprise details by ID. Use 'default-enterprise' for system business."
    )
    @PreAuthorize("isAuthenticated()")
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "Enterprise retrieved successfully",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "400", 
            description = "Invalid enterprise ID format",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "404", 
            description = "Enterprise not found",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<BusinessResponse>> getEnterprise(
            @Parameter(description = "Enterprise ID or 'default-enterprise' for system business")
            @PathVariable String id) {
        try {
            // Handle special case for default-enterprise
            if ("default-enterprise".equals(id)) {
                logger.info("Request for default enterprise - returning user's business");
                UUID ownerId = securityUtils.getCurrentUserId();
                BusinessResponse business = businessUseCase.getBusinessByOwnerId(ownerId);
                return successResponse("Default enterprise retrieved successfully", business);
            }
            
            UUID businessId = UUID.fromString(id);
            BusinessResponse business = businessUseCase.getBusinessById(businessId);
            
            logger.info("Retrieved enterprise: {}", business.getBusinessName());
            return successResponse("Enterprise retrieved successfully", business);
            
        } catch (IllegalArgumentException e) {
            logger.error("Invalid enterprise ID format: {}", id, e);
            return errorResponse("Invalid enterprise ID format");
        } catch (Exception e) {
            logger.error("Failed to retrieve enterprise: {}", id, e);
            return errorResponse("Failed to retrieve enterprise: " + e.getMessage());
        }
    }
    
    /**
     * Get all enterprises (superadmin only)
     */
    @GetMapping
    @Operation(summary = "Get all enterprises", description = "Get all enterprises (superadmin only)")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<ApiResponse<List<BusinessListResponse>>> getAllEnterprises() {
        try {
            // Get all businesses using the modular service
            Page<BusinessListResponse> page = businessUseCase.getAllBusinesses(0, 100, "businessName", "ASC");
            List<BusinessListResponse> enterprises = page.getContent();
            
            logger.info("Retrieved {} enterprises", enterprises.size());
            return successResponse("Enterprises retrieved successfully", enterprises);
            
        } catch (Exception e) {
            logger.error("Failed to retrieve enterprises", e);
            return errorResponse("Failed to retrieve enterprises: " + e.getMessage());
        }
    }
    
    /**
     * Create a new enterprise (superadmin only)
     */
    @PostMapping
    @Operation(summary = "Create enterprise", description = "Create a new enterprise (superadmin only)")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<ApiResponse<BusinessResponse>> createEnterprise(
            @RequestBody CreateBusinessRequest request) {
        try {
            BusinessResponse business = businessUseCase.createBusiness(request);
            logger.info("Created enterprise: {}", business.getBusinessName());
            return successResponse("Enterprise created successfully", business);
            
        } catch (Exception e) {
            logger.error("Failed to create enterprise", e);
            return errorResponse("Failed to create enterprise: " + e.getMessage());
        }
    }
    
    /**
     * Update enterprise (superadmin only)
     */
    @PutMapping("/{id}")
    @Operation(summary = "Update enterprise", description = "Update enterprise details (superadmin only)")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<ApiResponse<BusinessResponse>> updateEnterprise(
            @PathVariable String id, 
            @RequestBody UpdateBusinessRequest request) {
        try {
            UUID businessId = UUID.fromString(id);
            BusinessResponse business = businessUseCase.updateBusiness(businessId, request);
            
            logger.info("Updated enterprise: {}", business.getBusinessName());
            return successResponse("Enterprise updated successfully", business);
            
        } catch (IllegalArgumentException e) {
            logger.error("Invalid enterprise ID format: {}", id, e);
            return errorResponse("Invalid enterprise ID format");
        } catch (Exception e) {
            logger.error("Failed to update enterprise: {}", id, e);
            return errorResponse("Failed to update enterprise: " + e.getMessage());
        }
    }
    
    /**
     * Delete enterprise (superadmin only)
     */
    @DeleteMapping("/{id}")
    @Operation(summary = "Delete enterprise", description = "Delete enterprise (superadmin only)")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<ApiResponse<String>> deleteEnterprise(@PathVariable String id) {
        try {
            UUID businessId = UUID.fromString(id);
            businessUseCase.deleteBusiness(businessId);
            
            logger.info("Deleted enterprise: {}", id);
            return successResponse("Enterprise deleted successfully");
            
        } catch (IllegalArgumentException e) {
            logger.error("Invalid enterprise ID format: {}", id, e);
            return errorResponse("Invalid enterprise ID format");
        } catch (Exception e) {
            logger.error("Failed to delete enterprise: {}", id, e);
            return errorResponse("Failed to delete enterprise: " + e.getMessage());
        }
    }
}
