package com.bizsecure.portal.module.product.application.service;

import com.bizsecure.portal.common.encryption.ProductDataEncryptionService;
import com.bizsecure.portal.common.validation.ValidationService;
import com.bizsecure.portal.entity.Product;
import com.bizsecure.portal.entity.ProductType;
import com.bizsecure.portal.module.product.application.dto.*;
import com.bizsecure.portal.repository.ProductRepository;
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
 * Includes encryption/decryption for sensitive product data
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class ProductService {

    private final ProductRepository productRepository;
    private final ValidationService validationService;
    private final SecurityUtils securityUtils;
    private final ProductDataEncryptionService encryptionService;

    /**
     * Create a new product
     * Decrypts incoming request and encrypts outgoing response
     */
    public ProductResponse createProduct(CreateProductRequest request) {
        log.info("Creating product with encrypted data");
        
        // Decrypt incoming request
        CreateProductRequest decryptedRequest = encryptionService.decryptCreateProductRequest(request);
        log.info("Creating product: {}", decryptedRequest.getName());
        
        // Validate business rules
        validateProductCreation(decryptedRequest);
        
        // Get current business ID
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        
        // Check for duplicate product code
        if (decryptedRequest.getCode() != null && !decryptedRequest.getCode().trim().isEmpty()) {
            if (productRepository.existsByCodeAndBusinessIdAndIdNot(decryptedRequest.getCode(), businessId, null)) {
                throw new IllegalArgumentException("Product code already exists: " + decryptedRequest.getCode());
            }
        }
        
        // Create product entity from decrypted data
        Product product = new Product();
        product.setBusinessId(businessId);
        product.setName(decryptedRequest.getName());
        product.setCode(decryptedRequest.getCode());
        product.setType(decryptedRequest.getType());
        product.setDescription(decryptedRequest.getDescription());
        product.setUnitPrice(decryptedRequest.getUnitPrice());
        product.setVatRate(decryptedRequest.getVatRate());
        product.setCostPrice(decryptedRequest.getCostPrice());
        product.setUnit(decryptedRequest.getUnit());
        product.setStockQuantity(decryptedRequest.getStockQuantity());
        product.setStockAlertThreshold(decryptedRequest.getStockAlertThreshold());
        product.setCategoryId(decryptedRequest.getCategoryId());
        product.setIsActive(decryptedRequest.getIsActive());
        
        // Save product
        Product savedProduct = productRepository.save(product);
        log.info("Product created successfully with ID: {}", savedProduct.getId());
        
        ProductResponse response = mapToResponse(savedProduct);
        
        // Encrypt response before returning
        return encryptionService.encryptProductResponse(response);
    }

    /**
     * Get product by ID
     * Encrypts response before returning
     */
    @Transactional(readOnly = true)
    public ProductResponse getProductById(UUID id) {
        log.info("Retrieving product with ID: {}", id);
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        Product product = productRepository.findByIdAndBusinessId(id, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + id));
        
        ProductResponse response = mapToResponse(product);
        
        // Encrypt response before returning
        return encryptionService.encryptProductResponse(response);
    }

    /**
     * Update product
     * Decrypts incoming request and encrypts outgoing response
     */
    public ProductResponse updateProduct(UUID id, UpdateProductRequest request) {
        log.info("Updating product with ID: {} with encrypted data", id);
        
        // Decrypt incoming request
        UpdateProductRequest decryptedRequest = encryptionService.decryptUpdateProductRequest(request);
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        Product product = productRepository.findByIdAndBusinessId(id, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + id));
        
        // Validate business rules
        validateProductUpdate(product, decryptedRequest);
        
        // Check for duplicate product code
        if (decryptedRequest.getCode() != null && !decryptedRequest.getCode().trim().isEmpty()) {
            if (productRepository.existsByCodeAndBusinessIdAndIdNot(decryptedRequest.getCode(), businessId, id)) {
                throw new IllegalArgumentException("Product code already exists: " + decryptedRequest.getCode());
            }
        }
        
        // Update fields from decrypted data
        if (decryptedRequest.getName() != null) product.setName(decryptedRequest.getName());
        if (decryptedRequest.getCode() != null) product.setCode(decryptedRequest.getCode());
        if (decryptedRequest.getType() != null) product.setType(decryptedRequest.getType());
        if (decryptedRequest.getDescription() != null) product.setDescription(decryptedRequest.getDescription());
        if (decryptedRequest.getUnitPrice() != null) product.setUnitPrice(decryptedRequest.getUnitPrice());
        if (decryptedRequest.getVatRate() != null) product.setVatRate(decryptedRequest.getVatRate());
        if (decryptedRequest.getCostPrice() != null) product.setCostPrice(decryptedRequest.getCostPrice());
        if (decryptedRequest.getUnit() != null) product.setUnit(decryptedRequest.getUnit());
        if (decryptedRequest.getStockQuantity() != null) product.setStockQuantity(decryptedRequest.getStockQuantity());
        if (decryptedRequest.getStockAlertThreshold() != null) product.setStockAlertThreshold(decryptedRequest.getStockAlertThreshold());
        if (decryptedRequest.getCategoryId() != null) product.setCategoryId(decryptedRequest.getCategoryId());
        if (decryptedRequest.getIsActive() != null) product.setIsActive(decryptedRequest.getIsActive());
        
        Product updatedProduct = productRepository.save(product);
        log.info("Product updated successfully");
        
        ProductResponse response = mapToResponse(updatedProduct);
        
        // Encrypt response before returning
        return encryptionService.encryptProductResponse(response);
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
     * Encrypts product responses before returning
     */
    @Transactional(readOnly = true)
    public ProductListResponse listProducts(Pageable pageable) {
        log.info("Listing products with pagination");
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        Page<Product> products = productRepository.findByBusinessId(businessId, pageable);
        
        List<ProductResponse> productResponses = products.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        
        // Encrypt all products before returning
        List<ProductResponse> encryptedProducts = encryptionService.encryptProductResponseList(productResponses);
        
        return new ProductListResponse(
                encryptedProducts,
                products.getTotalElements(),
                products.getTotalPages(),
                products.getNumber(),
                products.getSize()
        );
    }

    /**
     * Search products with filters
     * Encrypts product responses before returning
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
        
        // Encrypt all products before returning
        List<ProductResponse> encryptedProducts = encryptionService.encryptProductResponseList(productResponses);
        
        return new ProductListResponse(
                encryptedProducts,
                products.getTotalElements(),
                products.getTotalPages(),
                products.getNumber(),
                products.getSize()
        );
    }

    /**
     * Get products by type
     * Encrypts product responses before returning
     */
    @Transactional(readOnly = true)
    public ProductListResponse getProductsByType(ProductType type, Pageable pageable) {
        log.info("Getting products by type: {}", type);
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        Page<Product> products = productRepository.findByBusinessIdAndType(businessId, type, pageable);
        
        List<ProductResponse> productResponses = products.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        
        // Encrypt all products before returning
        List<ProductResponse> encryptedProducts = encryptionService.encryptProductResponseList(productResponses);
        
        return new ProductListResponse(
                encryptedProducts,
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
     * 
     * @deprecated Use the inventory module's StockMovementApplicationService.recordMovement() instead
     * This method no longer adjusts stock and only updates the product's stock quantity field.
     * For proper stock management with audit trails, use the inventory module.
     */
    @Deprecated
    public ProductResponse adjustStock(UUID productId, StockAdjustmentRequest request) {
        log.warn("adjustStock() is deprecated. Use inventory module's StockMovementApplicationService instead.");
        log.info("Updating product stock quantity for product {}", productId);
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        Product product = productRepository.findByIdAndBusinessId(productId, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + productId));
        
        // Validate that this is a product (not a service)
        if (product.getType() == ProductType.SERVICE) {
            throw new IllegalArgumentException("Cannot adjust stock for services");
        }
        
        // Note: This only updates the product record, not the inventory system
        // For proper stock management, use the inventory module
        Integer previousQuantity = product.getStockQuantity();
        Integer newQuantity = request.getQuantity().intValue();
        
        product.setStockQuantity(newQuantity);
        Product updatedProduct = productRepository.save(product);
        
        log.info("Product stock quantity updated. Previous: {}, New: {}", previousQuantity, newQuantity);
        log.warn("No stock movement was recorded. Use inventory module for proper stock management.");
        
        ProductResponse response = mapToResponse(updatedProduct);
        return encryptionService.encryptProductResponse(response);
    }

    /**
     * Get low stock products
     * Encrypts product responses before returning
     */
    @Transactional(readOnly = true)
    public ProductListResponse getLowStockProducts(Pageable pageable) {
        log.info("Retrieving low stock products");
        
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        Page<Product> products = productRepository.findLowStockProducts(businessId, pageable);
        
        List<ProductResponse> productResponses = products.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        
        // Encrypt all products before returning
        List<ProductResponse> encryptedProducts = encryptionService.encryptProductResponseList(productResponses);
        
        return new ProductListResponse(
                encryptedProducts,
                products.getTotalElements(),
                products.getTotalPages(),
                products.getNumber(),
                products.getSize()
        );
    }

    // Context-based methods (for SuperAdmin with enterprise context)

    /**
     * List products for a specific business
     * Used when SuperAdmin views products from a specific enterprise
     * Encrypts product responses before returning
     */
    @Transactional(readOnly = true)
    public ProductListResponse listProductsByBusiness(UUID businessId, Pageable pageable) {
        log.info("Listing products for business: {}", businessId);
        
        Page<Product> products = productRepository.findByBusinessId(businessId, pageable);
        
        List<ProductResponse> productResponses = products.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        
        // Encrypt all products before returning
        List<ProductResponse> encryptedProducts = encryptionService.encryptProductResponseList(productResponses);
        
        return new ProductListResponse(
                encryptedProducts,
                products.getTotalElements(),
                products.getTotalPages(),
                products.getNumber(),
                products.getSize()
        );
    }

    /**
     * Get product statistics for a specific business
     * Used when SuperAdmin views stats from a specific enterprise
     */
    @Transactional(readOnly = true)
    public ProductStatsResponse getProductStatsByBusiness(UUID businessId) {
        log.info("Retrieving product statistics for business: {}", businessId);
        
        long totalProducts = productRepository.countByBusinessIdAndType(businessId, ProductType.PRODUCT);
        long totalServices = productRepository.countByBusinessIdAndType(businessId, ProductType.SERVICE);
        long totalActive = productRepository.countByBusinessIdAndIsActive(businessId, true);
        long lowStockCount = productRepository.countLowStockProducts(businessId);
        long outOfStockCount = productRepository.countOutOfStockProducts(businessId);
        
        BigDecimal totalInventoryValue = productRepository.calculateTotalInventoryValue(businessId);
        BigDecimal totalCostValue = productRepository.calculateTotalCostValue(businessId);
        
        // Note: ProductStatsResponse contains only numeric data, no encryption needed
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
     * Get low stock products for a specific business
     * Used when SuperAdmin views low stock products from a specific enterprise
     * Encrypts product responses before returning
     */
    @Transactional(readOnly = true)
    public ProductListResponse getLowStockProductsByBusiness(UUID businessId, Pageable pageable) {
        log.info("Retrieving low stock products for business: {}", businessId);
        
        Page<Product> products = productRepository.findLowStockProducts(businessId, pageable);
        
        List<ProductResponse> productResponses = products.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        
        // Encrypt all products before returning
        List<ProductResponse> encryptedProducts = encryptionService.encryptProductResponseList(productResponses);
        
        return new ProductListResponse(
                encryptedProducts,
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