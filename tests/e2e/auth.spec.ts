import { test, expect } from '@playwright/test';
import { LoginPage } from './pages/login.page';
import { DashboardPage } from './pages/dashboard.page';
import { TEST_USER } from './fixtures/auth.fixture';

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
    await loginPage.login('wrong@example.com', 'wrongpassword');
    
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
}); 