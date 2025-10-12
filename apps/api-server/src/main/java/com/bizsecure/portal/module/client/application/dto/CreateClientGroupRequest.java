package com.bizsecure.portal.module.client.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Create Client Group Request DTO
 * 
 * Validation Rules:
 * - name is required and must be unique within business
 * - description is optional
 * - groupType defaults to MANUAL
 * - color is optional (hex color code for UI)
 * - icon is optional (icon identifier for UI)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateClientGroupRequest {
    
    /**
     * Group name (unique within business)
     */
    @NotBlank(message = "Group name is required")
    @Size(max = 100, message = "Group name must not exceed 100 characters")
    private String name;
    
    /**
     * Group description
     */
    @Size(max = 500, message = "Description must not exceed 500 characters")
    private String description;
    
    /**
     * Group type: MANUAL, AUTO, SYSTEM
     */
    @Size(max = 20, message = "Group type must not exceed 20 characters")
    @Builder.Default
    private String groupType = "MANUAL";
    
    /**
     * Color for UI display (hex code, e.g., #FF5733)
     */
    @Size(max = 7, message = "Color must be hex code (e.g., #FF5733)")
    private String color;
    
    /**
     * Icon identifier for UI (e.g., "users", "star", "building")
     */
    @Size(max = 50, message = "Icon must not exceed 50 characters")
    private String icon;
    
    /**
     * Sort order for UI display
     */
    @Builder.Default
    private Integer sortOrder = 0;
    
    /**
     * Filter criteria for AUTO groups (JSON format, future feature)
     */
    private String criteria;
}

