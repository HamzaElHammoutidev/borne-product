package com.bizsecure.portal.karate;

import org.springframework.stereotype.Component;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Utility class for generating test data for Karate tests
 * Provides consistent test data across different test scenarios
 */
@Component
public class TestDataUtility {
    
    private static final String TEST_EMAIL_DOMAIN = "@bizsecure-test.com";
    private static final String DEFAULT_PASSWORD = "TestPass123!";
    
    /**
     * Generate a unique test user for registration
     */
    public Map<String, Object> generateTestUser() {
        String timestamp = String.valueOf(System.currentTimeMillis());
        String email = "testuser" + timestamp + TEST_EMAIL_DOMAIN;
        
        Map<String, Object> user = new HashMap<>();
        user.put("email", email);
        user.put("password", DEFAULT_PASSWORD);
        user.put("name", "Test User " + timestamp);
        user.put("businessName", "Test Business " + timestamp);
        
        return user;
    }
    
    /**
     * Generate a test user with specific role
     */
    public Map<String, Object> generateTestUserWithRole(String role) {
        Map<String, Object> user = generateTestUser();
        user.put("role", role);
        return user;
    }
    
    /**
     * Generate a test user with custom email
     */
    public Map<String, Object> generateTestUserWithEmail(String email) {
        Map<String, Object> user = generateTestUser();
        user.put("email", email);
        return user;
    }
    
    /**
     * Generate a test user with custom password
     */
    public Map<String, Object> generateTestUserWithPassword(String password) {
        Map<String, Object> user = generateTestUser();
        user.put("password", password);
        return user;
    }
    
    /**
     * Generate a test user with special characters in name
     */
    public Map<String, Object> generateInternationalTestUser() {
        String timestamp = String.valueOf(System.currentTimeMillis());
        String email = "intluser" + timestamp + TEST_EMAIL_DOMAIN;
        
        Map<String, Object> user = new HashMap<>();
        user.put("email", email);
        user.put("password", DEFAULT_PASSWORD);
        user.put("name", "José María García-López " + timestamp);
        user.put("businessName", "Empresa Internacional S.A. " + timestamp);
        
        return user;
    }
    
    /**
     * Generate a test user for business registration scenarios
     */
    public Map<String, Object> generateBusinessTestUser() {
        String timestamp = String.valueOf(System.currentTimeMillis());
        String email = "business" + timestamp + TEST_EMAIL_DOMAIN;
        
        Map<String, Object> user = new HashMap<>();
        user.put("email", email);
        user.put("password", DEFAULT_PASSWORD);
        user.put("name", "Business Owner " + timestamp);
        user.put("businessName", "My Awesome Business LLC " + timestamp);
        
        return user;
    }
    
    /**
     * Generate a test user for concurrent testing
     */
    public Map<String, Object> generateConcurrentTestUser() {
        String timestamp = String.valueOf(System.currentTimeMillis());
        String email = "concurrent" + timestamp + TEST_EMAIL_DOMAIN;
        
        Map<String, Object> user = new HashMap<>();
        user.put("email", email);
        user.put("password", DEFAULT_PASSWORD);
        user.put("name", "Concurrent User " + timestamp);
        user.put("businessName", "Concurrent Business " + timestamp);
        
        return user;
    }
    
    /**
     * Generate a test user for rate limiting scenarios
     */
    public Map<String, Object> generateRateLimitTestUser() {
        String timestamp = String.valueOf(System.currentTimeMillis());
        String email = "ratelimit" + timestamp + TEST_EMAIL_DOMAIN;
        
        Map<String, Object> user = new HashMap<>();
        user.put("email", email);
        user.put("password", DEFAULT_PASSWORD);
        user.put("name", "Rate Limit User " + timestamp);
        user.put("businessName", "Rate Limit Business " + timestamp);
        
        return user;
    }
    
    /**
     * Generate invalid test data for negative testing
     */
    public Map<String, Object> generateInvalidTestUser() {
        Map<String, Object> user = new HashMap<>();
        user.put("email", "invalid-email-format");
        user.put("password", "123"); // Too short
        user.put("name", ""); // Empty name
        user.put("businessName", "Invalid Business");
        
        return user;
    }
    
