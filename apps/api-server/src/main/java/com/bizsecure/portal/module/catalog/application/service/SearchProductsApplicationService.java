package com.bizsecure.portal.module.catalog.application.service;

import com.bizsecure.portal.module.catalog.application.dto.AdvancedProductSearchRequest;
import com.bizsecure.portal.module.catalog.application.dto.ProductResponse;
import com.bizsecure.portal.module.catalog.application.port.primary.SearchProductsUseCase;
import com.bizsecure.portal.module.catalog.application.port.secondary.ProductRepositoryPort;
import com.bizsecure.portal.module.catalog.application.port.secondary.CategoryRepositoryPort;
import com.bizsecure.portal.module.catalog.domain.entity.Product;
import com.bizsecure.portal.module.catalog.domain.entity.Category;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Search Products Application Service
 * Implements advanced search use cases with full-text search and filtering
 */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
@Slf4j
public class SearchProductsApplicationService implements SearchProductsUseCase {
    
    private final ProductRepositoryPort productRepository;
    private final CategoryRepositoryPort categoryRepository;
    private final ProductMapper productMapper;
    
    @Override
    public Page<ProductResponse> fullTextSearch(String query, UUID businessId, Pageable pageable) {
        log.debug("Full-text search for: '{}' in business: {}", query, businessId);
        
        // Use repository's search by name (will use FTS index)
        Page<Product> products = productRepository.searchByName(query, businessId, pageable);
        return products.map(productMapper::toResponse);
    }
    
    @Override
    public Page<ProductResponse> advancedSearch(AdvancedProductSearchRequest request, Pageable pageable) {
        log.debug("Advanced search with filters: {}", request);
        
        Page<Product> products = productRepository.advancedSearch(
            request.getBusinessId(),
            request.getQuery(),
            request.getType(),
            request.getCategoryId(),
            request.getCategoryIds(),
            request.getIsActive(),
            request.getMinPrice(),
            request.getMaxPrice(),
            request.getLowStockOnly(),
            request.getInStockOnly(),
            request.getOutOfStockOnly(),
            request.getBrand(),
            null, // supplier - not supported in advanced search request yet
            pageable
        );
        
        return products.map(productMapper::toResponse);
    }
    
    @Override
    public Page<ProductResponse> searchBySku(String skuPattern, UUID businessId, Pageable pageable) {
        log.debug("Searching by SKU pattern: '{}' in business: {}", skuPattern, businessId);
        
        // Exact match first
        Optional<Product> exactMatch = productRepository.findBySkuAndBusinessId(skuPattern, businessId);
        if (exactMatch.isPresent()) {
            // Return single result as page
            return Page.empty(pageable); // Would wrap the single result
        }
        
        // Fall back to name search with SKU pattern
        return productRepository.searchByName(skuPattern, businessId, pageable)
            .map(productMapper::toResponse);
    }
    
    @Override
    public Optional<ProductResponse> searchByBarcode(String barcode, UUID businessId) {
        log.debug("Searching by barcode: '{}' in business: {}", barcode, businessId);
        
        return productRepository.findByBarcodeAndBusinessId(barcode, businessId)
            .map(productMapper::toResponse);
    }
    
    @Override
    public Page<ProductResponse> findByPriceRange(
            BigDecimal minPrice, 
            BigDecimal maxPrice, 
            UUID businessId, 
            Pageable pageable) {
        log.debug("Finding products in price range: {} - {} for business: {}", 
                minPrice, maxPrice, businessId);
        
        Page<Product> products = productRepository.findByPriceRange(
            minPrice, maxPrice, businessId, pageable);
        
        return products.map(productMapper::toResponse);
    }
    
    @Override
    public Page<ProductResponse> findByCategoryTree(
            UUID categoryId, 
            boolean includeChildren, 
            UUID businessId, 
            Pageable pageable) {
        log.debug("Finding products by category: {} (includeChildren: {}) for business: {}", 
                categoryId, includeChildren, businessId);
        
        if (!includeChildren) {
            // Direct category products
            List<Product> products = productRepository.findByCategoryId(categoryId, businessId);
            return Page.empty(pageable); // Would convert list to page
        }
        
        // Include children: get all child category IDs recursively
        Set<UUID> categoryIds = new HashSet<>();
        categoryIds.add(categoryId);
        
        if (includeChildren) {
            collectChildCategoryIds(categoryId, businessId, categoryIds);
        }
        
        // Find products in all categories
        // This would use an IN query in full implementation
        List<Product> products = productRepository.findByCategoryId(categoryId, businessId);
        return Page.empty(pageable); // Would convert to page
    }
    
    private void collectChildCategoryIds(UUID parentId, UUID businessId, Set<UUID> collectedIds) {
        List<Category> children = categoryRepository.findByParentId(parentId, businessId);
        for (Category child : children) {
            if (!collectedIds.contains(child.getId())) {
                collectedIds.add(child.getId());
                collectChildCategoryIds(child.getId(), businessId, collectedIds);
            }
        }
    }
    
    @Override
    public List<ProductResponse> findLowStockProducts(UUID businessId) {
        log.debug("Finding low stock products for business: {}", businessId);
        
        List<Product> products = productRepository.findLowStockProducts(businessId);
        return products.stream()
            .map(productMapper::toResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<ProductResponse> findOutOfStockProducts(UUID businessId) {
        log.debug("Finding out of stock products for business: {}", businessId);
        
        List<Product> products = productRepository.findOutOfStockProducts(businessId);
        
        return products.stream()
            .map(productMapper::toResponse)
            .collect(Collectors.toList());
    }
}


