package com.bizsecure.portal.controller;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.module.auth.infrastructure.persistence.seed.UserDataSeeder;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin")
@Tag(name = "Admin", description = "Administrative operations")
@SecurityRequirement(name = "bearerAuth")
public class AdminController extends BaseController {
    
    private static final Logger logger = LoggerFactory.getLogger(AdminController.class);
    
    @Autowired
    private UserDataSeeder userDataSeeder;
    
    @PostMapping("/seed-superadmin")
    @Operation(
        summary = "Seed Superadmin User", 
        description = "Manually seed the superadmin user for system access. This endpoint creates the initial superadmin user if it doesn't exist."
    )
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "Superadmin user seeded successfully",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "500", 
            description = "Internal server error during seeding process",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<String>> seedSuperAdmin() {
        try {
            logger.info("Manual superadmin seeding requested");
            userDataSeeder.seedSuperAdmin();
            return successResponse("Superadmin user seeded successfully");
        } catch (Exception e) {
            logger.error("Failed to seed superadmin user", e);
            return errorResponse("Failed to seed superadmin user: " + e.getMessage());
        }
    }
}
