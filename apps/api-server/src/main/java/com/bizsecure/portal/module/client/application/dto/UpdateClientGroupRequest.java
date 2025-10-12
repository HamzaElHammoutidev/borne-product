package com.bizsecure.portal.module.client.application.dto;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Update Client Group Request DTO
 * 
 * All fields are optional for partial updates (PATCH semantics)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateClientGroupRequest {
    
    /**
     * Group name
     */
    @Size(max = 100, message = "Group name must not exceed 100 characters")
    private String name;
    
    /**
     * Group description
     */
    @Size(max = 500, message = "Description must not exceed 500 characters")
    private String description;
    
    /**
     * Color for UI display
     */
    @Size(max = 7, message = "Color must be hex code")
    private String color;
    
    /**
     * Icon identifier for UI
     */
    @Size(max = 50, message = "Icon must not exceed 50 characters")
    private String icon;
    
    /**
     * Sort order
     */
    private Integer sortOrder;
    
    /**
     * Filter criteria (for AUTO groups)
     */
    private String criteria;
}

