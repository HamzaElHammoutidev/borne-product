package com.bizsecure.portal.module.catalog.infrastructure.adapter.secondary;

import com.bizsecure.portal.module.catalog.application.port.secondary.ProductRepositoryPort;
import com.bizsecure.portal.module.catalog.domain.entity.Product;
import com.bizsecure.portal.module.catalog.infrastructure.persistence.entity.ProductEntity;
import com.bizsecure.portal.module.catalog.infrastructure.persistence.repository.ProductJpaRepository;
import com.bizsecure.portal.module.catalog.infrastructure.persistence.specification.ProductSpecification;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Product Repository Adapter
 * Bridges domain layer with JPA infrastructure
 * Implements ports pattern for Clean Architecture
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class ProductRepositoryAdapter implements ProductRepositoryPort {
    
    private final ProductJpaRepository jpaRepository;
    private final EntityMapper entityMapper;
    
    @Override
    public Product save(Product product) {
        log.debug("Saving product: {}", product.getId());
        ProductEntity entity = entityMapper.toEntity(product);
        ProductEntity saved = jpaRepository.save(entity);
        return entityMapper.toDomain(saved);
    }
    
    @Override
    public Optional<Product> findById(UUID id) {
        log.debug("Finding product by ID: {}", id);
        return jpaRepository.findById(id)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public Optional<Product> findByIdAndBusinessId(UUID id, UUID businessId) {
        log.debug("Finding product by ID: {} and business: {}", id, businessId);
        return jpaRepository.findByIdAndBusinessId(id, businessId)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public Page<Product> findByBusinessId(UUID businessId, Pageable pageable) {
        log.debug("Finding products by business: {} with pagination", businessId);
        Page<ProductEntity> entities = jpaRepository.findByBusinessId(businessId, pageable);
        return entities.map(entityMapper::toDomain);
    }
    
    @Override
    public List<Product> findByCategoryId(UUID categoryId, UUID businessId) {
        log.debug("Finding products by category: {} and business: {}", categoryId, businessId);
        return jpaRepository.findByCategoryIdAndBusinessId(categoryId, businessId)
            .stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public Optional<Product> findBySkuAndBusinessId(String sku, UUID businessId) {
        log.debug("Finding product by SKU: {} and business: {}", sku, businessId);
        return jpaRepository.findBySkuAndBusinessId(sku, businessId)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public boolean existsBySkuAndBusinessId(String sku, UUID businessId) {
        log.debug("Checking if product exists by SKU: {} and business: {}", sku, businessId);
        return jpaRepository.existsBySkuAndBusinessId(sku, businessId);
    }
    
    @Override
    public long countActiveByBusinessId(UUID businessId) {
        log.debug("Counting active products for business: {}", businessId);
        return jpaRepository.countActiveByBusinessId(businessId);
    }
    
    @Override
    public long countByTypeAndBusinessId(Product.ProductType type, UUID businessId) {
        log.debug("Counting products by type: {} for business: {}", type, businessId);
        ProductEntity.ProductTypeEnum jpaType = ProductEntity.ProductTypeEnum.valueOf(type.name());
        return jpaRepository.countByTypeAndBusinessId(jpaType, businessId);
    }
    
    @Override
    public List<Product> findLowStockProducts(UUID businessId) {
        log.debug("Finding low stock products for business: {}", businessId);
        return jpaRepository.findLowStockProducts(businessId)
            .stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public Page<Product> searchByName(String query, UUID businessId, Pageable pageable) {
        log.debug("Searching products by name: '{}' for business: {}", query, businessId);
        Page<ProductEntity> entities = jpaRepository.searchByName(query, businessId, pageable);
        return entities.map(entityMapper::toDomain);
    }
    
    @Override
    public Page<Product> advancedSearch(
            UUID businessId,
            String query,
            String type,
            UUID categoryId,
            List<UUID> categoryIds,
            Boolean isActive,
            java.math.BigDecimal minPrice,
            java.math.BigDecimal maxPrice,
            Boolean lowStockOnly,
            Boolean inStockOnly,
            Boolean outOfStockOnly,
            String brand,
            String supplier,
            Pageable pageable) {
        log.debug("Advanced search for business: {} with filters", businessId);
        
        Specification<ProductEntity> spec = ProductSpecification.buildSearchSpec(
            businessId, query, type, categoryId, categoryIds,
            isActive, minPrice, maxPrice, lowStockOnly, inStockOnly, outOfStockOnly,
            brand, supplier, null
        );
        
        Page<ProductEntity> entities = jpaRepository.findAll(spec, pageable);
        return entities.map(entityMapper::toDomain);
    }
    
    @Override
    public Optional<Product> findByBarcodeAndBusinessId(String barcode, UUID businessId) {
        log.debug("Finding product by barcode: {} for business: {}", barcode, businessId);
        return jpaRepository.findByBarcodeAndBusinessId(barcode, businessId)
            .map(entityMapper::toDomain);
    }
    
    @Override
    public Page<Product> findByPriceRange(
            java.math.BigDecimal minPrice,
            java.math.BigDecimal maxPrice,
            UUID businessId,
            Pageable pageable) {
        log.debug("Finding products in price range: {} - {} for business: {}", 
                minPrice, maxPrice, businessId);
        
        Specification<ProductEntity> spec = ProductSpecification.byBusinessId(businessId)
            .and(ProductSpecification.inPriceRange(minPrice, maxPrice))
            .and(ProductSpecification.isActive());
        
        Page<ProductEntity> entities = jpaRepository.findAll(spec, pageable);
        return entities.map(entityMapper::toDomain);
    }
    
    @Override
    public List<Product> findOutOfStockProducts(UUID businessId) {
        log.debug("Finding out of stock products for business: {}", businessId);
        
        Specification<ProductEntity> spec = ProductSpecification.byBusinessId(businessId)
            .and(ProductSpecification.isOutOfStock())
            .and(ProductSpecification.isActive());
        
        List<ProductEntity> entities = jpaRepository.findAll(spec);
        return entities.stream()
            .map(entityMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public void delete(Product product) {
        log.debug("Deleting product: {}", product.getId());
        ProductEntity entity = entityMapper.toEntity(product);
        jpaRepository.delete(entity);
    }
    
    @Override
    public Page<Product> findAll(Pageable pageable) {
        log.debug("Finding ALL products across all businesses (superadmin)");
        Page<ProductEntity> entities = jpaRepository.findAll(pageable);
        return entities.map(entityMapper::toDomain);
    }
    
    @Override
    public long countByType(Product.ProductType type) {
        log.debug("Counting all products by type: {} across all businesses (superadmin)", type);
        ProductEntity.ProductTypeEnum jpaType = ProductEntity.ProductTypeEnum.valueOf(type.name());
        return jpaRepository.countByType(jpaType);
    }
    
    @Override
    public long countActive() {
        log.debug("Counting all active products across all businesses (superadmin)");
        return jpaRepository.countByIsActive(true);
    }
}


