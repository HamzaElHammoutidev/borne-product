package com.bizsecure.portal.module.business.infrastructure.persistence.seed;

import com.bizsecure.portal.module.business.infrastructure.persistence.entity.BusinessEntity;
import com.bizsecure.portal.module.business.infrastructure.persistence.repository.BusinessJpaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Component
public class BusinessDataSeeder {
    
    private static final Logger logger = LoggerFactory.getLogger(BusinessDataSeeder.class);
    
    private final BusinessJpaRepository businessJpaRepository;
    
    @Autowired
    public BusinessDataSeeder(BusinessJpaRepository businessJpaRepository) {
        this.businessJpaRepository = businessJpaRepository;
    }
    
    public void seedBasicData() {
        if (businessJpaRepository.count() == 0) {
            logger.info("Seeding business data...");
            seedBusinessData();
            logger.info("Business data seeding completed");
        } else {
            logger.info("Business data already exists, skipping seeding");
        }
    }
    
    private void seedBusinessData() {
        List<BusinessEntity> businesses = Arrays.asList(
            // BizSecure Portal - System Business
            createBusiness(
                "123e4567-e89b-12d3-a456-426614174000", // Business ID
                "123e4567-e89b-12d3-a456-426614174000", // Owner ID (admin user)
                "BizSecure Portal",
                "1000 Enterprise Plaza, Business District, BD 00001",
                "BS000000001",
                "+1-555-0000",
                "admin@bizsecure.com",
                "https://bizsecure.com",
                "https://bizsecure.com/logo.png"
            ),
            // TechCorp Solutions - Technology Company
            createBusiness(
                "123e4567-e89b-12d3-a456-426614174001", // Business ID
                "123e4567-e89b-12d3-a456-426614174001", // Owner ID (CEO user)
                "TechCorp Solutions",
                "123 Innovation Drive, Tech City, TC 12345",
                "TC123456789",
                "+1-555-0123",
                "contact@techcorp.com",
                "https://techcorp.com",
                "https://techcorp.com/logo.png"
            ),
            // Creative Design Studio - Design Agency
            createBusiness(
                "123e4567-e89b-12d3-a456-426614174003", // Business ID
                "123e4567-e89b-12d3-a456-426614174003", // Owner ID (designer user)
                "Creative Design Studio",
                "456 Art Avenue, Creative District, CD 67890",
                "CD987654321",
                "+1-555-0456",
                "hello@creativestudio.com",
                "https://creativestudio.com",
                "https://creativestudio.com/logo.png"
            ),
            // Green Energy Co - Renewable Energy
            createBusiness(
                "123e4567-e89b-12d3-a456-426614174005", // Business ID
                "123e4567-e89b-12d3-a456-426614174005", // Owner ID (energy user)
                "Green Energy Co",
                "789 Eco Street, Green Valley, GV 11111",
                "GV555666777",
                "+1-555-0789",
                "info@greenenergy.com",
                "https://greenenergy.com",
                "https://greenenergy.com/logo.png"
            ),
            // Local Bakery - Food Service
            createBusiness(
                "123e4567-e89b-12d3-a456-426614174007", // Business ID
                "123e4567-e89b-12d3-a456-426614174007", // Owner ID (baker user)
                "Local Bakery",
                "321 Sweet Street, Downtown, DT 22222",
                "DT888999000",
                "+1-555-0321",
                "orders@localbakery.com",
                "https://localbakery.com",
                "https://localbakery.com/logo.png"
            ),
            // Consulting Firm - Professional Services
            createBusiness(
                "123e4567-e89b-12d3-a456-426614174009", // Business ID
                "123e4567-e89b-12d3-a456-426614174009", // Owner ID (consultant user)
                "Strategic Consulting Firm",
                "654 Business Plaza, Financial District, FD 33333",
                "FD111222333",
                "+1-555-0654",
                "consulting@firm.com",
                "https://consultingfirm.com",
                "https://consultingfirm.com/logo.png"
            )
        );
        
        businessJpaRepository.saveAll(businesses);
        logger.info("Seeded {} business entities", businesses.size());
    }
    
    private BusinessEntity createBusiness(String businessId, String ownerId, String businessName, String address, 
                                        String taxId, String phone, String email, String website, String logo) {
        BusinessEntity business = new BusinessEntity();
        business.setId(UUID.fromString(businessId));
        business.setBusinessName(businessName);
        business.setAddress(address);
        business.setTaxId(taxId);
        business.setPhone(phone);
        business.setEmail(email);
        business.setWebsite(website);
        business.setLogo(logo);
        business.setOwnerId(UUID.fromString(ownerId)); // Use user ID as owner
        business.setCreatedAt(LocalDateTime.now());
        business.setUpdatedAt(LocalDateTime.now());
        return business;
    }
}
