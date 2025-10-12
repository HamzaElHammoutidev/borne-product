package com.bizsecure.portal.module.business.infrastructure.persistence.seed;

// Imports commented out - this seeder is deprecated and disabled
// import com.bizsecure.portal.entity.BusinessSettings;
// import com.bizsecure.portal.entity.Business;
import com.bizsecure.portal.entity.ProductCategory;
import com.bizsecure.portal.entity.Product;
import com.bizsecure.portal.repository.BusinessSettingsRepository;
import com.bizsecure.portal.repository.BusinessRepository;
import com.bizsecure.portal.repository.ProductCategoryRepository;
import com.bizsecure.portal.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

/**
 * Enterprise data seeder for comprehensive business setup
 * Seeds business settings, product categories, and sample products
 * 
 * @deprecated This seeder uses legacy entities and is disabled.
 * Use the modular seeding approach in BusinessDataSeeder instead.
 */
@Deprecated
// @Component - Disabled to prevent conflicts with legacy entities
public class EnterpriseDataSeeder {
    
    private static final Logger logger = LoggerFactory.getLogger(EnterpriseDataSeeder.class);
    
    private final BusinessSettingsRepository businessSettingsRepository;
    private final BusinessRepository businessRepository;
    private final ProductCategoryRepository productCategoryRepository;
    private final ProductRepository productRepository;
    
    @Autowired
    public EnterpriseDataSeeder(
            BusinessSettingsRepository businessSettingsRepository,
            BusinessRepository businessRepository,
            ProductCategoryRepository productCategoryRepository,
            ProductRepository productRepository) {
        this.businessSettingsRepository = businessSettingsRepository;
        this.businessRepository = businessRepository;
        this.productCategoryRepository = productCategoryRepository;
        this.productRepository = productRepository;
    }
    
    public void seedBasicData() {
        if (businessSettingsRepository.count() == 0) {
            logger.info("Seeding enterprise data...");
            seedBusinessSettings();
            seedProductCategories();
            seedSampleProducts();
            logger.info("Enterprise data seeding completed");
        } else {
            logger.info("Enterprise data already exists, skipping seeding");
        }
    }
    
    private void seedBusinessSettings() {
        // Commented out - BusinessSettings entity deleted
        /* List<BusinessSettings> settings = Arrays.asList(
            createBusinessSettings(
                "123e4567-e89b-12d3-a456-426614174000", // BizSecure Portal
                "INV-",
                "QUO-",
                30,
                30,
                20.0,
                "USD",
                "Thank you for your business!"
            ),
            createBusinessSettings(
                "123e4567-e89b-12d3-a456-426614174001", // TechCorp Solutions
                "TC-INV-",
                "TC-QUO-",
                15,
                60,
                15.0,
                "USD",
                "Innovation delivered with excellence."
            ),
            createBusinessSettings(
                "123e4567-e89b-12d3-a456-426614174003", // Creative Design Studio
                "CDS-INV-",
                "CDS-QUO-",
                14,
                30,
                18.0,
                "USD",
                "Creative solutions for your business needs."
            ),
            createBusinessSettings(
                "123e4567-e89b-12d3-a456-426614174005", // Green Energy Co
                "GE-INV-",
                "GE-QUO-",
                21,
                45,
                12.0,
                "USD",
                "Powering a sustainable future together."
            ),
            createBusinessSettings(
                "123e4567-e89b-12d3-a456-426614174007", // Local Bakery
                "LB-INV-",
                "LB-QUO-",
                7,
                14,
                8.5,
                "USD",
                "Fresh baked goods made with love."
            ),
            createBusinessSettings(
                "123e4567-e89b-12d3-a456-426614174009", // Consulting Firm
                "SCF-INV-",
                "SCF-QUO-",
                30,
                90,
                25.0,
                "USD",
                "Strategic insights for business growth."
            )
        );
        
        businessSettingsRepository.saveAll(settings); */
        logger.info("BusinessSettings seeding disabled - use modular BusinessDataSeeder instead");
    }
    
    private void seedProductCategories() {
        List<ProductCategory> categories = Arrays.asList(
            createProductCategory("Software Development", "Custom software solutions and applications"),
            createProductCategory("Design Services", "Graphic design, web design, and branding"),
            createProductCategory("Consulting", "Business strategy and management consulting"),
            createProductCategory("Energy Solutions", "Renewable energy systems and consulting"),
            createProductCategory("Food & Beverage", "Fresh baked goods and catering services"),
            createProductCategory("Professional Services", "Legal, accounting, and advisory services")
        );
        
        productCategoryRepository.saveAll(categories);
        logger.info("Seeded {} product categories", categories.size());
    }
    
