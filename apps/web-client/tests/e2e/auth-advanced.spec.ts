import { test, expect } from '@playwright/test';
import { LoginPage } from './pages/login.page';
import { DashboardPage } from './pages/dashboard.page';
import { TEST_USER, TEST_USERS } from './fixtures/auth.fixture';

test.describe('Advanced Authentication', () => {
  test('should validate JWT token with backend', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(TEST_USER.email, TEST_USER.password);
    await loginPage.expectDashboardAfterLogin();

    // Check that the token is properly stored and validated
    const token = await page.evaluate(() => localStorage.getItem('authToken'));
    expect(token).toBeTruthy();

    // Verify token is valid by making an authenticated request
    const response = await page.request.get('/api/auth/verify', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    expect(response.ok()).toBeTruthy();
    const userData = await response.json();
    expect(userData.success).toBe(true);
    expect(userData.data.email).toBe(TEST_USER.email);
  });

  test('should handle expired token gracefully', async ({ page, context }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(TEST_USER.email, TEST_USER.password);
    await loginPage.expectDashboardAfterLogin();

    // Simulate expired token by clearing it and setting an invalid one
    await page.evaluate(() => {
      localStorage.setItem('authToken', 'expired.jwt.token');
    });

    // Navigate to a protected page
    await page.goto('/dashboard');

    // Should be redirected to login due to invalid token
    await expect(page).toHaveURL(/\/login/);
  });

  test('should maintain authentication across multiple tabs', async ({ browser }) => {
    const context = await browser.newContext();
    
    // Login in first tab
    const page1 = await context.newPage();
    const loginPage1 = new LoginPage(page1);
    await loginPage1.goto();
    await loginPage1.login(TEST_USER.email, TEST_USER.password);
    await loginPage1.expectDashboardAfterLogin();

    // Open second tab and check if authenticated
    const page2 = await context.newPage();
    await page2.goto('/dashboard');
    
    // Should be authenticated in second tab
    const dashboardPage2 = new DashboardPage(page2);
    await expect(dashboardPage2.quotesLink).toBeVisible();

    // Logout in first tab
    const dashboardPage1 = new DashboardPage(page1);
    await dashboardPage1.logout();

    // Check if second tab is also logged out (depends on implementation)
    await page2.reload();
    await expect(page2).toHaveURL(/\/login/);

    await context.close();
  });

  test('should handle concurrent login attempts', async ({ browser }) => {
    const context1 = await browser.newContext();
    const context2 = await browser.newContext();
    
    const page1 = await context1.newPage();
    const page2 = await context2.newPage();
    
    const loginPage1 = new LoginPage(page1);
    const loginPage2 = new LoginPage(page2);
    
    // Start both login processes simultaneously
    await Promise.all([
      loginPage1.goto(),
      loginPage2.goto()
    ]);

    await Promise.all([
      loginPage1.login(TEST_USER.email, TEST_USER.password),
      loginPage2.login(TEST_USER.email, TEST_USER.password)
    ]);

    // Both should succeed (unless server enforces single session)
    await Promise.all([
      loginPage1.expectDashboardAfterLogin(),
      loginPage2.expectDashboardAfterLogin()
    ]);

    await context1.close();
    await context2.close();
  });

  test('should validate user data consistency', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(TEST_USER.email, TEST_USER.password);
    await loginPage.expectDashboardAfterLogin();

    // Get user data from localStorage
    const userData = await page.evaluate(() => {
      const userDataStr = localStorage.getItem('userData');
      return userDataStr ? JSON.parse(userDataStr) : null;
    });

    expect(userData).toBeTruthy();
    expect(userData.email).toBe(TEST_USER.email);
    expect(userData.id).toBeTruthy();
    expect(userData.role).toBeTruthy();

    // Verify server data matches local data by calling verify endpoint
    const token = await page.evaluate(() => localStorage.getItem('authToken'));
    const response = await page.request.get('/api/auth/verify', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    const serverUserData = await response.json();
    expect(serverUserData.data.email).toBe(userData.email);
    expect(serverUserData.data.id).toBe(userData.id);
    expect(serverUserData.data.role).toBe(userData.role);
  });

  test('should handle authentication with different user types', async ({ page }) => {
    // Test each user type individually
    const userTypes = [
      { name: 'admin', credentials: TEST_USERS.admin },
      { name: 'user', credentials: TEST_USERS.user },
      { name: 'businessOwner', credentials: TEST_USERS.businessOwner }
    ];

    for (const userType of userTypes) {
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.login(userType.credentials.email, userType.credentials.password);
      await loginPage.expectDashboardAfterLogin();

      // Verify user data
      const userData = await page.evaluate(() => {
        const userDataStr = localStorage.getItem('userData');
        return userDataStr ? JSON.parse(userDataStr) : null;
      });

      expect(userData.email).toBe(userType.credentials.email);
      
      // Logout before next iteration
      const dashboardPage = new DashboardPage(page);
      await dashboardPage.logout();
    }
  });

  test('should handle malformed login requests', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    // Test with empty credentials
    await loginPage.login('', '');
    await loginPage.expectLoginError();

    // Test with malformed email
    await loginPage.login('invalid-email', 'password');
    await loginPage.expectLoginError();

    // Test with very long inputs
    const longString = 'a'.repeat(1000);
    await loginPage.login(longString, longString);
    await loginPage.expectLoginError();
  });
});
