import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/login.page';
import { DashboardPage } from '../pages/dashboard.page';

// Test credentials for login - using Java backend test users
export const TEST_USER = {
  email: 'admin@bizsecure.com',
  password: 'Password123',
};

// Additional test users for different scenarios
export const TEST_USERS = {
  admin: {
    email: 'admin@bizsecure.com',
    password: 'Password123',
  },
  user: {
    email: 'user@bizsecure.com',
    password: 'Password123',
  },
  businessOwner: {
    email: 'businessowner@bizsecure.com',
    password: 'Password123',
  },
  // Invalid credentials for testing error scenarios
  invalid: {
    email: 'invalid@example.com',
    password: 'wrongpassword',
  },
};

// Create a fixture that handles authentication
export const test = base.extend<{
  authenticatedPage: any;
  dashboardPage: any;
}>({
  // Create authenticated page
  authenticatedPage: async ({ page }, use) => {
    const loginPage = new LoginPage(page);
    
    // Go to login page
    await loginPage.goto();
    
    // Login with test credentials
    await loginPage.login(TEST_USER.email, TEST_USER.password);
    
    // Wait for navigation to dashboard
    await loginPage.expectDashboardAfterLogin();
    
    // Use the authenticated page in tests
    await use(page);
    
    // After tests, logout if still on the app
    try {
      const dashboardPage = new DashboardPage(page);
      await dashboardPage.logout();
    } catch (error) {
      // Ignore errors if not on dashboard (test may have already navigated away)
      console.log('Logout failed or not needed');
    }
  },
  
  // Create fixtures for common pages with authenticated state
  dashboardPage: async ({ authenticatedPage }, use) => {
    const dashboardPage = new DashboardPage(authenticatedPage);
    await use(dashboardPage);
  },
}); 