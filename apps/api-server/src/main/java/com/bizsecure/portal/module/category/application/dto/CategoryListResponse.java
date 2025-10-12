package com.bizsecure.portal.module.category.application.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Response DTO for paginated list of categories
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CategoryListResponse {
    
    private List<CategoryResponse> categories;
    
    private long totalElements;
    
    private int totalPages;
    
    private int currentPage;
    
    private int pageSize;
}