    private void seedSampleProducts() {
        List<Product> products = Arrays.asList(
            // TechCorp Solutions Products
            createProduct(
                "123e4567-e89b-12d3-a456-426614174001",
                "Web Application Development",
                "Custom web application development using modern technologies",
                150.00,
                "USD",
                "Software Development"
            ),
            createProduct(
                "123e4567-e89b-12d3-a456-426614174001",
                "Mobile App Development",
                "Native and cross-platform mobile application development",
                200.00,
                "USD",
                "Software Development"
            ),
            createProduct(
                "123e4567-e89b-12d3-a456-426614174001",
                "System Integration",
                "Integration of existing systems with new solutions",
                125.00,
                "USD",
                "Software Development"
            ),
            
            // Creative Design Studio Products
            createProduct(
                "123e4567-e89b-12d3-a456-426614174003",
                "Logo Design",
                "Professional logo design and branding package",
                500.00,
                "USD",
                "Design Services"
            ),
            createProduct(
                "123e4567-e89b-12d3-a456-426614174003",
                "Website Design",
                "Complete website design and user experience",
                2500.00,
                "USD",
                "Design Services"
            ),
            createProduct(
                "123e4567-e89b-12d3-a456-426614174003",
                "Brand Identity Package",
                "Complete brand identity including logo, colors, and guidelines",
                1200.00,
                "USD",
                "Design Services"
            ),
            
            // Green Energy Co Products
            createProduct(
                "123e4567-e89b-12d3-a456-426614174005",
                "Solar Panel Installation",
                "Complete solar panel system installation and setup",
                15000.00,
                "USD",
                "Energy Solutions"
            ),
            createProduct(
                "123e4567-e89b-12d3-a456-426614174005",
                "Energy Audit",
                "Comprehensive energy efficiency audit and recommendations",
                800.00,
                "USD",
                "Energy Solutions"
            ),
            createProduct(
                "123e4567-e89b-12d3-a456-426614174005",
                "Wind Turbine Installation",
                "Small-scale wind turbine installation for residential use",
                12000.00,
                "USD",
                "Energy Solutions"
            ),
            
            // Local Bakery Products
            createProduct(
                "123e4567-e89b-12d3-a456-426614174007",
                "Artisan Bread",
                "Fresh baked artisan bread made daily",
                8.50,
                "USD",
                "Food & Beverage"
            ),
            createProduct(
                "123e4567-e89b-12d3-a456-426614174007",
                "Custom Cakes",
                "Custom designed cakes for special occasions",
                45.00,
                "USD",
                "Food & Beverage"
            ),
            createProduct(
                "123e4567-e89b-12d3-a456-426614174007",
                "Catering Services",
                "Full catering services for events and meetings",
                25.00,
                "USD",
                "Food & Beverage"
            ),
            
            // Consulting Firm Products
            createProduct(
                "123e4567-e89b-12d3-a456-426614174009",
                "Strategic Planning Session",
                "Half-day strategic planning session with senior consultants",
                2000.00,
                "USD",
                "Consulting"
            ),
            createProduct(
                "123e4567-e89b-12d3-a456-426614174009",
                "Business Process Optimization",
                "Analysis and optimization of business processes",
                5000.00,
                "USD",
                "Consulting"
            ),
            createProduct(
                "123e4567-e89b-12d3-a456-426614174009",
                "Market Research Report",
                "Comprehensive market research and analysis report",
                3500.00,
                "USD",
                "Consulting"
            )
        );
        
        productRepository.saveAll(products);
        logger.info("Seeded {} sample products", products.size());
    }
    
    /* Commented out - BusinessSettings entity deleted
    private BusinessSettings createBusinessSettings(String businessId, String invoicePrefix, String quotePrefix,
                                                   Integer defaultPaymentTerms, Integer defaultQuoteValidity,
                                                   Double defaultTaxRate, String currency, String footerMessage) {
        BusinessSettings settings = new BusinessSettings();
        settings.setId(UUID.randomUUID());
        settings.setBusinessId(UUID.fromString(businessId));
        settings.setInvoicePrefix(invoicePrefix);
        settings.setQuotePrefix(quotePrefix);
        settings.setDefaultPaymentTerms(defaultPaymentTerms);
        settings.setDefaultQuoteValidity(defaultQuoteValidity);
        settings.setDefaultTaxRate(defaultTaxRate);
        settings.setCurrency(currency);
        settings.setFooterMessage(footerMessage);
        settings.setCreatedAt(LocalDateTime.now());
        settings.setUpdatedAt(LocalDateTime.now());
        return settings;
    } */
    
    private ProductCategory createProductCategory(String name, String description) {
        ProductCategory category = new ProductCategory();
        category.setId(UUID.randomUUID());
        category.setName(name);
        category.setDescription(description);
        category.setCreatedAt(LocalDateTime.now());
        category.setUpdatedAt(LocalDateTime.now());
        return category;
    }
    
    private Product createProduct(String businessId, String name, String description, 
                                 Double price, String currency, String categoryName) {
        Product product = new Product();
        product.setId(UUID.randomUUID());
        product.setBusinessId(UUID.fromString(businessId));
        product.setName(name);
        product.setDescription(description);
        product.setPrice(price);
        product.setCurrency(currency);
        product.setCategory(categoryName);
        product.setCreatedAt(LocalDateTime.now());
        product.setUpdatedAt(LocalDateTime.now());
        return product;
    }
}

