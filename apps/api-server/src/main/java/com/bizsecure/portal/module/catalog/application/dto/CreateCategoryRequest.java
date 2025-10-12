package com.bizsecure.portal.module.catalog.application.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.util.UUID;

@Data
public class CreateCategoryRequest {
    
    @NotNull(message = "Business ID is required")
    private UUID businessId;
    
    @NotBlank(message = "Category name is required")
    @Size(max = 100, message = "Category name must not exceed 100 characters")
    private String name;
    
    @Size(max = 1000, message = "Description must not exceed 1000 characters")
    private String description;
    
    @Size(max = 20, message = "Category code must not exceed 20 characters")
    private String code;
    
    private UUID parentId;
    
    @Min(value = 0, message = "Sort order cannot be negative")
    private Integer sortOrder;
    
    @Size(max = 100, message = "Icon must not exceed 100 characters")
    private String icon;
    
    @Size(max = 20, message = "Color must not exceed 20 characters")
    private String color;
}

