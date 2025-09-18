package com.bizsecure.portal.config;

import com.bizsecure.portal.module.auth.infrastructure.persistence.seed.UserDataSeeder;
import com.bizsecure.portal.module.business.infrastructure.persistence.seed.BusinessDataSeeder;
import com.bizsecure.portal.module.client.infrastructure.persistence.seed.ClientDataSeeder;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;

/**
 * Data seeding configuration for development and testing environments
 */
@Configuration
@Profile({"dev"}) // Only run in dev, not test (test has its own TestDataSetup)
public class DataSeederConfig {
    
    private static final Logger logger = LoggerFactory.getLogger(DataSeederConfig.class);
    
    @Autowired
    private UserDataSeeder userDataSeeder;
    
    @Autowired
    private BusinessDataSeeder businessDataSeeder;
    
    @Autowired
    private ClientDataSeeder clientDataSeeder;
    
    @Bean
    @Order(1)
    public CommandLineRunner seedData() {
        return args -> {
            logger.info("Starting data seeding for development environment...");
            
            try {
                // Seed business data first (users depend on businesses)
                businessDataSeeder.seedBasicData();
                
                // Seed user data after businesses
                userDataSeeder.seedBasicData();
                
                // Seed client data after users and businesses
                clientDataSeeder.seedBasicData();
                
                logger.info("Data seeding completed successfully!");
            } catch (Exception e) {
                logger.error("Data seeding failed: {}", e.getMessage(), e);
            }
        };
    }
}

