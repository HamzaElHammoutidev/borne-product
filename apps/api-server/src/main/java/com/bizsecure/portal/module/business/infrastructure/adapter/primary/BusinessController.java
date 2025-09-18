package com.bizsecure.portal.module.business.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.module.business.application.dto.BusinessSettingsRequest;
import com.bizsecure.portal.module.business.application.port.primary.BusinessUseCase;
import com.bizsecure.portal.module.business.domain.entity.Business;
import com.bizsecure.portal.security.SecurityUtils;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/business")
public class BusinessController extends BaseController {
    
    private static final Logger logger = LoggerFactory.getLogger(BusinessController.class);
    
    private final BusinessUseCase businessUseCase;
    private final SecurityUtils securityUtils;
    
    @Autowired
    public BusinessController(BusinessUseCase businessUseCase, SecurityUtils securityUtils) {
        this.businessUseCase = businessUseCase;
        this.securityUtils = securityUtils;
    }
    
    @GetMapping("/settings")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Business>> getBusinessSettings() {
        try {
            UUID ownerId = securityUtils.getCurrentUserId();
            logger.info("Getting business settings for user: {}", ownerId);
            
            Business business = businessUseCase.getBusinessSettings(ownerId);
            return successResponse("Business settings retrieved successfully", business);
        } catch (Exception e) {
            logger.error("Failed to get business settings", e);
            return errorResponse("Failed to retrieve business settings: " + e.getMessage());
        }
    }
    
    @PatchMapping("/settings")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Business>> updateBusinessSettings(
            @Valid @RequestBody BusinessSettingsRequest request) {
        try {
            UUID ownerId = securityUtils.getCurrentUserId();
            logger.info("Updating business settings for user: {}", ownerId);
            
            Business updatedBusiness = businessUseCase.updateBusinessSettings(ownerId, request);
            return successResponse("Business settings updated successfully", updatedBusiness);
        } catch (IllegalArgumentException e) {
            logger.warn("Business settings update validation failed", e);
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            logger.error("Failed to update business settings", e);
            return errorResponse("Failed to update business settings: " + e.getMessage());
        }
    }
    
    @GetMapping("/health")
    public ResponseEntity<ApiResponse<String>> health() {
        return successResponse("Business service is healthy");
    }
}
