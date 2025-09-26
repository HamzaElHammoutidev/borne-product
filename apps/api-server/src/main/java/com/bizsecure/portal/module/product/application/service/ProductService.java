package com.bizsecure.portal.module.product.application.service;

import com.bizsecure.portal.common.validation.ValidationService;
import com.bizsecure.portal.entity.Product;
import com.bizsecure.portal.entity.ProductType;
import com.bizsecure.portal.entity.StockMovement;
import com.bizsecure.portal.module.product.application.dto.*;
import com.bizsecure.portal.repository.ProductRepository;
import com.bizsecure.portal.repository.StockMovementRepository;
import com.bizsecure.portal.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Service for Product Management
 * Handles business logic for products and services
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class ProductService {

    private final ProductRepository productRepository;
    private final StockMovementRepository stockMovementRepository;
    private final ValidationService validationService;
    private final SecurityUtils securityUtils;

    /**
     * Create a new product
     */
    public ProductResponse createProduct(CreateProductRequest request) {
        log.info("Creating product: {}", request.getName());
        
        // Validate business rules
        validateProductCreation(request);
        
        // Get current business ID
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        
        // Check for duplicate product code
        if (request.getCode() != null && !request.getCode().trim().isEmpty()) {
            if (productRepository.existsByCodeAndBusinessIdAndIdNot(request.getCode(), businessId, null)) {
                throw new IllegalArgumentException("Product code already exists: " + request.getCode());
            }
        }
        
        // Create product entity
        Product product = new Product();
        product.setBusinessId(businessId);
        product.setName(request.getName());
        product.setCode(request.getCode());
        product.setType(request.getType());
        product.setDescription(request.getDescription());
        product.setUnitPrice(request.getUnitPrice());
        product.setVatRate(request.getVatRate());
        product.setCostPrice(request.getCostPrice());
        product.setUnit(request.getUnit());
        product.setStockQuantity(request.getStockQuantity());
        product.setStockAlertThreshold(request.getStockAlertThreshold());
        product.setCategoryId(request.getCategoryId());
        product.setIsActive(request.getIsActive());
        
        // Save product
        Product savedProduct = productRepository.save(product);
        log.info("Product created successfully with ID: {}", savedProduct.getId());
        
        return mapToResponse(savedProduct);
    }

    /**
     * Get product by ID
     */
    @Transactional(readOnly = true)
    public ProductResponse getProductById(UUID id) {
        log.info("Retrieving product with ID: {}", id);
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        Product product = productRepository.findByIdAndBusinessId(id, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + id));
        
        return mapToResponse(product);
    }

    /**
     * Update product
     */
    public ProductResponse updateProduct(UUID id, UpdateProductRequest request) {
        log.info("Updating product with ID: {}", id);
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        Product product = productRepository.findByIdAndBusinessId(id, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + id));
        
        // Validate business rules
        validateProductUpdate(product, request);
        
        // Check for duplicate product code
        if (request.getCode() != null && !request.getCode().trim().isEmpty()) {
            if (productRepository.existsByCodeAndBusinessIdAndIdNot(request.getCode(), businessId, id)) {
                throw new IllegalArgumentException("Product code already exists: " + request.getCode());
            }
        }
        
        // Update fields
        if (request.getName() != null) product.setName(request.getName());
        if (request.getCode() != null) product.setCode(request.getCode());
        if (request.getType() != null) product.setType(request.getType());
        if (request.getDescription() != null) product.setDescription(request.getDescription());
        if (request.getUnitPrice() != null) product.setUnitPrice(request.getUnitPrice());
        if (request.getVatRate() != null) product.setVatRate(request.getVatRate());
        if (request.getCostPrice() != null) product.setCostPrice(request.getCostPrice());
        if (request.getUnit() != null) product.setUnit(request.getUnit());
        if (request.getStockQuantity() != null) product.setStockQuantity(request.getStockQuantity());
        if (request.getStockAlertThreshold() != null) product.setStockAlertThreshold(request.getStockAlertThreshold());
        if (request.getCategoryId() != null) product.setCategoryId(request.getCategoryId());
        if (request.getIsActive() != null) product.setIsActive(request.getIsActive());
        
        Product updatedProduct = productRepository.save(product);
        log.info("Product updated successfully");
        
        return mapToResponse(updatedProduct);
    }

    /**
     * Delete product (soft delete)
     */
    public void deleteProduct(UUID id) {
        log.info("Deleting product with ID: {}", id);
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        Product product = productRepository.findByIdAndBusinessId(id, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + id));
        
        // Soft delete by setting isActive to false
        product.setIsActive(false);
        productRepository.save(product);
        
        log.info("Product deleted successfully");
    }

    /**
     * List products with pagination
     */
    @Transactional(readOnly = true)
    public ProductListResponse listProducts(Pageable pageable) {
        log.info("Listing products with pagination");
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        Page<Product> products = productRepository.findByBusinessId(businessId, pageable);
        
        List<ProductResponse> productResponses = products.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        
        return new ProductListResponse(
                productResponses,
                products.getTotalElements(),
                products.getTotalPages(),
                products.getNumber(),
                products.getSize()
        );
    }

    /**
     * Search products with filters
     */
    @Transactional(readOnly = true)
    public ProductListResponse searchProducts(ProductSearchRequest searchRequest) {
        log.info("Searching products with filters");
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        
        // Create pageable
        Pageable pageable = PageRequest.of(
                searchRequest.getPage(),
                searchRequest.getSize(),
                Sort.by(Sort.Direction.fromString(searchRequest.getSortDirection()), searchRequest.getSortBy())
        );
        
        Page<Product> products = productRepository.findByBusinessIdAndFilters(
                businessId,
                searchRequest.getSearchTerm(),
                searchRequest.getType(),
                searchRequest.getCategoryId(),
                searchRequest.getMinPrice(),
                searchRequest.getMaxPrice(),
                searchRequest.getIsActive(),
                searchRequest.getIsStockBelowThreshold(),
                pageable
        );
        
        List<ProductResponse> productResponses = products.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        
        return new ProductListResponse(
                productResponses,
                products.getTotalElements(),
                products.getTotalPages(),
                products.getNumber(),
                products.getSize()
        );
    }

    /**
     * Get products by type
     */
    @Transactional(readOnly = true)
    public ProductListResponse getProductsByType(ProductType type, Pageable pageable) {
        log.info("Getting products by type: {}", type);
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        Page<Product> products = productRepository.findByBusinessIdAndType(businessId, type, pageable);
        
        List<ProductResponse> productResponses = products.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        
        return new ProductListResponse(
                productResponses,
                products.getTotalElements(),
                products.getTotalPages(),
                products.getNumber(),
                products.getSize()
        );
    }

    /**
     * Get product statistics
     */
    @Transactional(readOnly = true)
    public ProductStatsResponse getProductStats() {
        log.info("Retrieving product statistics");
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        
        long totalProducts = productRepository.countByBusinessIdAndType(businessId, ProductType.PRODUCT);
        long totalServices = productRepository.countByBusinessIdAndType(businessId, ProductType.SERVICE);
        long totalActive = productRepository.countByBusinessIdAndIsActive(businessId, true);
        long lowStockCount = productRepository.countLowStockProducts(businessId);
        long outOfStockCount = productRepository.countOutOfStockProducts(businessId);
        
        BigDecimal totalInventoryValue = productRepository.calculateTotalInventoryValue(businessId);
        BigDecimal totalCostValue = productRepository.calculateTotalCostValue(businessId);
        
        return new ProductStatsResponse(
                totalProducts,
                totalServices,
                totalActive,
                lowStockCount,
                outOfStockCount,
                totalInventoryValue,
                totalCostValue,
                null // topSellingProducts - would need additional implementation
        );
    }

    /**
     * Adjust product stock
     */
    public ProductResponse adjustStock(UUID productId, StockAdjustmentRequest request) {
        log.info("Adjusting stock for product {}: {} {}", productId, request.getMovementType(), request.getQuantity());
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        Product product = productRepository.findByIdAndBusinessId(productId, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + productId));
        
        // Validate that this is a product (not a service)
        if (product.getType() == ProductType.SERVICE) {
            throw new IllegalArgumentException("Cannot adjust stock for services");
        }
        
        // Record previous quantity
        Integer previousQuantity = product.getStockQuantity();
        
        // Calculate new quantity based on movement type
        Integer newQuantity = calculateNewStockQuantity(previousQuantity, request.getMovementType(), request.getQuantity());
        
        // Update product stock
        product.setStockQuantity(newQuantity);
        Product updatedProduct = productRepository.save(product);
        
        // Record stock movement
        recordStockMovement(product, request, previousQuantity, newQuantity);
        
        log.info("Stock adjusted successfully. Previous: {}, New: {}", previousQuantity, newQuantity);
        
        return mapToResponse(updatedProduct);
    }

    /**
     * Get low stock products
     */
    @Transactional(readOnly = true)
    public ProductListResponse getLowStockProducts(Pageable pageable) {
        log.info("Retrieving low stock products");
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        Page<Product> products = productRepository.findLowStockProducts(businessId, pageable);
        
        List<ProductResponse> productResponses = products.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        
        return new ProductListResponse(
                productResponses,
                products.getTotalElements(),
                products.getTotalPages(),
                products.getNumber(),
                products.getSize()
        );
    }

    // Private helper methods

    private void validateProductCreation(CreateProductRequest request) {
        // Validate required fields
        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Product name is required");
        }
        if (request.getType() == null) {
            throw new IllegalArgumentException("Product type is required");
        }
        if (request.getUnitPrice() == null) {
            throw new IllegalArgumentException("Unit price is required");
        }
        
        // Additional business validations
        if (request.getType() == ProductType.SERVICE) {
            if (request.getStockQuantity() != null && request.getStockQuantity() > 0) {
                throw new IllegalArgumentException("Services cannot have stock quantity");
            }
            if (request.getStockAlertThreshold() != null && request.getStockAlertThreshold() > 0) {
                throw new IllegalArgumentException("Services cannot have stock alert threshold");
            }
        }
    }

    private void validateProductUpdate(Product existingProduct, UpdateProductRequest request) {
        // Additional business validations
        if (request.getType() == ProductType.SERVICE || existingProduct.getType() == ProductType.SERVICE) {
            if (request.getStockQuantity() != null && request.getStockQuantity() > 0) {
                throw new IllegalArgumentException("Services cannot have stock quantity");
            }
            if (request.getStockAlertThreshold() != null && request.getStockAlertThreshold() > 0) {
                throw new IllegalArgumentException("Services cannot have stock alert threshold");
            }
        }
    }

    private Integer calculateNewStockQuantity(Integer currentQuantity, StockMovement.MovementType movementType, BigDecimal quantity) {
        int quantityInt = quantity.intValue();
        
        switch (movementType) {
            case PURCHASE:
            case RETURN_CUSTOMER:
            case ADJUSTMENT_IN:
                return currentQuantity + quantityInt;
            case SALE:
            case RETURN_SUPPLIER:
            case ADJUSTMENT_OUT:
            case LOSS:
                return Math.max(0, currentQuantity - quantityInt);
            case ADJUSTMENT:
                return quantityInt; // Direct adjustment
            default:
                throw new IllegalArgumentException("Invalid movement type: " + movementType);
        }
    }

    private void recordStockMovement(Product product, StockAdjustmentRequest request, Integer previousQuantity, Integer newQuantity) {
        StockMovement movement = new StockMovement();
        movement.setBusinessId(product.getBusinessId());
        movement.setProductId(product.getId());
        movement.setMovementType(request.getMovementType());
        movement.setQuantity(request.getQuantity());
        movement.setPreviousQuantity(BigDecimal.valueOf(previousQuantity));
        movement.setNewQuantity(BigDecimal.valueOf(newQuantity));
        movement.setReference(request.getReference());
        movement.setNotes(request.getNotes());
        movement.setMovementDate(LocalDateTime.now());
        movement.setUserId(securityUtils.getCurrentUserId());
        
        stockMovementRepository.save(movement);
    }

    private ProductResponse mapToResponse(Product product) {
        return ProductResponse.builder()
                .id(product.getId())
                .name(product.getName())
                .code(product.getCode())
                .type(product.getType())
                .description(product.getDescription())
                .unitPrice(product.getUnitPrice())
                .vatRate(product.getVatRate())
                .costPrice(product.getCostPrice())
                .unit(product.getUnit())
                .stockQuantity(product.getStockQuantity())
                .stockAlertThreshold(product.getStockAlertThreshold())
                .isActive(product.getIsActive())
                .categoryId(product.getCategoryId())
                .businessId(product.getBusinessId())
                .createdAt(product.getCreatedAt())
                .updatedAt(product.getUpdatedAt())
                .profitMargin(product.calculateProfitMargin())
                .profitMarginPercentage(product.calculateProfitMarginPercentage())
                .build();
    }
}