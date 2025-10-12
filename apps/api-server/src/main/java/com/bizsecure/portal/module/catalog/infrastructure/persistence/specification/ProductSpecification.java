package com.bizsecure.portal.module.catalog.infrastructure.persistence.specification;

import com.bizsecure.portal.module.catalog.infrastructure.persistence.entity.ProductEntity;
import com.bizsecure.portal.module.catalog.infrastructure.persistence.entity.ProductEntity.ProductTypeEnum;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Product Specification Builder
 * Provides dynamic query building for advanced product search
 * Uses JPA Criteria API for type-safe queries
 */
public class ProductSpecification {
    
    /**
     * Build specification from search criteria
     * Note: Category filtering by name is handled at service layer via ID lookup
     */
    public static Specification<ProductEntity> buildSearchSpec(
            UUID businessId,
            String query,
            String type,
            UUID categoryId,
            List<UUID> categoryIds,
            Boolean isActive,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Boolean lowStockOnly,
            Boolean inStockOnly,
            Boolean outOfStockOnly,
            String brand,
            String supplier,
            Boolean trackInventory) {
        
        return (root, criteriaQuery, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();
            
            // Always filter by business ID (multi-tenant isolation)
            predicates.add(criteriaBuilder.equal(root.get("businessId"), businessId));
            
            // Full-text search on name
            if (query != null && !query.trim().isEmpty()) {
                String likePattern = "%" + query.toLowerCase() + "%";
                predicates.add(
                    criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("name")), 
                        likePattern
                    )
                );
            }
            
            // Filter by product type
            if (type != null && !type.isEmpty()) {
                try {
                    ProductTypeEnum typeEnum = ProductTypeEnum.valueOf(type.toUpperCase());
                    predicates.add(criteriaBuilder.equal(root.get("type"), typeEnum));
                } catch (IllegalArgumentException e) {
                    // Invalid type, skip filter
                }
            }
            
            // Filter by category ID
            if (categoryId != null) {
                predicates.add(criteriaBuilder.equal(root.get("categoryId"), categoryId));
            }
            
            // Filter by multiple category IDs
            if (categoryIds != null && !categoryIds.isEmpty()) {
                predicates.add(root.get("categoryId").in(categoryIds));
            }
            
            // Note: categoryName filtering is handled at service layer
            // by looking up category ID from name before calling this spec
            
            // Filter by active status
            if (isActive != null) {
                predicates.add(criteriaBuilder.equal(root.get("isActive"), isActive));
            }
            
            // Price range filter
            if (minPrice != null) {
                predicates.add(
                    criteriaBuilder.greaterThanOrEqualTo(root.get("unitPrice"), minPrice)
                );
            }
            if (maxPrice != null) {
                predicates.add(
                    criteriaBuilder.lessThanOrEqualTo(root.get("unitPrice"), maxPrice)
                );
            }
            
            // Low stock filter
            if (lowStockOnly != null && lowStockOnly) {
                predicates.add(criteriaBuilder.equal(root.get("trackInventory"), true));
                predicates.add(
                    criteriaBuilder.lessThanOrEqualTo(
                        root.get("stockQuantity"), 
                        root.get("stockAlertThreshold")
                    )
                );
            }
            
            // In stock filter (OK stock)
            if (inStockOnly != null && inStockOnly) {
                predicates.add(criteriaBuilder.equal(root.get("trackInventory"), true));
                predicates.add(
                    criteriaBuilder.greaterThan(
                        root.get("stockQuantity"), 
                        root.get("stockAlertThreshold")
                    )
                );
            }
            
            // Out of stock filter
            if (outOfStockOnly != null && outOfStockOnly) {
                predicates.add(criteriaBuilder.equal(root.get("trackInventory"), true));
                predicates.add(
                    criteriaBuilder.lessThanOrEqualTo(root.get("stockQuantity"), 0)
                );
            }
            
