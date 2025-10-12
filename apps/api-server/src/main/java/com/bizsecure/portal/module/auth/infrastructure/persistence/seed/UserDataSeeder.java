package com.bizsecure.portal.module.auth.infrastructure.persistence.seed;

import com.bizsecure.portal.module.auth.infrastructure.persistence.entity.UserEntity;
import com.bizsecure.portal.module.auth.infrastructure.persistence.repository.UserJpaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Component
public class UserDataSeeder {
    
    private static final Logger logger = LoggerFactory.getLogger(UserDataSeeder.class);
    
    private final UserJpaRepository userJpaRepository;
    private final PasswordEncoder passwordEncoder;
    
    @Autowired
    public UserDataSeeder(UserJpaRepository userJpaRepository, PasswordEncoder passwordEncoder) {
        this.userJpaRepository = userJpaRepository;
        this.passwordEncoder = passwordEncoder;
    }
    
    public void seedBasicData() {
        // Check if superadmin already exists
        boolean superadminExists = userJpaRepository.findByEmail("superadmin@bizsecure.com").isPresent();
        
        if (userJpaRepository.count() == 0 || !superadminExists) {
            logger.info("Seeding user data...");
            seedUserData();
            logger.info("User data seeding completed");
        } else {
            logger.info("User data already exists, skipping seeding");
        }
    }
    
    public void seedSuperAdmin() {
        boolean superadminExists = userJpaRepository.findByEmail("superadmin@bizsecure.com").isPresent();
        
        if (!superadminExists) {
            logger.info("Seeding superadmin user...");
            String hashedPassword = passwordEncoder.encode("Password123");
            
            UserEntity superadmin = createUser(
                "123e4567-e89b-12d3-a456-426614174000",
                "superadmin@bizsecure.com",
                hashedPassword,
                "Super Administrator",
                "superadmin",
                null
            );
            
            userJpaRepository.save(superadmin);
            logger.info("Superadmin user seeded successfully");
        } else {
            logger.info("Superadmin user already exists");
        }
    }
    
