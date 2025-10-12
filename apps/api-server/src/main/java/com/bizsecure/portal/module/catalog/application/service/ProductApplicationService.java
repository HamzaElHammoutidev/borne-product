package com.bizsecure.portal.module.catalog.application.service;

import com.bizsecure.portal.common.events.DomainEventPublisher;
import com.bizsecure.portal.common.error.ResourceNotFoundException;
import com.bizsecure.portal.common.error.DuplicateResourceException;
import com.bizsecure.portal.module.catalog.application.dto.*;
import com.bizsecure.portal.module.catalog.application.port.primary.ProductUseCase;
import com.bizsecure.portal.module.catalog.application.port.secondary.ProductRepositoryPort;
import com.bizsecure.portal.module.catalog.application.port.secondary.CategoryRepositoryPort;
import com.bizsecure.portal.module.catalog.domain.entity.Product;
import com.bizsecure.portal.module.catalog.domain.entity.Category;
import com.bizsecure.portal.module.catalog.domain.event.ProductCreatedEvent;
import com.bizsecure.portal.module.catalog.domain.event.ProductUpdatedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Product Application Service
 * Implements product use cases with enterprise patterns
 */
@Service
@Transactional
@RequiredArgsConstructor
@Slf4j
public class ProductApplicationService implements ProductUseCase {
    
    private final ProductRepositoryPort productRepository;
    private final CategoryRepositoryPort categoryRepository;
    private final ProductMapper productMapper;
    private final DomainEventPublisher eventPublisher;
    
    @Override
    public ProductResponse createProduct(CreateProductRequest request, UUID userId) {
        log.info("Creating product: {} for business: {}", request.getName(), request.getBusinessId());
        
        // Validate SKU uniqueness
        if (request.getSku() != null && !request.getSku().trim().isEmpty()) {
            if (productRepository.existsBySkuAndBusinessId(request.getSku(), request.getBusinessId())) {
                throw new DuplicateResourceException("Product", "SKU", request.getSku());
            }
        }
        
        // Validate category exists
        if (request.getCategoryId() != null) {
            categoryRepository.findByIdAndBusinessId(request.getCategoryId(), request.getBusinessId())
                .orElseThrow(() -> new ResourceNotFoundException("Category", request.getCategoryId().toString()));
        }
        
        // Create domain entity
        Product product = productMapper.toDomain(request);
        product.setCreatedBy(userId);
        product.setUpdatedBy(userId);
        
        // Save product
        Product savedProduct = productRepository.save(product);
        
        // Publish domain event
        ProductCreatedEvent event = new ProductCreatedEvent(
            savedProduct.getId(),
            savedProduct.getBusinessId(),
            savedProduct.getCategoryId(),
            savedProduct.getName(),
            savedProduct.getUnitPrice(),
            savedProduct.getType().name(),
            savedProduct.getSku(),
            userId
        );
        eventPublisher.publish(event);
        
        log.info("Product created successfully: {}", savedProduct.getId());
        return productMapper.toResponse(savedProduct);
    }
    
