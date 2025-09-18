package com.bizsecure.portal.controller;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.dto.GenerateNumberRequest;
import com.bizsecure.portal.dto.GenerateNumberResponse;
import com.bizsecure.portal.dto.NumberingSequenceDto;
import com.bizsecure.portal.entity.NumberingSequence;
import com.bizsecure.portal.service.NumberingService;
import com.bizsecure.portal.security.JwtService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/numbering")
@Tag(name = "Numbering", description = "Numbering sequence management endpoints")
@SecurityRequirement(name = "bearerAuth")
public class NumberingController extends BaseController {
    
    private static final Logger logger = LoggerFactory.getLogger(NumberingController.class);
    
    @Autowired
    private NumberingService numberingService;
    
    @Autowired
    private JwtService jwtService;
    
    /**
     * Get all numbering sequences for the current user's business
     */
    @GetMapping
    @Operation(
        summary = "Get Numbering Sequences", 
        description = "Get all numbering sequences for the current user's business"
    )
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "Numbering sequences retrieved successfully",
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
    public ResponseEntity<ApiResponse<List<NumberingSequenceDto>>> getNumberingSequences() {
        try {
            UUID businessId = getCurrentUserBusinessId();
            logger.info("Getting numbering sequences for business: {}", businessId);
            
            List<NumberingSequenceDto> sequences = numberingService.getNumberingSequences(businessId);
            return successResponse("Numbering sequences retrieved successfully", sequences);
            
        } catch (Exception e) {
            logger.error("Failed to retrieve numbering sequences", e);
            return errorResponse("Failed to retrieve numbering sequences: " + e.getMessage());
        }
    }
    
    /**
     * Get a specific numbering sequence
     */
    @GetMapping("/{sequenceType}")
    @Operation(summary = "Get numbering sequence", description = "Get a specific numbering sequence by type")
    public ResponseEntity<ApiResponse<NumberingSequenceDto>> getNumberingSequence(
            @Parameter(description = "Sequence type (quote or invoice)") 
            @PathVariable String sequenceType) {
        try {
            UUID businessId = getCurrentUserBusinessId();
            NumberingSequence.SequenceType type = NumberingSequence.SequenceType.fromValue(sequenceType.toLowerCase());
            
            logger.info("Getting numbering sequence for business: {} and type: {}", businessId, type);
            
            Optional<NumberingSequenceDto> sequence = numberingService.getNumberingSequence(businessId, type);
            
            if (sequence.isPresent()) {
                return successResponse("Numbering sequence retrieved successfully", sequence.get());
            } else {
                return errorResponse("Numbering sequence not found");
            }
            
        } catch (IllegalArgumentException e) {
            logger.error("Invalid sequence type: {}", sequenceType, e);
            return errorResponse("Invalid sequence type: " + sequenceType);
        } catch (Exception e) {
            logger.error("Failed to retrieve numbering sequence", e);
            return errorResponse("Failed to retrieve numbering sequence: " + e.getMessage());
        }
    }
    
    /**
     * Create or update a numbering sequence
     */
    @PostMapping
    @Operation(summary = "Create/Update numbering sequence", description = "Create or update a numbering sequence")
    public ResponseEntity<ApiResponse<NumberingSequenceDto>> saveNumberingSequence(
            @Valid @RequestBody NumberingSequenceDto dto) {
        try {
            UUID businessId = getCurrentUserBusinessId();
            dto.setBusinessId(businessId);
            
            logger.info("Saving numbering sequence for business: {} and type: {}", businessId, dto.getSequenceType());
            
            NumberingSequenceDto saved = numberingService.saveNumberingSequence(dto);
            return successResponse("Numbering sequence saved successfully", saved);
            
        } catch (Exception e) {
            logger.error("Failed to save numbering sequence", e);
            return errorResponse("Failed to save numbering sequence: " + e.getMessage());
        }
    }
    
    /**
     * Generate the next number for a sequence
     */
    @PostMapping("/generate")
    @Operation(summary = "Generate next number", description = "Generate the next number in a sequence")
    public ResponseEntity<ApiResponse<GenerateNumberResponse>> generateNextNumber(
            @Valid @RequestBody GenerateNumberRequest request) {
        try {
            UUID businessId = getCurrentUserBusinessId();
            request.setBusinessId(businessId);
            
            logger.info("Generating next number for business: {} and type: {}", businessId, request.getSequenceType());
            
            GenerateNumberResponse response = numberingService.generateNextNumber(request);
            return successResponse("Number generated successfully", response);
            
        } catch (Exception e) {
            logger.error("Failed to generate number", e);
            return errorResponse("Failed to generate number: " + e.getMessage());
        }
    }
    
    /**
     * Reset a numbering sequence
     */
    @PostMapping("/{sequenceType}/reset")
    @Operation(summary = "Reset numbering sequence", description = "Reset a numbering sequence to start from 1")
    public ResponseEntity<ApiResponse<NumberingSequenceDto>> resetNumberingSequence(
            @Parameter(description = "Sequence type (quote or invoice)") 
            @PathVariable String sequenceType) {
        try {
            UUID businessId = getCurrentUserBusinessId();
            NumberingSequence.SequenceType type = NumberingSequence.SequenceType.fromValue(sequenceType.toLowerCase());
            
            logger.info("Resetting numbering sequence for business: {} and type: {}", businessId, type);
            
            NumberingSequenceDto reset = numberingService.resetNumberingSequence(businessId, type);
            return successResponse("Numbering sequence reset successfully", reset);
            
        } catch (IllegalArgumentException e) {
            logger.error("Invalid sequence type: {}", sequenceType, e);
            return errorResponse("Invalid sequence type: " + sequenceType);
        } catch (Exception e) {
            logger.error("Failed to reset numbering sequence", e);
            return errorResponse("Failed to reset numbering sequence: " + e.getMessage());
        }
    }
    
    /**
     * Delete a numbering sequence
     */
    @DeleteMapping("/{sequenceType}")
    @Operation(summary = "Delete numbering sequence", description = "Delete a numbering sequence")
    public ResponseEntity<ApiResponse<String>> deleteNumberingSequence(
            @Parameter(description = "Sequence type (quote or invoice)") 
            @PathVariable String sequenceType) {
        try {
            UUID businessId = getCurrentUserBusinessId();
            NumberingSequence.SequenceType type = NumberingSequence.SequenceType.fromValue(sequenceType.toLowerCase());
            
            logger.info("Deleting numbering sequence for business: {} and type: {}", businessId, type);
            
            numberingService.deleteNumberingSequence(businessId, type);
            return successResponse("Numbering sequence deleted successfully");
            
        } catch (IllegalArgumentException e) {
            logger.error("Invalid sequence type: {}", sequenceType, e);
            return errorResponse("Invalid sequence type: " + sequenceType);
        } catch (Exception e) {
            logger.error("Failed to delete numbering sequence", e);
            return errorResponse("Failed to delete numbering sequence: " + e.getMessage());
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
                    logger.info("Superadmin user accessing numbering system with default business ID");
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
