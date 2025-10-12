package com.bizsecure.portal.module.category.application.dto;

import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

/**
 * Request DTO for creating a new product category
 * Sensitive fields (name, description, code) will be encrypted during transmission
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateCategoryRequest {
    
    @NotBlank(message = "Category name is required")
    @Size(max = 100, message = "Category name must not exceed 100 characters")
    private String name;
    
    @Size(max = 1000, message = "Description must not exceed 1000 characters")
    private String description;
    
    @Size(max = 20, message = "Category code must not exceed 20 characters")
    private String code;
    
    private UUID parentId;
    
    @Min(value = 0, message = "Sort order must be at least 0")
    @Max(value = 9999, message = "Sort order must not exceed 9999")
    private Integer sortOrder = 0;
    
    private Boolean isActive = true;
    
    @Size(max = 100, message = "Icon must not exceed 100 characters")
    private String icon;
    
    @Size(max = 20, message = "Color must not exceed 20 characters")
    @Pattern(regexp = "^#[0-9A-Fa-f]{6}$|^$", message = "Color must be a valid hex color code")
    private String color;
}

