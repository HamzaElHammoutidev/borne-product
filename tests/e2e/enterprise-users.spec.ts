import { expect } from '@playwright/test';
import { test } from './fixtures/auth.fixture';
import { EnterpriseUsersPage } from './pages/enterprise-users.page';
import { VisualTester } from './utils/visual-testing';

// Test data for users
const TEST_USER_DATA = {
  name: 'Test User',
  email: `test.user.${Date.now()}@example.com`,
  password: 'Password123!',
  isAdmin: false
};

const EDITED_USER_DATA = {
  name: 'Edited Test User',
  role: 'admin' as const
};

test.describe('Enterprise User Management', () => {
  test('should display enterprise users list', async ({ authenticatedPage }) => {
    // Create visual tester for this page
    const visualTester = new VisualTester(authenticatedPage);
    
    // Navigate to enterprise users page
    const enterpriseUsersPage = new EnterpriseUsersPage(authenticatedPage);
    await enterpriseUsersPage.goto();
    
    // Verify users list is visible
    await expect(enterpriseUsersPage.usersList).toBeVisible();
    
    // Take screenshot for visual comparison
    await visualTester.prepareForVisualTesting();
    await visualTester.captureScreenshot('enterprise-users-list');
  });

  test('should create a new user', async ({ authenticatedPage }) => {
    const enterpriseUsersPage = new EnterpriseUsersPage(authenticatedPage);
    
    // Navigate to enterprise users page
    await enterpriseUsersPage.goto();
    
    // Count users before creating a new one
    const initialCount = await enterpriseUsersPage.getUserCount();
    
    // Create a new user
    await enterpriseUsersPage.createUser(TEST_USER_DATA);
    
    // Verify a new user was added
    await authenticatedPage.waitForTimeout(1000); // Allow time for UI to update
    const newCount = await enterpriseUsersPage.getUserCount();
    expect(newCount).toBeGreaterThan(initialCount);
    
    // Visual test of the user creation confirmation
    const visualTester = new VisualTester(authenticatedPage);
    await visualTester.prepareForVisualTesting();
    await visualTester.captureScreenshot('enterprise-users-after-create');
  });

  test('should edit an existing user', async ({ authenticatedPage }) => {
    const enterpriseUsersPage = new EnterpriseUsersPage(authenticatedPage);
    
    // Navigate to enterprise users page
    await enterpriseUsersPage.goto();
    
    // Check if our test user exists
    const userRow = authenticatedPage.locator(`tr:has-text("${TEST_USER_DATA.email}")`);
    if (await userRow.count() === 0) {
      // Create the test user if it doesn't exist
      await enterpriseUsersPage.createUser(TEST_USER_DATA);
    }
    
    // Edit the user
    await enterpriseUsersPage.editUser(TEST_USER_DATA.email, EDITED_USER_DATA);
    
    // Verify the user was updated
    await expect(authenticatedPage.locator(`tr:has-text("${EDITED_USER_DATA.name}")`)).toBeVisible();
    
    // Visual test after editing
    const visualTester = new VisualTester(authenticatedPage);
    await visualTester.prepareForVisualTesting();
    await visualTester.captureScreenshot('enterprise-users-after-edit');
  });

  test('should delete a user', async ({ authenticatedPage }) => {
    const enterpriseUsersPage = new EnterpriseUsersPage(authenticatedPage);
    
    // Navigate to enterprise users page
    await enterpriseUsersPage.goto();
    
    // Check if our edited test user exists
    const userRow = authenticatedPage.locator(`tr:has-text("${TEST_USER_DATA.email}")`);
    if (await userRow.count() === 0) {
      // Create the test user if it doesn't exist
      await enterpriseUsersPage.createUser({
        ...TEST_USER_DATA,
        name: EDITED_USER_DATA.name // Use the edited name
      });
    }
    
    // Count users before deletion
    const initialCount = await enterpriseUsersPage.getUserCount();
    
    // Delete the user
    await enterpriseUsersPage.deleteUser(TEST_USER_DATA.email);
    
    // Verify the user count decreased
    await authenticatedPage.waitForTimeout(1000); // Allow time for UI to update
    const newCount = await enterpriseUsersPage.getUserCount();
    expect(newCount).toBeLessThan(initialCount);
    
    // Visual test after deletion
    const visualTester = new VisualTester(authenticatedPage);
    await visualTester.prepareForVisualTesting();
    await visualTester.captureScreenshot('enterprise-users-after-delete');
  });
}); 