    /**
     * Generate test data for edge cases
     */
    public Map<String, Object> generateEdgeCaseTestUser() {
        String timestamp = String.valueOf(System.currentTimeMillis());
        String email = "edgecase" + timestamp + TEST_EMAIL_DOMAIN;
        
        Map<String, Object> user = new HashMap<>();
        user.put("email", email);
        user.put("password", "EdgeCasePass123!");
        user.put("name", "This is a very long name that might exceed normal database limits and should be handled gracefully by the system " + timestamp);
        user.put("businessName", "Edge Case Business " + timestamp);
        
        return user;
    }
    
    /**
     * Generate login request data
     */
    public Map<String, Object> generateLoginRequest(String email, String password) {
        Map<String, Object> loginRequest = new HashMap<>();
        loginRequest.put("email", email);
        loginRequest.put("password", password);
        return loginRequest;
    }
    
    /**
     * Generate login request for seeded test users
     */
    public Map<String, Object> generateSeededUserLogin(String userType) {
        Map<String, Object> loginRequest = new HashMap<>();
        
        switch (userType.toLowerCase()) {
            case "admin":
                loginRequest.put("email", "admin@bizsecure.com");
                loginRequest.put("password", "AdminPass123!");
                break;
            case "user":
                loginRequest.put("email", "user@bizsecure.com");
                loginRequest.put("password", "UserPass123!");
                break;
            case "businessowner":
                loginRequest.put("email", "businessowner@bizsecure.com");
                loginRequest.put("password", "BusinessPass123!");
                break;
            case "specialchars":
                loginRequest.put("email", "specialchars@bizsecure.com");
                loginRequest.put("password", "SpecialCharsPass123!");
                break;
            case "concurrent":
                loginRequest.put("email", "concurrentuser@bizsecure.com");
                loginRequest.put("password", "ConcurrentPass123!");
                break;
            case "ratelimit":
                loginRequest.put("email", "ratelimituser@bizsecure.com");
                loginRequest.put("password", "RateLimitPass123!");
                break;
            case "session":
                loginRequest.put("email", "sessionuser@bizsecure.com");
                loginRequest.put("password", "SessionPass123!");
                break;
            default:
                throw new IllegalArgumentException("Unknown user type: " + userType);
        }
        
        return loginRequest;
    }
    
    /**
     * Generate multiple test users for batch testing
     */
    public Map<String, Object>[] generateMultipleTestUsers(int count) {
        @SuppressWarnings("unchecked")
        Map<String, Object>[] users = new Map[count];
        
        for (int i = 0; i < count; i++) {
            String timestamp = String.valueOf(System.currentTimeMillis() + i);
            String email = "batchuser" + i + "_" + timestamp + TEST_EMAIL_DOMAIN;
            
            Map<String, Object> user = new HashMap<>();
            user.put("email", email);
            user.put("password", DEFAULT_PASSWORD);
            user.put("name", "Batch User " + i + " " + timestamp);
            user.put("businessName", "Batch Business " + i + " " + timestamp);
            
            users[i] = user;
        }
        
        return users;
    }
    
    /**
     * Generate test data for password complexity testing
     */
    public Map<String, Object>[] generatePasswordTestData() {
        @SuppressWarnings("unchecked")
        Map<String, Object>[] testData = new Map[6];
        
        // Weak passwords
        testData[0] = createPasswordTestUser("weak1@bizsecure-test.com", "123");
        testData[1] = createPasswordTestUser("weak2@bizsecure-test.com", "password");
        testData[2] = createPasswordTestUser("weak3@bizsecure-test.com", "12345678");
        
        // Strong passwords
        testData[3] = createPasswordTestUser("strong1@bizsecure-test.com", "StrongPass123!");
        testData[4] = createPasswordTestUser("strong2@bizsecure-test.com", "MySecure@Pass1");
        testData[5] = createPasswordTestUser("strong3@bizsecure-test.com", "Complex#Pass99");
        
        return testData;
    }
    
    private Map<String, Object> createPasswordTestUser(String email, String password) {
        Map<String, Object> user = new HashMap<>();
        user.put("email", email);
        user.put("password", password);
        user.put("name", "Password Test User");
        user.put("businessName", "Password Test Business");
        return user;
    }
    
    /**
     * Generate UUID for testing
     */
    public String generateTestUUID() {
        return UUID.randomUUID().toString();
    }
    
    /**
     * Generate timestamp for unique test data
     */
    public String generateTimestamp() {
        return String.valueOf(System.currentTimeMillis());
    }
}








