package com.bizsecure.portal.karate;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestComponent;
import org.springframework.test.context.ActiveProfiles;

/**
 * Test data setup component for Karate tests
 * Provides methods to initialize and clean up test data
 */
@TestComponent
@ActiveProfiles("test")
public class TestDataSetup {
    
    @Autowired
    private TestDataUtility testDataUtility;
    
    /**
     * Initialize test data for authentication tests
     */
    public void initializeAuthTestData() {
        // This method can be called from Karate tests to set up initial data
        // The actual test data is seeded via SQL migration scripts
        System.out.println("Initializing auth test data...");
    }
    
    /**
     * Clean up test data after tests
     */
    public void cleanupTestData() {
        // This method can be called from Karate tests to clean up data
        System.out.println("Cleaning up test data...");
    }
    
    /**
     * Get test data utility instance
     */
    public TestDataUtility getTestDataUtility() {
        return testDataUtility;
    }
    
    /**
     * Generate a unique test user for the current test run
     */
    public Object generateUniqueTestUser() {
        return testDataUtility.generateTestUser();
    }
    
    /**
     * Generate a test user for business registration
     */
    public Object generateBusinessTestUser() {
        return testDataUtility.generateBusinessTestUser();
    }
    
    /**
     * Generate a test user for concurrent testing
     */
    public Object generateConcurrentTestUser() {
        return testDataUtility.generateConcurrentTestUser();
    }
    
    /**
     * Generate a test user for rate limiting scenarios
     */
    public Object generateRateLimitTestUser() {
        return testDataUtility.generateRateLimitTestUser();
    }
    
    /**
     * Generate invalid test data for negative testing
     */
    public Object generateInvalidTestUser() {
        return testDataUtility.generateInvalidTestUser();
    }
    
    /**
     * Generate test data for edge cases
     */
    public Object generateEdgeCaseTestUser() {
        return testDataUtility.generateEdgeCaseTestUser();
    }
    
    /**
     * Generate login request for seeded users
     */
    public Object generateSeededUserLogin(String userType) {
        return testDataUtility.generateSeededUserLogin(userType);
    }
    
    /**
     * Generate multiple test users for batch testing
     */
    public Object[] generateMultipleTestUsers(int count) {
        return testDataUtility.generateMultipleTestUsers(count);
    }
    
    /**
     * Generate password test data
     */
    public Object[] generatePasswordTestData() {
        return testDataUtility.generatePasswordTestData();
    }
}