    @Override
    public ProductResponse updateProduct(UUID productId, UpdateProductRequest request, UUID userId) {
        log.info("Updating product: {}", productId);
        
        // Find existing product
        Product product = productRepository.findById(productId)
            .orElseThrow(() -> new ResourceNotFoundException("Product", productId.toString()));
        
        // Track changed fields for event
        Map<String, Object> changedFields = new HashMap<>();
        
        // Update product information
        if (request.getName() != null || request.getDescription() != null || 
            request.getUnitPrice() != null || request.getCostPrice() != null || 
            request.getVatRate() != null) {
            
            if (request.getName() != null) changedFields.put("name", request.getName());
            if (request.getUnitPrice() != null) changedFields.put("unitPrice", request.getUnitPrice());
            
            product.updateProductInfo(
                request.getName(),
                request.getDescription(),
                request.getUnitPrice(),
                request.getCostPrice(),
                request.getVatRate()
            );
        }
        
        // Update category
        if (request.getCategoryId() != null) {
            categoryRepository.findByIdAndBusinessId(request.getCategoryId(), product.getBusinessId())
                .orElseThrow(() -> new ResourceNotFoundException("Category", request.getCategoryId().toString()));
            product.assignToCategory(request.getCategoryId());
            changedFields.put("categoryId", request.getCategoryId());
        }
        
        // Update inventory
        if (request.getStockQuantity() != null || request.getStockAlertThreshold() != null || 
            request.getTrackInventory() != null) {
            product.updateInventory(
                request.getStockQuantity(),
                request.getStockAlertThreshold(),
                request.getTrackInventory()
            );
            if (request.getStockQuantity() != null) changedFields.put("stockQuantity", request.getStockQuantity());
        }
        
        // Update SKU
        if (request.getSku() != null && !request.getSku().equals(product.getSku())) {
            if (productRepository.existsBySkuAndBusinessId(request.getSku(), product.getBusinessId())) {
                throw new DuplicateResourceException("Product", "SKU", request.getSku());
            }
            product.setSku(request.getSku());
            changedFields.put("sku", request.getSku());
        }
        
        // Update other fields
        if (request.getCode() != null) product.setCode(request.getCode());
        if (request.getUnit() != null) product.setUnit(request.getUnit());
        if (request.getBarcode() != null) product.setBarcode(request.getBarcode());
        if (request.getBrand() != null) product.setBrand(request.getBrand());
        if (request.getIsActive() != null) {
            if (request.getIsActive()) {
                product.activate();
            } else {
                product.deactivate();
            }
            changedFields.put("isActive", request.getIsActive());
        }
        
        product.setUpdatedBy(userId);
        
        // Save updated product
        Product updatedProduct = productRepository.save(product);
        
        // Publish domain event
        if (!changedFields.isEmpty()) {
            ProductUpdatedEvent event = new ProductUpdatedEvent(
                productId,
                updatedProduct.getBusinessId(),
                changedFields,
                userId
            );
            eventPublisher.publish(event);
        }
        
        log.info("Product updated successfully: {}", productId);
        return productMapper.toResponse(updatedProduct);
    }
    
    @Override
    @Transactional(readOnly = true)
    public ProductResponse getProductById(UUID productId, UUID businessId) {
        log.debug("Fetching product: {} for business: {}", productId, businessId);
        
        Product product = productRepository.findByIdAndBusinessId(productId, businessId)
            .orElseThrow(() -> new ResourceNotFoundException("Product", productId.toString()));
        
        return productMapper.toResponse(product);
    }
    
    @Override
    @Transactional(readOnly = true)
    public Page<ProductResponse> listProductsByBusiness(UUID businessId, Pageable pageable) {
        log.debug("Listing products for business: {}", businessId);
        
        Page<Product> products = productRepository.findByBusinessId(businessId, pageable);
        return products.map(productMapper::toResponse);
    }
    
    @Override
    @Transactional(readOnly = true)
    public Page<ProductResponse> searchProducts(ProductSearchRequest request, Pageable pageable) {
        log.debug("Searching products with filters: {}", request);
        
        // If filtering by category name, look up category ID first
        UUID categoryIdToUse = request.getCategoryId();
        if (request.getCategory() != null && !request.getCategory().trim().isEmpty() && categoryIdToUse == null) {
            // Try to find category by name
            var categories = categoryRepository.findByBusinessId(request.getBusinessId());
            categoryIdToUse = categories.stream()
                .filter(cat -> cat.getName() != null && cat.getName().equalsIgnoreCase(request.getCategory()))
                .map(Category::getId)
                .findFirst()
                .orElse(null);
            
            log.debug("Category name '{}' resolved to ID: {}", request.getCategory(), categoryIdToUse);
        }
        
        // Use advanced search with all filters
        Page<Product> products = productRepository.advancedSearch(
            request.getBusinessId(),
            request.getQuery(),
            request.getType(),
            categoryIdToUse,
            request.getCategoryIds(),
            request.getIsActive(),
            request.getMinPrice(),
            request.getMaxPrice(),
            request.getLowStockOnly(),
            request.getInStockOnly(),
            request.getOutOfStockOnly(),
            request.getBrand(),
            request.getSupplier(),
            pageable
        );
        
        return products.map(productMapper::toResponse);
    }
    
