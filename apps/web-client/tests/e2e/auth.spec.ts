import { test, expect } from '@playwright/test';
import { LoginPage } from './pages/login.page';
import { DashboardPage } from './pages/dashboard.page';
import { TEST_USER, TEST_USERS } from './fixtures/auth.fixture';

test.describe('Authentication', () => {
  test('should login with valid credentials', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(TEST_USER.email, TEST_USER.password);
    await loginPage.expectDashboardAfterLogin();

    // Verify we're on the dashboard
    const dashboardPage = new DashboardPage(page);
    await expect(dashboardPage.quotesLink).toBeVisible();
    await expect(dashboardPage.invoicesLink).toBeVisible();
    await expect(dashboardPage.clientsLink).toBeVisible();
  });

  test('should reject login with invalid credentials', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(TEST_USERS.invalid.email, TEST_USERS.invalid.password);
    
    // Should see an error and stay on login page
    await loginPage.expectLoginError();
    await expect(page).toHaveURL(/\/login/);
  });

  test('should logout successfully', async ({ page }) => {
    // Login first
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(TEST_USER.email, TEST_USER.password);
    await loginPage.expectDashboardAfterLogin();
    
    // Then logout
    const dashboardPage = new DashboardPage(page);
    await dashboardPage.logout();
    
    // Should be redirected to login page
    await expect(page).toHaveURL(/\/login/);
  });

  test('should test different user roles', async ({ page }) => {
    const loginPage = new LoginPage(page);

    // Test admin user
    await loginPage.goto();
    await loginPage.login(TEST_USERS.admin.email, TEST_USERS.admin.password);
    await loginPage.expectDashboardAfterLogin();
    
    const dashboardPage = new DashboardPage(page);
    await dashboardPage.logout();

    // Test regular user
    await loginPage.goto();
    await loginPage.login(TEST_USERS.user.email, TEST_USERS.user.password);
    await loginPage.expectDashboardAfterLogin();
    
    await dashboardPage.logout();

    // Test business owner
    await loginPage.goto();
    await loginPage.login(TEST_USERS.businessOwner.email, TEST_USERS.businessOwner.password);
    await loginPage.expectDashboardAfterLogin();
  });

  test('should preserve session on page refresh', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(TEST_USER.email, TEST_USER.password);
    await loginPage.expectDashboardAfterLogin();

    // Refresh the page
    await page.reload();

    // Should still be authenticated and on dashboard
    const dashboardPage = new DashboardPage(page);
    await expect(dashboardPage.quotesLink).toBeVisible();
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('should handle network errors gracefully', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    // Intercept and block the login request to simulate network error
    await page.route('/api/auth/login', route => {
      route.abort('internetdisconnected');
    });

    await loginPage.login(TEST_USER.email, TEST_USER.password);
    
    // Should show appropriate error message
    await loginPage.expectLoginError();
    await expect(page).toHaveURL(/\/login/);
  });
}); 