            // Brand filter
            if (brand != null && !brand.trim().isEmpty()) {
                predicates.add(
                    criteriaBuilder.equal(
                        criteriaBuilder.lower(root.get("brand")), 
                        brand.toLowerCase()
                    )
                );
            }
            
            // Supplier filter
            if (supplier != null && !supplier.trim().isEmpty()) {
                predicates.add(
                    criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("supplier")), 
                        "%" + supplier.toLowerCase() + "%"
                    )
                );
            }
            
            // Track inventory filter
            if (trackInventory != null) {
                predicates.add(criteriaBuilder.equal(root.get("trackInventory"), trackInventory));
            }
            
            return criteriaBuilder.and(predicates.toArray(new Predicate[0]));
        };
    }
    
    /**
     * Specification for active products only
     */
    public static Specification<ProductEntity> isActive() {
        return (root, query, criteriaBuilder) -> 
            criteriaBuilder.equal(root.get("isActive"), true);
    }
    
    /**
     * Specification for products by business
     */
    public static Specification<ProductEntity> byBusinessId(UUID businessId) {
        return (root, query, criteriaBuilder) -> 
            criteriaBuilder.equal(root.get("businessId"), businessId);
    }
    
    /**
     * Specification for products by category
     */
    public static Specification<ProductEntity> byCategoryId(UUID categoryId) {
        return (root, query, criteriaBuilder) -> 
            criteriaBuilder.equal(root.get("categoryId"), categoryId);
    }
    
    /**
     * Specification for products in price range
     */
    public static Specification<ProductEntity> inPriceRange(BigDecimal minPrice, BigDecimal maxPrice) {
        return (root, query, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();
            
            if (minPrice != null) {
                predicates.add(criteriaBuilder.greaterThanOrEqualTo(root.get("unitPrice"), minPrice));
            }
            if (maxPrice != null) {
                predicates.add(criteriaBuilder.lessThanOrEqualTo(root.get("unitPrice"), maxPrice));
            }
            
            return criteriaBuilder.and(predicates.toArray(new Predicate[0]));
        };
    }
    
    /**
     * Specification for low stock products
     */
    public static Specification<ProductEntity> isLowStock() {
        return (root, query, criteriaBuilder) -> 
            criteriaBuilder.and(
                criteriaBuilder.equal(root.get("trackInventory"), true),
                criteriaBuilder.lessThanOrEqualTo(
                    root.get("stockQuantity"), 
                    root.get("stockAlertThreshold")
                )
            );
    }
    
    /**
     * Specification for out of stock products
     */
    public static Specification<ProductEntity> isOutOfStock() {
        return (root, query, criteriaBuilder) -> 
            criteriaBuilder.and(
                criteriaBuilder.equal(root.get("trackInventory"), true),
                criteriaBuilder.equal(root.get("stockQuantity"), 0)
            );
    }
    
    /**
     * Specification for products by type
     */
    public static Specification<ProductEntity> byType(ProductTypeEnum type) {
        return (root, query, criteriaBuilder) -> 
            criteriaBuilder.equal(root.get("type"), type);
    }
    
    /**
     * Specification for text search (name and description)
     */
    public static Specification<ProductEntity> textSearch(String searchTerm) {
        return (root, query, criteriaBuilder) -> {
            if (searchTerm == null || searchTerm.trim().isEmpty()) {
                return criteriaBuilder.conjunction();
            }
            
            String likePattern = "%" + searchTerm.toLowerCase() + "%";
            
            return criteriaBuilder.or(
                criteriaBuilder.like(criteriaBuilder.lower(root.get("name")), likePattern),
                criteriaBuilder.like(criteriaBuilder.lower(root.get("description")), likePattern),
                criteriaBuilder.like(criteriaBuilder.lower(root.get("code")), likePattern),
                criteriaBuilder.like(criteriaBuilder.lower(root.get("sku")), likePattern)
            );
        };
    }
}