    private void seedUserData() {
        String hashedPassword = passwordEncoder.encode("Password123");
        
        List<UserEntity> users = Arrays.asList(
            // Super Admin - System Administrator
            createUser(
                "123e4567-e89b-12d3-a456-426614174000",
                "superadmin@bizsecure.com",
                hashedPassword,
                "Super Administrator",
                "superadmin",
                null // Superadmin is not tied to any business
            ),
            // Enterprise Admin - TechCorp Solutions
            createUser(
                "123e4567-e89b-12d3-a456-426614174001",
                "ceo@techcorp.com",
                hashedPassword,
                "John Smith",
                "ADMIN",
                "123e4567-e89b-12d3-a456-426614174001"
            ),
            // Regular User - TechCorp Solutions
            createUser(
                "123e4567-e89b-12d3-a456-426614174002",
                "user@techcorp.com",
                hashedPassword,
                "Sarah Johnson",
                "USER",
                "123e4567-e89b-12d3-a456-426614174001"
            ),
            // Enterprise Admin - Creative Design Studio
            createUser(
                "123e4567-e89b-12d3-a456-426614174003",
                "owner@creativestudio.com",
                hashedPassword,
                "Maria Garcia",
                "ADMIN",
                "123e4567-e89b-12d3-a456-426614174003"
            ),
            // Regular User - Creative Design Studio
            createUser(
                "123e4567-e89b-12d3-a456-426614174004",
                "designer@creativestudio.com",
                hashedPassword,
                "Alex Chen",
                "USER",
                "123e4567-e89b-12d3-a456-426614174003"
            ),
            // Enterprise Admin - Green Energy Co
            createUser(
                "123e4567-e89b-12d3-a456-426614174005",
                "founder@greenenergy.com",
                hashedPassword,
                "David Wilson",
                "ADMIN",
                "123e4567-e89b-12d3-a456-426614174005"
            ),
            // Enterprise Admin - Cabinet Conseil Maghreb (Professional Services)
            createUser(
                "123e4567-e89b-12d3-a456-426614174006",
                "cabinet@conseil-maghreb.ma",
                hashedPassword,
                "Mohammed Alaoui",
                "ADMIN",
                "123e4567-e89b-12d3-a456-426614174006"
            ),
            // Enterprise Admin - Pharma Santé Maroc (Healthcare)
            createUser(
                "123e4567-e89b-12d3-a456-426614174007",
                "contact@pharmasante.ma",
                hashedPassword,
                "Samira Bennani",
                "ADMIN",
                "123e4567-e89b-12d3-a456-426614174007"
            ),
            // Enterprise Admin - École Supérieure de Commerce (Education)
            createUser(
                "123e4567-e89b-12d3-a456-426614174008",
                "info@escmaroc.ma",
                hashedPassword,
                "Dr. Hassan Tazi",
                "ADMIN",
                "123e4567-e89b-12d3-a456-426614174008"
            ),
            // Enterprise Admin - Riad & Hôtels du Maroc (Tourism & Hospitality)
            createUser(
                "123e4567-e89b-12d3-a456-426614174009",
                "reservation@riadmaroc.ma",
                hashedPassword,
                "Leila Berrada",
                "ADMIN",
                "123e4567-e89b-12d3-a456-426614174009"
            ),
            // Enterprise Admin - Agri-Business Maghreb (Agriculture)
            createUser(
                "123e4567-e89b-12d3-a456-426614174010",
                "contact@agribusiness.ma",
                hashedPassword,
                "Khalid Mansouri",
                "ADMIN",
                "123e4567-e89b-12d3-a456-426614174010"
            ),
            // Enterprise Admin - Trans-Maroc Logistique (Transportation & Logistics)
            createUser(
                "123e4567-e89b-12d3-a456-426614174011",
                "dispatch@transmaroc.ma",
                hashedPassword,
                "Youssef Bennani",
                "ADMIN",
                "123e4567-e89b-12d3-a456-426614174011"
            ),
            // Enterprise Admin - Énergies Renouvelables Maroc (Energy)
            createUser(
                "123e4567-e89b-12d3-a456-426614174012",
                "info@energies-ma.com",
                hashedPassword,
                "Ahmed El Fassi",
                "ADMIN",
                "123e4567-e89b-12d3-a456-426614174012"
            ),
            // Enterprise Admin - Services Financiers Maghreb (Financial Services)
            createUser(
                "123e4567-e89b-12d3-a456-426614174013",
                "contact@sfmaghreb.ma",
                hashedPassword,
                "Rachid Benjelloun",
                "ADMIN",
                "123e4567-e89b-12d3-a456-426614174013"
            ),
            // Enterprise Admin - Média & Communication Maroc (Media)
            createUser(
                "123e4567-e89b-12d3-a456-426614174014",
                "redaction@mediamaroc.ma",
                hashedPassword,
                "Nadia Chaoui",
                "ADMIN",
                "123e4567-e89b-12d3-a456-426614174014"
            ),
            // Enterprise Admin - Textile & Mode Maroc
            createUser(
                "123e4567-e89b-12d3-a456-426614174015",
                "owner@textilemaroc.ma",
                hashedPassword,
                "Fatima Zahra Benani",
                "ADMIN",
                "123e4567-e89b-12d3-a456-426614174015"
            ),
            // Test Users for Special Scenarios
            createUser(
                "123e4567-e89b-12d3-a456-426614174020",
                "specialchars@bizsecure.com",
                hashedPassword,
                "José María O'Connor-Smith",
                "USER",
                "123e4567-e89b-12d3-a456-426614174000"
            ),
            createUser(
                "123e4567-e89b-12d3-a456-426614174021",
                "resetuser@bizsecure.com",
                hashedPassword,
                "Password Reset User",
                "USER",
                "123e4567-e89b-12d3-a456-426614174000"
            ),
            createUser(
                "123e4567-e89b-12d3-a456-426614174022",
                "verifyuser@bizsecure.com",
                hashedPassword,
                "Verification User",
                "USER",
                "123e4567-e89b-12d3-a456-426614174000"
            ),
            createUser(
                "123e4567-e89b-12d3-a456-426614174023",
                "sessionuser@bizsecure.com",
                hashedPassword,
                "Session Test User",
                "USER",
                "123e4567-e89b-12d3-a456-426614174000"
            )
        );
        
        userJpaRepository.saveAll(users);
        logger.info("Seeded {} user entities", users.size());
    }
    
    private UserEntity createUser(String id, String email, String password, String name, String role, String businessId) {
        UserEntity user = new UserEntity();
        user.setId(UUID.fromString(id));
        user.setEmail(email);
        user.setPassword(password);
        user.setName(name);
        user.setRole(role);
        if (businessId != null) {
            user.setBusinessId(UUID.fromString(businessId));
        }
        user.setCreatedAt(LocalDateTime.now());
        user.setUpdatedAt(LocalDateTime.now());
        user.setLastLogin(LocalDateTime.now());
        return user;
    }
}
