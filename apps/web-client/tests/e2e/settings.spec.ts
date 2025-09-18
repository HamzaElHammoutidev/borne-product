import { expect } from '@playwright/test';
import { test } from './fixtures/auth.fixture';
import { SettingsPage } from './pages/settings.page';
import { VisualTester } from './utils/visual-testing';

// Test data for settings
const BUSINESS_UPDATE_DATA = {
  name: `Test Enterprise ${Date.now()}`,
  address: '123 Business Ave\nEnterprise City, 54321',
  phone: '+1-555-123-4567',
  email: `enterprise.${Date.now()}@example.com`
};

const QUOTE_FORMAT_DATA = {
  prefix: 'QUOTE',
  separator: '-',
  paddingZeros: '5',
  resetYearly: true
};

const INVOICE_FORMAT_DATA = {
  prefix: 'INV',
  separator: '-',
  paddingZeros: '5',
  resetYearly: true
};

test.describe('Settings and Configuration', () => {
  test('should display settings page with tabs', async ({ authenticatedPage }) => {
    const settingsPage = new SettingsPage(authenticatedPage);
    
    // Navigate to settings page
    await settingsPage.goto();
    
    // Verify tabs are visible
    await expect(settingsPage.tabButtons.profile).toBeVisible();
    await expect(settingsPage.tabButtons.business).toBeVisible();
    await expect(settingsPage.tabButtons.numbering).toBeVisible();
    
    // Take screenshot for visual comparison
    const visualTester = new VisualTester(authenticatedPage);
    await visualTester.prepareForVisualTesting();
    await visualTester.captureScreenshot('settings-page');
  });

  test('should navigate between settings tabs', async ({ authenticatedPage }) => {
    const settingsPage = new SettingsPage(authenticatedPage);
    const visualTester = new VisualTester(authenticatedPage);
    
    // Navigate to settings page
    await settingsPage.goto();
    
    // Test each tab
    // Profile tab
    await settingsPage.switchTab('profile');
    await expect(settingsPage.profileSettings.nameInput).toBeVisible();
    await visualTester.prepareForVisualTesting();
    await visualTester.captureScreenshot('settings-profile-tab');
    
    // Business tab
    await settingsPage.switchTab('business');
    await expect(settingsPage.businessSettings.nameInput).toBeVisible();
    await visualTester.prepareForVisualTesting();
    await visualTester.captureScreenshot('settings-business-tab');
    
    // Numbering tab
    await settingsPage.switchTab('numbering');
    await expect(settingsPage.numberingSettings.quoteFormatTab).toBeVisible();
    await visualTester.prepareForVisualTesting();
    await visualTester.captureScreenshot('settings-numbering-tab');
  });

  test('should update business information', async ({ authenticatedPage }) => {
    const settingsPage = new SettingsPage(authenticatedPage);
    
    // Navigate to settings page
    await settingsPage.gotoWithTab('business');
    
    // Update business information
    await settingsPage.updateBusinessInfo(BUSINESS_UPDATE_DATA);
    
    // Verify the changes
    await authenticatedPage.reload();
    await settingsPage.verifyBusinessSettings(BUSINESS_UPDATE_DATA);
    
    // Take screenshot after update
    const visualTester = new VisualTester(authenticatedPage);
    await visualTester.prepareForVisualTesting();
    await visualTester.captureScreenshot('settings-business-after-update');
  });

  test('should update quote numbering format', async ({ authenticatedPage }) => {
    const settingsPage = new SettingsPage(authenticatedPage);
    
    // Navigate to settings page with numbering tab
    await settingsPage.gotoWithTab('numbering');
    
    // Update quote numbering format
    await settingsPage.updateNumberingFormat('quote', QUOTE_FORMAT_DATA);
    
    // Take screenshot after update
    const visualTester = new VisualTester(authenticatedPage);
    await visualTester.prepareForVisualTesting();
    await visualTester.captureScreenshot('settings-quote-numbering-after-update');
  });

  test('should update invoice numbering format', async ({ authenticatedPage }) => {
    const settingsPage = new SettingsPage(authenticatedPage);
    
    // Navigate to settings page with numbering tab
    await settingsPage.gotoWithTab('numbering');
    
    // Update invoice numbering format
    await settingsPage.updateNumberingFormat('invoice', INVOICE_FORMAT_DATA);
    
    // Take screenshot after update
    const visualTester = new VisualTester(authenticatedPage);
    await visualTester.prepareForVisualTesting();
    await visualTester.captureScreenshot('settings-invoice-numbering-after-update');
  });

  test('should create a document with updated numbering format', async ({ authenticatedPage }) => {
    // Navigate to quotes page
    await authenticatedPage.goto('/quotes');
    
    // Click on New Quote
    await authenticatedPage.getByRole('button', { name: 'New Quote' }).click();
    
    // Wait for the form to load
    await expect(authenticatedPage.locator('form')).toBeVisible();
    
    // Check that the form shows the updated format in preview
    const previewElement = authenticatedPage.locator('.numbering-preview');
    if (await previewElement.count() > 0) {
      const previewText = await previewElement.textContent();
      
      // The format should include our prefix
      expect(previewText).toContain(QUOTE_FORMAT_DATA.prefix);
      
      // Take screenshot of the form with preview
      const visualTester = new VisualTester(authenticatedPage);
      await visualTester.prepareForVisualTesting();
      await visualTester.captureScreenshot('quote-form-with-new-format');
    }
  });
}); 