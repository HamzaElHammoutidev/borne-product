package com.bizsecure.portal;

import org.springframework.boot.test.context.TestComponent;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

import jakarta.annotation.PostConstruct;

@Component
@TestComponent
@Profile("test")
public class TestDataSetup {

    private final JdbcTemplate jdbcTemplate;
    private final BCryptPasswordEncoder passwordEncoder;

    public TestDataSetup(JdbcTemplate jdbcTemplate, BCryptPasswordEncoder passwordEncoder) {
        this.jdbcTemplate = jdbcTemplate;
        this.passwordEncoder = passwordEncoder;
    }

    @PostConstruct
    public void setupTestData() {
        // Insert test businesses first with owner_id
        jdbcTemplate.update("INSERT INTO businesses (id, business_name, address, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                "550e8400-e29b-41d4-a716-446655440010", "BizSecure Corp", "123 Business St", "550e8400-e29b-41d4-a716-446655440001");
        jdbcTemplate.update("INSERT INTO businesses (id, business_name, address, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                "550e8400-e29b-41d4-a716-446655440011", "User Business", "456 User Ave", "550e8400-e29b-41d4-a716-446655440002");
        jdbcTemplate.update("INSERT INTO businesses (id, business_name, address, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                "550e8400-e29b-41d4-a716-446655440012", "My Awesome Business LLC", "789 Awesome Blvd", "550e8400-e29b-41d4-a716-446655440003");
        jdbcTemplate.update("INSERT INTO businesses (id, business_name, address, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                "550e8400-e29b-41d4-a716-446655440013", "Special Characters & Co.", "321 Special St", "550e8400-e29b-41d4-a716-446655440004");
        jdbcTemplate.update("INSERT INTO businesses (id, business_name, address, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                "550e8400-e29b-41d4-a716-446655440014", "Reset Business", "654 Reset Rd", "550e8400-e29b-41d4-a716-446655440005");
        jdbcTemplate.update("INSERT INTO businesses (id, business_name, address, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                "550e8400-e29b-41d4-a716-446655440015", "Verify Business", "987 Verify Way", "550e8400-e29b-41d4-a716-446655440006");
        jdbcTemplate.update("INSERT INTO businesses (id, business_name, address, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                "550e8400-e29b-41d4-a716-446655440016", "Multi Business Corp", "147 Multi St", "550e8400-e29b-41d4-a716-446655440007");
        jdbcTemplate.update("INSERT INTO businesses (id, business_name, address, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                "550e8400-e29b-41d4-a716-446655440017", "Session Business", "258 Session Ave", "550e8400-e29b-41d4-a716-446655440008");
        jdbcTemplate.update("INSERT INTO businesses (id, business_name, address, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                "550e8400-e29b-41d4-a716-446655440018", "Concurrent Business", "369 Concurrent Blvd", "550e8400-e29b-41d4-a716-446655440009");
        jdbcTemplate.update("INSERT INTO businesses (id, business_name, address, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                "550e8400-e29b-41d4-a716-446655440019", "Rate Limit Business", "741 Rate Limit Rd", "550e8400-e29b-41d4-a716-446655440020");

        // Hash the password once
        String hashedPassword = passwordEncoder.encode("password");

        // Insert test users
        jdbcTemplate.update("INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                "550e8400-e29b-41d4-a716-446655440001", "admin@bizsecure.com", hashedPassword, "Admin User", "ADMIN", "550e8400-e29b-41d4-a716-446655440010");

        jdbcTemplate.update("INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                "550e8400-e29b-41d4-a716-446655440002", "user@bizsecure.com", hashedPassword, "Regular User", "USER", "550e8400-e29b-41d4-a716-446655440011");

        jdbcTemplate.update("INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                "550e8400-e29b-41d4-a716-446655440003", "businessowner@bizsecure.com", hashedPassword, "Business Owner", "ADMIN", "550e8400-e29b-41d4-a716-446655440012");

        jdbcTemplate.update("INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                "550e8400-e29b-41d4-a716-446655440004", "specialchars@bizsecure.com", hashedPassword, "José María O'Connor-Smith", "USER", "550e8400-e29b-41d4-a716-446655440013");

        jdbcTemplate.update("INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                "550e8400-e29b-41d4-a716-446655440005", "resetuser@bizsecure.com", hashedPassword, "Password Reset User", "USER", "550e8400-e29b-41d4-a716-446655440014");

        jdbcTemplate.update("INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, null)",
                "550e8400-e29b-41d4-a716-446655440006", "verifyuser@bizsecure.com", hashedPassword, "Verification User", "USER", "550e8400-e29b-41d4-a716-446655440015");

        jdbcTemplate.update("INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                "550e8400-e29b-41d4-a716-446655440007", "multibusiness@bizsecure.com", hashedPassword, "Multi Business User", "ADMIN", "550e8400-e29b-41d4-a716-446655440016");

        jdbcTemplate.update("INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                "550e8400-e29b-41d4-a716-446655440008", "sessionuser@bizsecure.com", hashedPassword, "Session Test User", "USER", "550e8400-e29b-41d4-a716-446655440017");

        jdbcTemplate.update("INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                "550e8400-e29b-41d4-a716-446655440009", "concurrentuser@bizsecure.com", hashedPassword, "Concurrent Login User", "USER", "550e8400-e29b-41d4-a716-446655440018");

        jdbcTemplate.update("INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                "550e8400-e29b-41d4-a716-446655440020", "ratelimituser@bizsecure.com", hashedPassword, "Rate Limit Test User", "USER", "550e8400-e29b-41d4-a716-446655440019");
    }
}




