package com.bizsecure.portal.controller;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.security.JwtService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/quotes")
@Tag(name = "Quotes", description = "Quote management endpoints")
@SecurityRequirement(name = "bearerAuth")
public class QuoteController extends BaseController {
    
    private static final Logger logger = LoggerFactory.getLogger(QuoteController.class);
    
    @Autowired
    private JwtService jwtService;
    
    @GetMapping
    @Operation(
        summary = "Get Quotes", 
        description = "Get all quotes for the current user's business or a specific enterprise. Superadmin users can specify an enterpriseId to access quotes from any business."
    )
    @PreAuthorize("isAuthenticated()")
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "Quotes retrieved successfully",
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
            responseCode = "401", 
            description = "Unauthorized - Invalid or missing token",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<List<String>>> getQuotes(
            @Parameter(description = "Enterprise ID for superadmin access")
            @RequestParam(required = false) String enterpriseId) {
        
        try {
            UUID businessId;
            
            // Handle enterpriseId parameter for superadmin access
            if (enterpriseId != null && !enterpriseId.trim().isEmpty()) {
                // Handle special case for default-enterprise
                if ("default-enterprise".equals(enterpriseId)) {
                    businessId = UUID.fromString("00000000-0000-0000-0000-000000000001");
                } else {
                    businessId = UUID.fromString(enterpriseId);
                }
            } else {
                businessId = getCurrentUserBusinessId();
            }
            
            logger.info("Getting quotes for business: {}", businessId);
            
            // Return empty list for now - this will be replaced with actual quote data
            List<String> quotes = new ArrayList<>();
            
            return successResponse("Quotes retrieved successfully", quotes);
            
        } catch (IllegalArgumentException e) {
            logger.error("Invalid enterprise ID format: {}", enterpriseId, e);
            return errorResponse("Invalid enterprise ID format");
        } catch (Exception e) {
            logger.error("Failed to retrieve quotes", e);
            return errorResponse("Failed to retrieve quotes: " + e.getMessage());
        }
    }
    
    /**
     * Get the current user's business ID from the security context
     */
    private UUID getCurrentUserBusinessId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new IllegalStateException("User not authenticated");
        }
        
        try {
            // Try to extract businessId from JWT token
            String token = extractTokenFromRequest();
            if (token != null) {
                String businessIdString = jwtService.extractBusinessId(token);
                if (businessIdString != null) {
                    return UUID.fromString(businessIdString);
                }
                
                // Check if user is superadmin - only superadmin can operate without businessId
                String userRole = jwtService.extractUserRole(token);
                if ("superadmin".equals(userRole)) {
                    logger.info("Superadmin user accessing quotes system with default business ID");
                    return UUID.fromString("00000000-0000-0000-0000-000000000001"); // Default system business ID
                }
            }
        } catch (Exception e) {
            logger.debug("Could not extract businessId from token: {}", e.getMessage());
        }
        
        // For non-superadmin users, businessId is required
        throw new IllegalStateException("Business ID is required for this operation. Only superadmin users can operate without a specific business context.");
    }
    
    /**
     * Extract JWT token from the current request
     */
    private String extractTokenFromRequest() {
        try {
            org.springframework.web.context.request.ServletRequestAttributes requestAttributes = 
                (org.springframework.web.context.request.ServletRequestAttributes) 
                org.springframework.web.context.request.RequestContextHolder.getRequestAttributes();
            if (requestAttributes != null) {
                jakarta.servlet.http.HttpServletRequest request = requestAttributes.getRequest();
                String authHeader = request.getHeader("Authorization");
                if (authHeader != null && authHeader.startsWith("Bearer ")) {
                    return authHeader.substring(7);
                }
            }
        } catch (Exception e) {
            logger.debug("Could not extract token from request: {}", e.getMessage());
        }
        return null;
    }
}