    @Override
    public void deleteProduct(UUID productId, UUID businessId, UUID userId) {
        log.info("Deleting product: {}", productId);
        
        Product product = productRepository.findByIdAndBusinessId(productId, businessId)
            .orElseThrow(() -> new ResourceNotFoundException("Product", productId.toString()));
        
        product.deactivate();
        product.setUpdatedBy(userId);
        productRepository.save(product);
        
        log.info("Product soft-deleted successfully: {}", productId);
    }
    
    @Override
    public void activateProduct(UUID productId, UUID businessId) {
        Product product = productRepository.findByIdAndBusinessId(productId, businessId)
            .orElseThrow(() -> new ResourceNotFoundException("Product", productId.toString()));
        
        product.activate();
        productRepository.save(product);
    }
    
    @Override
    public void deactivateProduct(UUID productId, UUID businessId) {
        Product product = productRepository.findByIdAndBusinessId(productId, businessId)
            .orElseThrow(() -> new ResourceNotFoundException("Product", productId.toString()));
        
        product.deactivate();
        productRepository.save(product);
    }
    
    @Override
    public void adjustStock(UUID productId, Integer adjustment, String reason, UUID userId) {
        log.info("Adjusting stock for product: {} by: {}", productId, adjustment);
        
        Product product = productRepository.findById(productId)
            .orElseThrow(() -> new ResourceNotFoundException("Product", productId.toString()));
        
        product.adjustStock(adjustment, reason);
        product.setUpdatedBy(userId);
        productRepository.save(product);
        
        log.info("Stock adjusted successfully for product: {}", productId);
    }
    
    @Override
    @Transactional(readOnly = true)
    public ProductStatsResponse getProductStats(UUID businessId) {
        log.debug("Calculating product statistics for business: {}", businessId);
        
        long totalProducts = productRepository.countByTypeAndBusinessId(Product.ProductType.PRODUCT, businessId);
        long totalServices = productRepository.countByTypeAndBusinessId(Product.ProductType.SERVICE, businessId);
        long activeProducts = productRepository.countActiveByBusinessId(businessId);
        
        return ProductStatsResponse.builder()
            .totalProducts(totalProducts)
            .totalServices(totalServices)
            .activeProducts(activeProducts)
            .inactiveProducts(totalProducts + totalServices - activeProducts)
            .build();
    }
    
    @Override
    @Transactional(readOnly = true)
    public Page<ProductResponse> listAllProducts(Pageable pageable) {
        log.debug("Listing ALL products across all businesses (superadmin)");
        
        // Retrieve all products without business filter
        Page<Product> products = productRepository.findAll(pageable);
        return products.map(productMapper::toResponse);
    }
    
    @Override
    @Transactional(readOnly = true)
    public ProductStatsResponse getGlobalProductStats() {
        log.debug("Calculating global product statistics across all businesses (superadmin)");
        
        // Count all products and services across all businesses
        long totalProducts = productRepository.countByType(Product.ProductType.PRODUCT);
        long totalServices = productRepository.countByType(Product.ProductType.SERVICE);
        long activeProducts = productRepository.countActive();
        
        return ProductStatsResponse.builder()
            .totalProducts(totalProducts)
            .totalServices(totalServices)
            .activeProducts(activeProducts)
            .inactiveProducts(totalProducts + totalServices - activeProducts)
            .build();
    }
}

