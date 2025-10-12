package com.bizsecure.portal.module.category.application.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Response DTO for product category
 * Sensitive fields (name, description, code) are encrypted in API responses
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CategoryResponse {
    
    private UUID id;
    
    private UUID businessId;
    
    private String name;  // Encrypted
    
    private String description;  // Encrypted
    
    private String code;  // Encrypted
    
    private UUID parentId;
    
    private Integer sortOrder;
    
    private Boolean isActive;
    
    private String icon;
    
    private String color;
    
    private Integer productCount;
    
    private Integer serviceCount;
    
    private LocalDateTime createdAt;
    
    private LocalDateTime updatedAt;
}

