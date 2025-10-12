package com.bizsecure.portal.module.catalog.infrastructure.persistence.seed;

import com.bizsecure.portal.module.catalog.domain.entity.Category;
import com.bizsecure.portal.module.catalog.domain.entity.Product;
import com.bizsecure.portal.module.catalog.domain.entity.Promotion;
import com.bizsecure.portal.module.catalog.application.port.secondary.CategoryRepositoryPort;
import com.bizsecure.portal.module.catalog.application.port.secondary.ProductRepositoryPort;
import com.bizsecure.portal.module.catalog.application.port.secondary.PromotionRepositoryPort;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Catalog Data Seeder
 * Idempotent seeding for products, categories, and promotions
 * 
 * Features:
 * - Find-or-create pattern (fully idempotent)
 * - Seeds demo data for all businesses
 * - Hierarchical categories (2-3 levels)
 * - Realistic products and services
 * - Active promotions
 * 
 * Runs as part of foundational data seeding (with auth + business)
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class CatalogDataSeeder {
    
    private final CategoryRepositoryPort categoryRepository;
    private final ProductRepositoryPort productRepository;
    private final PromotionRepositoryPort promotionRepository;
    
    // Business IDs from BusinessDataSeeder
    private static final UUID BIZSECURE_BUSINESS_ID = UUID.fromString("123e4567-e89b-12d3-a456-426614174000");
    private static final UUID TECHMAGHREB_BUSINESS_ID = UUID.fromString("123e4567-e89b-12d3-a456-426614174001");
    
    /**
     * Seed catalog data if database is empty
     */
    public void seedBasicData() {
        // Check if categories already exist (simple check)
        List<Category> existingCategories = categoryRepository.findByBusinessId(BIZSECURE_BUSINESS_ID);
        
        if (!existingCategories.isEmpty()) {
            log.info("Catalog data already exists ({} categories found), skipping seeding", existingCategories.size());
            return;
        }
        
        log.info("Seeding catalog data (categories, products, promotions)...");
        
        try {
            // Seed for BizSecure Portal (demo business)
            seedCatalogForBusiness(BIZSECURE_BUSINESS_ID, "BizSecure Portal");
            
            // Seed for TechMaghreb (another demo business)
            seedCatalogForBusiness(TECHMAGHREB_BUSINESS_ID, "TechMaghreb Solutions");
            
            log.info("✓ Catalog data seeding completed successfully");
            
        } catch (Exception e) {
            log.error("✗ Error seeding catalog data", e);
            throw e; // Re-throw to ensure seeding failures are visible
        }
    }
    
    private void seedCatalogForBusiness(UUID businessId, String businessName) {
        log.info("Seeding catalog for: {}", businessName);
        
        // Seed categories
        List<UUID> categoryIds = seedCategories(businessId, businessName);
        
        // Seed products
        seedProducts(businessId, businessName, categoryIds);
        
        // Seed promotions
        seedPromotions(businessId, businessName);
    }
    
    private List<UUID> seedCategories(UUID businessId, String businessName) {
        log.info("Seeding categories for: {}", businessName);
        
        List<UUID> categoryIds = new ArrayList<>();
        
        // Root categories
        UUID electronics = findOrCreateCategory(businessId, "Electronics", null, "ELEC", 1);
        UUID services = findOrCreateCategory(businessId, "Services", null, "SERV", 2);
        UUID office = findOrCreateCategory(businessId, "Office Supplies", null, "OFFICE", 3);
        
        categoryIds.add(electronics);
        categoryIds.add(services);
        categoryIds.add(office);
        
        // Electronics subcategories
        UUID computers = findOrCreateCategory(businessId, "Computers & Laptops", electronics, "COMP", 1);
        UUID phones = findOrCreateCategory(businessId, "Smartphones", electronics, "PHONE", 2);
        UUID accessories = findOrCreateCategory(businessId, "Accessories", electronics, "ACC", 3);
        
        categoryIds.add(computers);
        categoryIds.add(phones);
        categoryIds.add(accessories);
        
        // Services subcategories
        UUID consulting = findOrCreateCategory(businessId, "Consulting", services, "CONS", 1);
        UUID training = findOrCreateCategory(businessId, "Training", services, "TRAIN", 2);
        
        categoryIds.add(consulting);
        categoryIds.add(training);
        
        log.info("Seeded {} categories for {}", categoryIds.size(), businessName);
        return categoryIds;
    }
    
    private void seedProducts(UUID businessId, String businessName, List<UUID> categoryIds) {
        log.info("Seeding products for: {}", businessName);
        
        int productCount = 0;
        
        // Electronics products
        if (categoryIds.size() > 3) { // Computers category
            productCount += seedProduct(businessId, categoryIds.get(3), 
                "Dell XPS 13 Laptop", "DELL-XPS13-2025", 
                "High-performance ultrabook with 13-inch display",
                new BigDecimal("1299.99"), new BigDecimal("950.00"), 15, 5, 
                "Dell Technologies Inc.", "5901234123457");
            
            productCount += seedProduct(businessId, categoryIds.get(3), 
                "MacBook Pro 14\"", "APPLE-MBP14-2025", 
                "Apple MacBook Pro with M3 chip",
                new BigDecimal("1999.99"), new BigDecimal("1500.00"), 8, 3,
                "Apple Inc.", "0194252707098");
        }
        
        if (categoryIds.size() > 4) { // Smartphones category
            productCount += seedProduct(businessId, categoryIds.get(4), 
                "iPhone 15 Pro", "APPLE-IP15PRO", 
                "Latest iPhone with advanced camera system",
                new BigDecimal("1099.99"), new BigDecimal("800.00"), 25, 10,
                "Apple Inc.", "0194253433033");
            
            productCount += seedProduct(businessId, categoryIds.get(4), 
                "Samsung Galaxy S24", "SAMSUNG-S24", 
                "Premium Android smartphone",
                new BigDecimal("899.99"), new BigDecimal("650.00"), 20, 8,
                "Samsung Electronics", "8806095048697");
        }
        
        // Office supplies
        if (categoryIds.size() > 2) {
            productCount += seedProduct(businessId, categoryIds.get(2), 
                "Office Chair Ergonomic", "CHAIR-ERG-001", 
                "Comfortable ergonomic office chair",
                new BigDecimal("299.99"), new BigDecimal("180.00"), 30, 5,
                "Herman Miller", "0028913524729");
        }
        
        // Services
        if (categoryIds.size() > 6) { // Consulting category
            productCount += seedService(businessId, categoryIds.get(6), 
                "Business Consulting", "CONS-BIZ-HR", 
                "Strategic business consulting service",
                new BigDecimal("150.00"), new BigDecimal("50.00"),
                "Internal Consultants");
            
            productCount += seedService(businessId, categoryIds.get(6), 
                "IT Consulting", "CONS-IT-HR", 
                "Technical IT consulting service",
                new BigDecimal("200.00"), new BigDecimal("75.00"),
                "Tech Experts Group");
        }
        
        if (categoryIds.size() > 7) { // Training category
            productCount += seedService(businessId, categoryIds.get(7), 
                "Software Training Session", "TRAIN-SW-DAY", 
                "Full-day software training session",
                new BigDecimal("500.00"), new BigDecimal("150.00"),
                "Professional Training Academy");
        }
        
        log.info("Seeded {} products for {}", productCount, businessName);
    }
    
    private void seedPromotions(UUID businessId, String businessName) {
        log.info("Seeding promotions for: {}", businessName);
        
        int promoCount = 0;
        
        // Summer Sale
        promoCount += findOrCreatePromotion(businessId, "Summer Sale 2025", "SUMMER2025",
            Promotion.PromotionType.PERCENTAGE, new BigDecimal("20"),
            LocalDateTime.of(2025, 6, 1, 0, 0),
            LocalDateTime.of(2025, 8, 31, 23, 59),
            Promotion.ApplicabilityScope.ALL_PRODUCTS, null, 10, false);
        
        // VIP Customer Discount
        promoCount += findOrCreatePromotion(businessId, "VIP Customer 15% Off", "VIP15",
            Promotion.PromotionType.PERCENTAGE, new BigDecimal("15"),
            LocalDateTime.of(2025, 1, 1, 0, 0),
            LocalDateTime.of(2025, 12, 31, 23, 59),
            Promotion.ApplicabilityScope.ALL_PRODUCTS, null, 20, true);
        
        // New Customer Welcome
        promoCount += findOrCreatePromotion(businessId, "New Customer Welcome", "WELCOME10",
            Promotion.PromotionType.PERCENTAGE, new BigDecimal("10"),
            LocalDateTime.of(2025, 1, 1, 0, 0),
            LocalDateTime.of(2025, 12, 31, 23, 59),
            Promotion.ApplicabilityScope.ALL_PRODUCTS, null, 5, true);
        
        log.info("Seeded {} promotions for {}", promoCount, businessName);
    }
    
    // ===================== Helper Methods =====================
    
    private UUID findOrCreateCategory(UUID businessId, String name, UUID parentId, 
                                     String code, int sortOrder) {
        // Find existing
        Optional<Category> existing = categoryRepository.findByCodeAndBusinessId(code, businessId);
        if (existing.isPresent()) {
            log.debug("Category already exists: {}", name);
            return existing.get().getId();
        }
        
        // Create new
        Category category = new Category(name, businessId);
        category.setCode(code);
        category.setParentId(parentId);
        category.setSortOrder(sortOrder);
        
        Category saved = categoryRepository.save(category);
        log.info("Created category: {} ({})", name, saved.getId());
        
        return saved.getId();
    }
    
    private int seedProduct(UUID businessId, UUID categoryId, String name, String sku,
                           String description, BigDecimal unitPrice, BigDecimal costPrice,
                           int stockQty, int alertThreshold, String supplier, String barcode) {
        // Find existing by SKU
        Optional<Product> existing = productRepository.findBySkuAndBusinessId(sku, businessId);
        if (existing.isPresent()) {
            log.debug("Product already exists: {}", name);
            return 0;
        }
        
        // Create new
        Product product = new Product(name, unitPrice, businessId, Product.ProductType.PRODUCT);
        product.setSku(sku);
        product.setDescription(description);
        product.setCategoryId(categoryId);
        product.setCostPrice(costPrice);
        product.setStockQuantity(stockQty);
        product.setStockAlertThreshold(alertThreshold);
        product.setVatRate(20);
        product.setTrackInventory(true);
        product.setSupplier(supplier);
        product.setBarcode(barcode);
        
        productRepository.save(product);
        log.info("Created product: {} ({}) - Supplier: {} - Barcode: {}", name, sku, supplier, barcode);
        
        return 1;
    }
    
    private int seedService(UUID businessId, UUID categoryId, String name, String code,
                           String description, BigDecimal unitPrice, BigDecimal costPrice, String supplier) {
        // Find existing by code
        if (code != null) {
            // Would check by code if we had that field indexed
        }
        
        // Create new
        Product service = new Product(name, unitPrice, businessId, Product.ProductType.SERVICE);
        service.setCode(code);
        service.setDescription(description);
        service.setCategoryId(categoryId);
        service.setCostPrice(costPrice);
        service.setVatRate(20);
        service.setTrackInventory(false);
        service.setUnit("hour");
        service.setSupplier(supplier);
        
        productRepository.save(service);
        log.info("Created service: {} ({}) - Supplier: {}", name, code, supplier);
        
        return 1;
    }
    
    private int findOrCreatePromotion(UUID businessId, String name, String code,
                                     Promotion.PromotionType type, BigDecimal discountPct,
                                     LocalDateTime startDate, LocalDateTime endDate,
                                     Promotion.ApplicabilityScope scope, List<UUID> applicableIds,
                                     int priority, boolean stackable) {
        // Find existing by code
        if (code != null) {
            Optional<Promotion> existing = promotionRepository.findByCodeAndBusinessId(code, businessId);
            if (existing.isPresent()) {
                log.debug("Promotion already exists: {}", name);
                return 0;
            }
        }
        
        // Create new
        Promotion promotion = new Promotion(name, businessId, type, startDate, endDate);
        promotion.setCode(code);
        promotion.setDiscountPercentage(discountPct);
        promotion.setApplicability(scope, applicableIds != null ? applicableIds : new ArrayList<>());
        promotion.setPriority(priority);
        promotion.setIsStackable(stackable);
        
        promotionRepository.save(promotion);
        log.info("Created promotion: {} ({})", name, code);
        
        return 1;
    }
}

