package com.bizsecure.portal.module.catalog.application.service;

import com.bizsecure.portal.module.catalog.application.dto.CreateProductRequest;
import com.bizsecure.portal.module.catalog.application.dto.ProductResponse;
import com.bizsecure.portal.module.catalog.application.port.secondary.CategoryRepositoryPort;
import com.bizsecure.portal.module.catalog.domain.entity.Product;
import com.bizsecure.portal.module.catalog.domain.entity.Category;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * Product Mapper
 * Maps between domain entities and DTOs
 */
@Component
@RequiredArgsConstructor
public class ProductMapper {
    
    private final CategoryRepositoryPort categoryRepository;
    
    /**
     * Map CreateProductRequest to Product domain entity
     */
    public Product toDomain(CreateProductRequest request) {
        Product product = new Product(
            request.getName(),
            request.getUnitPrice(),
            request.getBusinessId(),
            Product.ProductType.valueOf(request.getType())
        );
        
        product.setCategoryId(request.getCategoryId());
        product.setCode(request.getCode());
        product.setSku(request.getSku());
        product.setDescription(request.getDescription());
        product.setCostPrice(request.getCostPrice());
        product.setUnit(request.getUnit());
        product.setVatRate(request.getVatRate() != null ? request.getVatRate() : 20);
        product.setStockQuantity(request.getStockQuantity() != null ? request.getStockQuantity() : 0);
        product.setStockAlertThreshold(request.getStockAlertThreshold());
        product.setTrackInventory(request.getTrackInventory());
        product.setBarcode(request.getBarcode());
        product.setBrand(request.getBrand());
        product.setSupplier(request.getSupplier());
        
        return product;
    }
    
    /**
     * Map Product domain entity to ProductResponse
     */
    public ProductResponse toResponse(Product product) {
        // Fetch category name if categoryId exists
        String categoryName = null;
        if (product.getCategoryId() != null) {
            categoryName = categoryRepository.findByIdAndBusinessId(product.getCategoryId(), product.getBusinessId())
                .map(Category::getName)
                .orElse(null);
        }
        
        return ProductResponse.builder()
            .id(product.getId())
            .businessId(product.getBusinessId())
            .categoryId(product.getCategoryId())
            .categoryName(categoryName)
            .name(product.getName())
            .code(product.getCode())
            .sku(product.getSku())
            .description(product.getDescription())
            .type(product.getType().name())
            .unitPrice(product.getUnitPrice())
            .costPrice(product.getCostPrice())
            .unit(product.getUnit())
            .vatRate(product.getVatRate())
            .stockQuantity(product.getStockQuantity())
            .stockAlertThreshold(product.getStockAlertThreshold())
            .isActive(product.getIsActive())
            .trackInventory(product.getTrackInventory())
            .barcode(product.getBarcode())
            .brand(product.getBrand())
            .supplier(product.getSupplier())
            .createdAt(product.getCreatedAt())
            .updatedAt(product.getUpdatedAt())
            .createdBy(product.getCreatedBy())
            .updatedBy(product.getUpdatedBy())
            .profitMargin(product.calculateProfitMargin())
            .profitMarginPercentage(product.calculateProfitMarginPercentage())
            .isStockLow(product.isStockLow())
            .build();
    }
}

