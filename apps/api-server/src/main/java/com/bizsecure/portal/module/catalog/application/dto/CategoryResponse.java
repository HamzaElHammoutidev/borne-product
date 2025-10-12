package com.bizsecure.portal.module.catalog.application.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CategoryResponse {
    
    private UUID id;
    private UUID businessId;
    private String name;
    private String description;
    private String code;
    private UUID parentId;
    private String parentName;
    private Integer sortOrder;
    private Boolean isActive;
    private String icon;
    private String color;
    private Integer productCount;
    private Integer serviceCount;
    private Integer totalItemCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private UUID createdBy;
    private UUID updatedBy;
}

