package com.bizsecure.portal.module.client.application.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Client Group Response DTO
 * 
 * Returned from API endpoints containing complete group information
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ClientGroupResponse {
    
    /**
     * Group ID
     */
    private UUID id;
    
    /**
     * Business ID (tenant)
     */
    private UUID businessId;
    
    /**
     * Group name
     */
    private String name;
    
    /**
     * Group description
     */
    private String description;
    
    /**
     * Group type (MANUAL, AUTO, SYSTEM)
     */
    private String groupType;
    
    /**
     * Color for UI display (hex code)
     */
    private String color;
    
    /**
     * Icon identifier for UI
     */
    private String icon;
    
    /**
     * Sort order for UI display
     */
    private Integer sortOrder;
    
    /**
     * Filter criteria for AUTO groups (JSON format)
     */
    private String criteria;
    
    /**
     * Number of members in this group
     */
    private Integer memberCount;
    
    /**
     * Is this group active?
     */
    private Boolean isActive;
    
    /**
     * Creation timestamp
     */
    private LocalDateTime createdAt;
    
    /**
     * Last update timestamp
     */
    private LocalDateTime updatedAt;
    
    /**
     * User who created this group
     */
    private UUID createdBy;
    
    /**
     * User who last updated this group
     */
    private UUID updatedBy;
}

