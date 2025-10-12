package com.bizsecure.portal.module.catalog.application.service;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.UUID;

/**
 * Catalog Metrics Service
 * Provides comprehensive metrics for catalog operations
 * Mirrors Business module metrics patterns
 * 
 * Metrics Categories:
 * - Product operations (create, update, delete)
 * - Category operations
 * - Search operations (latency, result counts)
 * - Pricing operations (resolution latency)
 * - Promotion operations (applied, usage)
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class CatalogMetricsService {
    
    private final MeterRegistry meterRegistry;
    
    // Product metrics
    private Counter productCreatedCounter;
    private Counter productUpdatedCounter;
    private Counter productDeletedCounter;
    private Timer productOperationTimer;
    
    // Category metrics
    private Counter categoryCreatedCounter;
    private Counter categoryUpdatedCounter;
    private Timer categoryOperationTimer;
    
    // Search metrics
    private Counter searchRequestCounter;
    private Timer searchLatencyTimer;
    private Counter searchResultsCounter;
    
    // Pricing metrics
    private Counter priceResolutionCounter;
    private Timer priceResolutionLatencyTimer;
    private Counter promotionAppliedCounter;
    
    // Stock metrics
    private Counter stockAdjustmentCounter;
    private Counter lowStockAlertCounter;
    
    /**
     * Initialize all metrics on startup
     */
    @PostConstruct
    public void initializeMetrics() {
        log.info("Initializing catalog metrics...");
        
        // ===================== Product Metrics =====================
        
        productCreatedCounter = Counter.builder("catalog.product.created")
            .description("Number of products created")
            .tag("module", "catalog")
            .register(meterRegistry);
        
        productUpdatedCounter = Counter.builder("catalog.product.updated")
            .description("Number of products updated")
            .tag("module", "catalog")
            .register(meterRegistry);
        
        productDeletedCounter = Counter.builder("catalog.product.deleted")
            .description("Number of products deleted")
            .tag("module", "catalog")
            .register(meterRegistry);
        
        productOperationTimer = Timer.builder("catalog.product.operation.duration")
            .description("Duration of product operations")
            .tag("module", "catalog")
            .register(meterRegistry);
        
        // ===================== Category Metrics =====================
        
        categoryCreatedCounter = Counter.builder("catalog.category.created")
            .description("Number of categories created")
            .tag("module", "catalog")
            .register(meterRegistry);
        
        categoryUpdatedCounter = Counter.builder("catalog.category.updated")
            .description("Number of categories updated")
            .tag("module", "catalog")
            .register(meterRegistry);
        
        categoryOperationTimer = Timer.builder("catalog.category.operation.duration")
            .description("Duration of category operations")
            .tag("module", "catalog")
            .register(meterRegistry);
        
        // ===================== Search Metrics =====================
        
        searchRequestCounter = Counter.builder("catalog.search.requests")
            .description("Number of search requests")
            .tag("module", "catalog")
            .register(meterRegistry);
        
        searchLatencyTimer = Timer.builder("catalog.search.latency")
            .description("Search operation latency")
            .tag("module", "catalog")
            .publishPercentileHistogram()
            .register(meterRegistry);
        
        searchResultsCounter = Counter.builder("catalog.search.results")
            .description("Total search results returned")
            .tag("module", "catalog")
            .register(meterRegistry);
        
        // ===================== Pricing Metrics =====================
        
        priceResolutionCounter = Counter.builder("catalog.price.resolution.count")
            .description("Number of price resolution requests")
            .tag("module", "catalog")
            .register(meterRegistry);
        
        priceResolutionLatencyTimer = Timer.builder("catalog.price.resolution.latency")
            .description("Price resolution latency")
            .tag("module", "catalog")
            .publishPercentileHistogram()
            .register(meterRegistry);
        
        promotionAppliedCounter = Counter.builder("catalog.promotion.applied")
            .description("Number of promotions applied")
            .tag("module", "catalog")
            .register(meterRegistry);
        
        // ===================== Stock Metrics =====================
        
        stockAdjustmentCounter = Counter.builder("catalog.stock.adjustment")
            .description("Number of stock adjustments")
            .tag("module", "catalog")
            .register(meterRegistry);
        
        lowStockAlertCounter = Counter.builder("catalog.stock.low_stock_alert")
            .description("Number of low stock alerts")
            .tag("module", "catalog")
            .register(meterRegistry);
        
        log.info("Catalog metrics initialized successfully");
    }
    
    // ===================== Product Metrics Methods =====================
    
    public void recordProductCreated(UUID businessId) {
        productCreatedCounter.increment();
        log.debug("Product created metric recorded for business: {}", businessId);
    }
    
    public void recordProductUpdated(UUID businessId, int fieldsChanged) {
        productUpdatedCounter.increment();
        log.debug("Product updated metric recorded: {} fields changed", fieldsChanged);
    }
    
    public void recordProductDeleted(UUID businessId) {
        productDeletedCounter.increment();
        log.debug("Product deleted metric recorded");
    }
    
    public void recordProductOperation(String operation, Duration duration) {
        productOperationTimer.record(duration);
        log.debug("Product operation '{}' took: {}ms", operation, duration.toMillis());
    }
    
    // ===================== Category Metrics Methods =====================
    
    public void recordCategoryCreated(UUID businessId) {
        categoryCreatedCounter.increment();
        log.debug("Category created metric recorded");
    }
    
    public void recordCategoryUpdated(UUID businessId) {
        categoryUpdatedCounter.increment();
        log.debug("Category updated metric recorded");
    }
    
    public void recordCategoryOperation(String operation, Duration duration) {
        categoryOperationTimer.record(duration);
        log.debug("Category operation '{}' took: {}ms", operation, duration.toMillis());
    }
    
    // ===================== Search Metrics Methods =====================
    
    public void recordSearchRequest(String searchType) {
        searchRequestCounter.increment();
        log.debug("Search request recorded: type={}", searchType);
    }
    
    public void recordSearchLatency(String searchType, Duration duration) {
        searchLatencyTimer.record(duration);
        log.debug("Search '{}' latency: {}ms", searchType, duration.toMillis());
    }
    
    public void recordSearchResults(int resultCount) {
        searchResultsCounter.increment(resultCount);
        log.debug("Search returned {} results", resultCount);
    }
    
    // ===================== Pricing Metrics Methods =====================
    
    public void recordPriceResolution(UUID productId, Duration duration) {
        priceResolutionCounter.increment();
        priceResolutionLatencyTimer.record(duration);
        log.debug("Price resolution for product {} took: {}ms", productId, duration.toMillis());
    }
    
    public void recordPromotionApplied(String promotionCode) {
        promotionAppliedCounter.increment();
        log.debug("Promotion applied: {}", promotionCode);
    }
    
    // ===================== Stock Metrics Methods =====================
    
    public void recordStockAdjustment(UUID productId, int adjustment) {
        stockAdjustmentCounter.increment();
        log.debug("Stock adjusted for product {}: {}", productId, adjustment);
    }
    
    public void recordLowStockAlert(UUID productId) {
        lowStockAlertCounter.increment();
        log.debug("Low stock alert for product: {}", productId);
    }
}

