package com.bizsecure.portal.module.product.application.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * DTO for product list responses with pagination
 */
@Data
@AllArgsConstructor
@NoArgsConstructor
public class ProductListResponse {
    
    private List<ProductResponse> products;
    private long totalElements;
    private int totalPages;
    private int currentPage;
    private int pageSize;
}