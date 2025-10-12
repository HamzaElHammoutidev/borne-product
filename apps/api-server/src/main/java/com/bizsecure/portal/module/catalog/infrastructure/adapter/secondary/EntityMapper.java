package com.bizsecure.portal.module.catalog.infrastructure.adapter.secondary;

import com.bizsecure.portal.module.catalog.domain.entity.Product;
import com.bizsecure.portal.module.catalog.domain.entity.Category;
import com.bizsecure.portal.module.catalog.infrastructure.persistence.entity.ProductEntity;
import com.bizsecure.portal.module.catalog.infrastructure.persistence.entity.CategoryEntity;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * Entity Mapper
 * Converts between domain entities and JPA entities
 */
@Component
@Slf4j
public class EntityMapper {
    
    /**
     * Convert ProductEntity (JPA) to Product (domain)
     */
    public Product toDomain(ProductEntity entity) {
        if (entity == null) {
            return null;
        }
        
        Product product = new Product(
            entity.getName(),
            entity.getUnitPrice(),
            entity.getBusinessId(),
            Product.ProductType.valueOf(entity.getType().name())
        );
        
        product.setId(entity.getId());
        product.setCategoryId(entity.getCategoryId());
        product.setCode(entity.getCode());
        product.setSku(entity.getSku());
        product.setDescription(entity.getDescription());
        product.setCostPrice(entity.getCostPrice());
        product.setUnit(entity.getUnit());
        product.setVatRate(entity.getVatRate());
        product.setStockQuantity(entity.getStockQuantity());
        product.setStockAlertThreshold(entity.getStockAlertThreshold());
        product.setIsActive(entity.getIsActive());
        product.setTrackInventory(entity.getTrackInventory());
        product.setBarcode(entity.getBarcode());
        product.setBrand(entity.getBrand());
        product.setSupplier(entity.getSupplier());
        product.setCreatedAt(entity.getCreatedAt());
        product.setUpdatedAt(entity.getUpdatedAt());
        product.setCreatedBy(entity.getCreatedBy());
        product.setUpdatedBy(entity.getUpdatedBy());
        
        return product;
    }
    
    /**
     * Convert Product (domain) to ProductEntity (JPA)
     */
    public ProductEntity toEntity(Product product) {
        if (product == null) {
            return null;
        }
        
        ProductEntity entity = new ProductEntity();
        entity.setId(product.getId());
        entity.setBusinessId(product.getBusinessId());
        entity.setCategoryId(product.getCategoryId());
        entity.setName(product.getName());
        entity.setCode(product.getCode());
        entity.setSku(product.getSku());
        entity.setDescription(product.getDescription());
        entity.setType(ProductEntity.ProductTypeEnum.valueOf(product.getType().name()));
        entity.setUnitPrice(product.getUnitPrice());
        entity.setCostPrice(product.getCostPrice());
        entity.setUnit(product.getUnit());
        entity.setVatRate(product.getVatRate());
        entity.setStockQuantity(product.getStockQuantity());
        entity.setStockAlertThreshold(product.getStockAlertThreshold());
        entity.setIsActive(product.getIsActive());
        entity.setTrackInventory(product.getTrackInventory());
        entity.setBarcode(product.getBarcode());
        entity.setBrand(product.getBrand());
        entity.setSupplier(product.getSupplier());
        entity.setCreatedAt(product.getCreatedAt());
        entity.setUpdatedAt(product.getUpdatedAt());
        entity.setCreatedBy(product.getCreatedBy());
        entity.setUpdatedBy(product.getUpdatedBy());
        
        return entity;
    }
    
    /**
     * Convert CategoryEntity (JPA) to Category (domain)
     */
    public Category toDomain(CategoryEntity entity) {
        if (entity == null) {
            return null;
        }
        
        Category category = new Category(entity.getName(), entity.getBusinessId());
        
        category.setId(entity.getId());
        category.setDescription(entity.getDescription());
        category.setCode(entity.getCode());
        category.setParentId(entity.getParentId());
        category.setSortOrder(entity.getSortOrder());
        category.setIsActive(entity.getIsActive());
        category.setIcon(entity.getIcon());
        category.setColor(entity.getColor());
        category.setProductCount(entity.getProductCount());
        category.setServiceCount(entity.getServiceCount());
        category.setCreatedAt(entity.getCreatedAt());
        category.setUpdatedAt(entity.getUpdatedAt());
        category.setCreatedBy(entity.getCreatedBy());
        category.setUpdatedBy(entity.getUpdatedBy());
        
        return category;
    }
    
    /**
     * Convert Category (domain) to CategoryEntity (JPA)
     */
    public CategoryEntity toEntity(Category category) {
        if (category == null) {
            return null;
        }
        
        CategoryEntity entity = new CategoryEntity();
        entity.setId(category.getId());
        entity.setBusinessId(category.getBusinessId());
        entity.setName(category.getName());
        entity.setDescription(category.getDescription());
        entity.setCode(category.getCode());
        entity.setParentId(category.getParentId());
        entity.setSortOrder(category.getSortOrder());
        entity.setIsActive(category.getIsActive());
        entity.setIcon(category.getIcon());
        entity.setColor(category.getColor());
        entity.setProductCount(category.getProductCount());
        entity.setServiceCount(category.getServiceCount());
        entity.setCreatedAt(category.getCreatedAt());
        entity.setUpdatedAt(category.getUpdatedAt());
        entity.setCreatedBy(category.getCreatedBy());
        entity.setUpdatedBy(category.getUpdatedBy());
        
        return entity;
    }
}

