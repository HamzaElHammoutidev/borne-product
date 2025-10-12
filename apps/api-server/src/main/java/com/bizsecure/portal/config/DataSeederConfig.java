package com.bizsecure.portal.config;

import com.bizsecure.portal.module.auth.infrastructure.persistence.seed.UserDataSeeder;
import com.bizsecure.portal.module.business.infrastructure.persistence.seed.BusinessDataSeeder;
import com.bizsecure.portal.module.catalog.infrastructure.persistence.seed.CatalogDataSeeder;
import com.bizsecure.portal.module.client.infrastructure.persistence.seed.ClientDataSeeder;
import com.bizsecure.portal.module.inventory.infrastructure.persistence.seed.InventoryDataSeeder;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.seed.BizSecurePortalInvoiceSeeder;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;

/**
 * Data seeding configuration for development and testing environments
 * 
 * AUTOMATIC SEEDING ON STARTUP (when profile=dev):
 * 
 * 1. FOUNDATIONAL DATA (seeded together, controlled by seeding.auth-business.enabled):
 *    ✅ Users (superadmin, admins, regular users)
 *    ✅ Businesses (15 Moroccan companies with full details)
 *    ✅ Catalog (categories, products, promotions for each business)
 *    ✅ Clients (demo clients, contacts, groups for each business)
 *    ✅ Numbering Sequences (invoice, quote, credit note for each business)
 * 
 * 2. TRANSACTIONAL DATA (optional, controlled by seeding.transactional.enabled):
 *    - Invoices
 *    - Quotes
 * 
 * Configuration (application-dev.yml):
 *   seeding.auth-business.enabled: true (default) - Seeds all foundational data
 *   seeding.transactional.enabled: false (default) - Skips transactional data
 * 
 * Environment Variable Override:
 *   SEED_AUTH_BUSINESS=true SEED_TRANSACTIONAL=false (foundational only)
 *   SEED_AUTH_BUSINESS=true SEED_TRANSACTIONAL=true (full demo data)
 *   SEED_AUTH_BUSINESS=false (no seeding)
 */
@Configuration
@Profile({"dev"}) // Only run in dev, not test (test has its own TestDataSetup)
public class DataSeederConfig {
    
    private static final Logger logger = LoggerFactory.getLogger(DataSeederConfig.class);
    
    @Value("${seeding.auth-business.enabled:true}")
    private boolean seedAuthBusiness;
    
    @Value("${seeding.transactional.enabled:false}")
    private boolean seedTransactional;
    
    @Autowired
    private UserDataSeeder userDataSeeder;
    
    @Autowired
    private BusinessDataSeeder businessDataSeeder;
    
    @Autowired
    private CatalogDataSeeder catalogDataSeeder;
    
    @Autowired(required = false)
    private ClientDataSeeder clientDataSeeder;
    
    @Autowired(required = false)
    private InventoryDataSeeder inventoryDataSeeder;
    
    @Autowired(required = false)
    private BizSecurePortalInvoiceSeeder bizSecurePortalInvoiceSeeder;
    
    @Bean
    @Order(1)
    public CommandLineRunner seedData() {
        return args -> {
            logger.info("========================================");
            logger.info("🌱 DATA SEEDING CONFIGURATION");
            logger.info("========================================");
            logger.info("  Foundational Data (Users + Businesses + Catalog): {}", seedAuthBusiness);
            logger.info("  Transactional Data (Clients + Invoices): {}", seedTransactional);
            logger.info("========================================");
            
            try {
                // Always seed auth and business data (unless explicitly disabled)
                if (seedAuthBusiness) {
                    logger.info("Seeding FOUNDATIONAL data (Auth, Business, Catalog, Clients)...");
                    
                    // Seed user data FIRST (businesses depend on users via owner_id FK)
                    userDataSeeder.seedBasicData();
                    logger.info("✓ Users seeded");
                    
                    // Seed business data AFTER users
                    businessDataSeeder.seedBasicData();
                    logger.info("✓ Businesses seeded");
                    
                    // Seed catalog data (categories & products) AFTER businesses
                    catalogDataSeeder.seedBasicData();
                    logger.info("✓ Catalog (categories & products) seeded");
                    
                    // Seed client data (clients, contacts, groups) AFTER businesses
                    if (clientDataSeeder != null) {
                        clientDataSeeder.seedBasicData();
                        logger.info("✓ Clients (contacts & groups) seeded");
                    }
                    
                    // Seed inventory data (warehouses, items, stock levels) AFTER businesses
                    if (inventoryDataSeeder != null) {
                        inventoryDataSeeder.seedBasicData();
                        logger.info("✓ Inventory (warehouses, items, stock) seeded");
                    }
                    
                    logger.info("✅ Foundational data seeding completed");
                } else {
                    logger.info("⏭️  Foundational data seeding DISABLED");
                }
                
                // Optionally seed transactional data (disabled by default)
                if (seedTransactional) {
                    logger.warn("⚠️  Seeding TRANSACTIONAL data (invoices, quotes, etc.)...");
                    
                    if (bizSecurePortalInvoiceSeeder != null) {
                        bizSecurePortalInvoiceSeeder.seedBasicData();
                        logger.info("✓ Invoices seeded");
                    }
                    
                    logger.info("✅ Transactional data seeding completed");
                } else {
                    logger.info("⏭️  Transactional data seeding DISABLED (invoices, quotes, etc. not seeded)");
                }
                
                logger.info("========================================");
                logger.info("✅ Data seeding process completed!");
                logger.info("========================================");
                
            } catch (Exception e) {
                logger.error("❌ Data seeding failed: {}", e.getMessage(), e);
                throw e; // Re-throw to prevent silent failures
            }
        };
    }
}

