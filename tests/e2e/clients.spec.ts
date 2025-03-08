import { expect } from '@playwright/test';
import { test } from './fixtures/auth.fixture';
import { ClientsPage } from './pages/clients.page';
import { VisualTester } from './utils/visual-testing';

// Test data for clients
const TEST_CLIENT_DATA = {
  name: `Test Client ${Date.now()}`,
  email: `client.${Date.now()}@example.com`,
  phone: '+1-234-567-8901',
  address: '123 Test Street\nTest City, 12345',
  ice: 'ICE123456',
  rc: 'RC789012'
};

const EDITED_CLIENT_DATA = {
  name: `Edited Client ${Date.now()}`,
  phone: '+1-987-654-3210',
  address: '456 Updated Avenue\nNew City, 54321'
};

test.describe('Client Management', () => {
  test('should display clients list', async ({ authenticatedPage }) => {
    // Create visual tester for this page
    const visualTester = new VisualTester(authenticatedPage);
    
    // Navigate to clients page
    const clientsPage = new ClientsPage(authenticatedPage);
    await clientsPage.goto();
    
    // Verify clients list is visible
    await expect(clientsPage.clientsList).toBeVisible();
    
    // Take screenshot for visual comparison
    await visualTester.prepareForVisualTesting();
    await visualTester.captureScreenshot('clients-list');
  });

  test('should create a new client', async ({ authenticatedPage }) => {
    const clientsPage = new ClientsPage(authenticatedPage);
    
    // Navigate to clients page
    await clientsPage.goto();
    
    // Count clients before creating a new one
    const initialCount = await clientsPage.getClientCount();
    
    // Create a new client
    await clientsPage.createClient(TEST_CLIENT_DATA);
    
    // Verify a new client was added
    await authenticatedPage.waitForTimeout(1000); // Allow time for UI to update
    const newCount = await clientsPage.getClientCount();
    expect(newCount).toBeGreaterThan(initialCount);
    
    // Visual test of the client creation confirmation
    const visualTester = new VisualTester(authenticatedPage);
    await visualTester.prepareForVisualTesting();
    await visualTester.captureScreenshot('clients-after-create');
  });

  test('should view client details', async ({ authenticatedPage }) => {
    const clientsPage = new ClientsPage(authenticatedPage);
    
    // Navigate to clients page
    await clientsPage.goto();
    
    // Check if our test client exists
    const clientRow = authenticatedPage.locator(`tr:has-text("${TEST_CLIENT_DATA.name}")`);
    if (await clientRow.count() === 0) {
      // Create the test client if it doesn't exist
      await clientsPage.createClient(TEST_CLIENT_DATA);
    }
    
    // View client details
    await clientsPage.viewClientDetails(TEST_CLIENT_DATA.name);
    
    // Verify we're on the client details page
    await expect(authenticatedPage).toHaveURL(/\/clients\/[a-zA-Z0-9-]+$/);
    
    // Check that client name is displayed
    await expect(authenticatedPage.locator(`h1:has-text("${TEST_CLIENT_DATA.name}")`)).toBeVisible();
    
    // Visual test of client details
    const visualTester = new VisualTester(authenticatedPage);
    await visualTester.prepareForVisualTesting();
    await visualTester.captureScreenshot('client-details-view');
  });

  test('should edit an existing client', async ({ authenticatedPage }) => {
    const clientsPage = new ClientsPage(authenticatedPage);
    
    // Navigate to clients page
    await clientsPage.goto();
    
    // Check if our test client exists
    const clientRow = authenticatedPage.locator(`tr:has-text("${TEST_CLIENT_DATA.name}")`);
    if (await clientRow.count() === 0) {
      // Create the test client if it doesn't exist
      await clientsPage.createClient(TEST_CLIENT_DATA);
    }
    
    // Edit the client
    await clientsPage.editClient(TEST_CLIENT_DATA.name, EDITED_CLIENT_DATA);
    
    // Verify client was updated (should be using the new name now)
    await expect(authenticatedPage.locator(`tr:has-text("${EDITED_CLIENT_DATA.name}")`)).toBeVisible();
    
    // Visual test after editing
    const visualTester = new VisualTester(authenticatedPage);
    await visualTester.prepareForVisualTesting();
    await visualTester.captureScreenshot('clients-after-edit');
  });

  test('should delete a client', async ({ authenticatedPage }) => {
    const clientsPage = new ClientsPage(authenticatedPage);
    
    // Navigate to clients page
    await clientsPage.goto();
    
    // Use the edited name for finding the client
    const clientName = EDITED_CLIENT_DATA.name;
    
    // Check if our edited test client exists
    const clientRow = authenticatedPage.locator(`tr:has-text("${clientName}")`);
    if (await clientRow.count() === 0) {
      // Create a new client to delete
      await clientsPage.createClient({
        ...TEST_CLIENT_DATA,
        name: clientName
      });
    }
    
    // Count clients before deletion
    const initialCount = await clientsPage.getClientCount();
    
    // Delete the client
    await clientsPage.deleteClient(clientName);
    
    // Verify client was deleted
    await authenticatedPage.waitForTimeout(1000); // Allow time for UI to update
    const newCount = await clientsPage.getClientCount();
    expect(newCount).toBeLessThan(initialCount);
    
    // Visual test after deletion
    const visualTester = new VisualTester(authenticatedPage);
    await visualTester.prepareForVisualTesting();
    await visualTester.captureScreenshot('clients-after-delete');
  });
}); 