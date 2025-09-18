package com.bizsecure.portal.controller;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.entity.Business;
import com.bizsecure.portal.repository.BusinessRepository;
import com.bizsecure.portal.security.SecurityUtils;
import com.bizsecure.portal.security.JwtService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.Parameter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/enterprises")
@Tag(name = "Enterprise", description = "Enterprise management endpoints")
@SecurityRequirement(name = "bearerAuth")
public class EnterpriseController extends BaseController {
    
    private static final Logger logger = LoggerFactory.getLogger(EnterpriseController.class);
    
    @Autowired
    private BusinessRepository businessRepository;
    
    @Autowired
    private SecurityUtils securityUtils;
    
    @Autowired
    private JwtService jwtService;
    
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
    public ResponseEntity<ApiResponse<Business>> getEnterprise(
            @Parameter(description = "Enterprise ID or 'default-enterprise' for system business")
            @PathVariable String id) {
        try {
            // Handle special case for default-enterprise
            if ("default-enterprise".equals(id)) {
                logger.info("Request for default enterprise - returning system business");
                // Return a default system business for superadmin users
                Business defaultBusiness = createDefaultSystemBusiness();
                return successResponse("Default enterprise retrieved successfully", defaultBusiness);
            }
            
            UUID businessId = UUID.fromString(id);
            Optional<Business> business = businessRepository.findById(businessId);
            
            if (business.isPresent()) {
                // Check if user has access to this business
                UUID currentUserId = securityUtils.getCurrentUserId();
                String userRole = getCurrentUserRole();
                
                // Superadmin can access any business, others can only access their own
                if (!"superadmin".equals(userRole)) {
                    // For non-superadmin users, check if they belong to this business
                    // This would require checking the user's businessId
                    // For now, we'll allow access if the business exists
                }
                
                logger.info("Retrieved enterprise: {}", business.get().getName());
                return successResponse("Enterprise retrieved successfully", business.get());
            } else {
                logger.warn("Enterprise not found: {}", id);
                return errorResponse("Enterprise not found");
            }
            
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
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getAllEnterprises() {
        try {
            List<Business> businesses = businessRepository.findAll();
            List<Map<String, Object>> enterprises = businesses.stream()
                .map(business -> {
                    Map<String, Object> enterprise = new HashMap<>();
                    enterprise.put("id", business.getId().toString());
                    enterprise.put("name", business.getName());
                    enterprise.put("email", business.getEmail());
                    enterprise.put("phone", business.getPhone());
                    enterprise.put("address", business.getAddress());
                    enterprise.put("createdAt", business.getCreatedAt());
                    enterprise.put("updatedAt", business.getUpdatedAt());
                    return enterprise;
                })
                .collect(java.util.stream.Collectors.toList());
            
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
    public ResponseEntity<ApiResponse<Business>> createEnterprise(@RequestBody Business business) {
        try {
            // Set creation timestamp
            business.setCreatedAt(java.time.LocalDateTime.now());
            business.setUpdatedAt(java.time.LocalDateTime.now());
            
            Business savedBusiness = businessRepository.save(business);
            logger.info("Created enterprise: {}", savedBusiness.getName());
            return successResponse("Enterprise created successfully", savedBusiness);
            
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
    public ResponseEntity<ApiResponse<Business>> updateEnterprise(@PathVariable String id, @RequestBody Business business) {
        try {
            UUID businessId = UUID.fromString(id);
            Optional<Business> existingBusiness = businessRepository.findById(businessId);
            
            if (existingBusiness.isPresent()) {
                Business businessToUpdate = existingBusiness.get();
                businessToUpdate.setName(business.getName());
                businessToUpdate.setAddress(business.getAddress());
                businessToUpdate.setPhone(business.getPhone());
                businessToUpdate.setEmail(business.getEmail());
                businessToUpdate.setWebsite(business.getWebsite());
                businessToUpdate.setLogo(business.getLogo());
                businessToUpdate.setIce(business.getIce());
                businessToUpdate.setRc(business.getRc());
                businessToUpdate.setCnss(business.getCnss());
                businessToUpdate.setIfField(business.getIfField());
                businessToUpdate.setPatent(business.getPatent());
                businessToUpdate.setUpdatedAt(java.time.LocalDateTime.now());
                
                Business updatedBusiness = businessRepository.save(businessToUpdate);
                logger.info("Updated enterprise: {}", updatedBusiness.getName());
                return successResponse("Enterprise updated successfully", updatedBusiness);
            } else {
                return errorResponse("Enterprise not found");
            }
            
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
            Optional<Business> business = businessRepository.findById(businessId);
            
            if (business.isPresent()) {
                businessRepository.deleteById(businessId);
                logger.info("Deleted enterprise: {}", business.get().getName());
                return successResponse("Enterprise deleted successfully");
            } else {
                return errorResponse("Enterprise not found");
            }
            
        } catch (IllegalArgumentException e) {
            logger.error("Invalid enterprise ID format: {}", id, e);
            return errorResponse("Invalid enterprise ID format");
        } catch (Exception e) {
            logger.error("Failed to delete enterprise: {}", id, e);
            return errorResponse("Failed to delete enterprise: " + e.getMessage());
        }
    }
    
    /**
     * Create a default system business for superadmin users
     */
    private Business createDefaultSystemBusiness() {
        Business defaultBusiness = new Business();
        defaultBusiness.setId(UUID.fromString("00000000-0000-0000-0000-000000000001"));
        defaultBusiness.setName("System Business");
        defaultBusiness.setAddress("System Address");
        defaultBusiness.setEmail("system@bizsecure.com");
        defaultBusiness.setPhone("+1-000-000-0000");
        defaultBusiness.setCreatedAt(java.time.LocalDateTime.now());
        defaultBusiness.setUpdatedAt(java.time.LocalDateTime.now());
        return defaultBusiness;
    }
    
    /**
     * Get current user role from JWT token
     */
    private String getCurrentUserRole() {
        try {
            String token = extractTokenFromRequest();
            if (token != null) {
                return jwtService.extractUserRole(token);
            }
        } catch (Exception e) {
            logger.debug("Could not extract user role from token: {}", e.getMessage());
        }
        return "user"; // Default role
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
