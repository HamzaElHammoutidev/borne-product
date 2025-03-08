import { Page, Locator, expect } from '@playwright/test';

export class SettingsPage {
  readonly page: Page;
  readonly pageTitle: Locator;
  readonly tabButtons: {
    profile: Locator;
    business: Locator;
    numbering: Locator;
    security: Locator;
  };
  readonly profileSettings: {
    nameInput: Locator;
    emailInput: Locator;
    saveButton: Locator;
  };
  readonly businessSettings: {
    nameInput: Locator;
    addressInput: Locator;
    phoneInput: Locator;
    emailInput: Locator;
    iceInput: Locator;
    rcInput: Locator;
    saveButton: Locator;
  };
  readonly numberingSettings: {
    quoteFormatTab: Locator;
    invoiceFormatTab: Locator;
    prefixInput: Locator;
    separatorInput: Locator;
    paddingInput: Locator;
    resetYearlySwitch: Locator;
    saveButton: Locator;
  };

  constructor(page: Page) {
    this.page = page;
    this.pageTitle = page.locator('h1:has-text("Settings")');
    
    // Tabs
    this.tabButtons = {
      profile: page.getByRole('tab', { name: 'Profile' }),
      business: page.getByRole('tab', { name: 'Business' }),
      numbering: page.getByRole('tab', { name: 'Numbering' }),
      security: page.getByRole('tab', { name: 'Security' })
    };
    
    // Profile settings form
    this.profileSettings = {
      nameInput: page.locator('#profile-tab [name="name"]'),
      emailInput: page.locator('#profile-tab [name="email"]'),
      saveButton: page.locator('#profile-tab button:has-text("Save")')
    };
    
    // Business settings form
    this.businessSettings = {
      nameInput: page.locator('#business-tab [name="name"]'),
      addressInput: page.locator('#business-tab [name="address"]'),
      phoneInput: page.locator('#business-tab [name="phone"]'),
      emailInput: page.locator('#business-tab [name="email"]'),
      iceInput: page.locator('#business-tab [name="ice"]'),
      rcInput: page.locator('#business-tab [name="rc"]'),
      saveButton: page.locator('#business-tab button:has-text("Save")')
    };
    
    // Numbering settings form
    this.numberingSettings = {
      quoteFormatTab: page.getByRole('tab', { name: 'Quotes' }),
      invoiceFormatTab: page.getByRole('tab', { name: 'Invoices' }),
      prefixInput: page.locator('[name="prefix"]'),
      separatorInput: page.locator('[name="separator"]'),
      paddingInput: page.locator('[name="paddingZeros"]'),
      resetYearlySwitch: page.locator('label:has-text("Reset yearly")'),
      saveButton: page.locator('#numbering-tab button:has-text("Save")')
    };
  }

  async goto() {
    await this.page.goto('/settings');
    await expect(this.pageTitle).toBeVisible();
  }

  async gotoWithTab(tab: 'profile' | 'business' | 'numbering' | 'security') {
    // Go to settings page with a tab query parameter
    await this.page.goto(`/settings?tab=${tab}`);
    await expect(this.pageTitle).toBeVisible();
    // Verify the tab is active
    await expect(this.tabButtons[tab]).toHaveAttribute('aria-selected', 'true');
  }

  async switchTab(tab: 'profile' | 'business' | 'numbering' | 'security') {
    await this.tabButtons[tab].click();
    await expect(this.tabButtons[tab]).toHaveAttribute('aria-selected', 'true');
  }

  async updateProfile(profileData: { name?: string; email?: string }) {
    // Switch to profile tab
    await this.switchTab('profile');
    
    // Update fields
    if (profileData.name) {
      await this.profileSettings.nameInput.fill(profileData.name);
    }
    
    if (profileData.email) {
      await this.profileSettings.emailInput.fill(profileData.email);
    }
    
    // Save changes
    await this.profileSettings.saveButton.click();
    
    // Wait for confirmation
    await this.page.waitForSelector('.toast-success', { state: 'visible' });
  }

  async updateBusinessInfo(businessData: { 
    name?: string; 
    address?: string;
    phone?: string;
    email?: string;
    ice?: string;
    rc?: string;
  }) {
    // Switch to business tab
    await this.switchTab('business');
    
    // Update fields
    if (businessData.name) {
      await this.businessSettings.nameInput.fill(businessData.name);
    }
    
    if (businessData.address) {
      await this.businessSettings.addressInput.fill(businessData.address);
    }
    
    if (businessData.phone) {
      await this.businessSettings.phoneInput.fill(businessData.phone);
    }
    
    if (businessData.email) {
      await this.businessSettings.emailInput.fill(businessData.email);
    }
    
    if (businessData.ice) {
      await this.businessSettings.iceInput.fill(businessData.ice);
    }
    
    if (businessData.rc) {
      await this.businessSettings.rcInput.fill(businessData.rc);
    }
    
    // Save changes
    await this.businessSettings.saveButton.click();
    
    // Wait for confirmation
    await this.page.waitForSelector('.toast-success', { state: 'visible' });
  }

  async updateNumberingFormat(type: 'quote' | 'invoice', formatData: {
    prefix?: string;
    separator?: string;
    paddingZeros?: string;
    resetYearly?: boolean;
  }) {
    // Switch to numbering tab
    await this.switchTab('numbering');
    
    // Switch to the correct format tab
    if (type === 'quote') {
      await this.numberingSettings.quoteFormatTab.click();
    } else {
      await this.numberingSettings.invoiceFormatTab.click();
    }
    
    // Update fields
    if (formatData.prefix) {
      await this.numberingSettings.prefixInput.fill(formatData.prefix);
    }
    
    if (formatData.separator) {
      await this.numberingSettings.separatorInput.fill(formatData.separator);
    }
    
    if (formatData.paddingZeros) {
      await this.numberingSettings.paddingInput.fill(formatData.paddingZeros);
    }
    
    if (formatData.resetYearly !== undefined) {
      const isChecked = await this.page.locator('input[type="checkbox"]').isChecked();
      if ((formatData.resetYearly && !isChecked) || (!formatData.resetYearly && isChecked)) {
        await this.numberingSettings.resetYearlySwitch.click();
      }
    }
    
    // Save changes
    await this.numberingSettings.saveButton.click();
    
    // Wait for confirmation
    await this.page.waitForSelector('.toast-success', { state: 'visible' });
  }

  async verifyBusinessSettings(expectedData: {
    name?: string;
    address?: string;
    phone?: string;
    email?: string;
    ice?: string;
    rc?: string;
  }) {
    // Switch to business tab
    await this.switchTab('business');
    
    // Verify fields
    if (expectedData.name) {
      await expect(this.businessSettings.nameInput).toHaveValue(expectedData.name);
    }
    
    if (expectedData.address) {
      await expect(this.businessSettings.addressInput).toHaveValue(expectedData.address);
    }
    
    if (expectedData.phone) {
      await expect(this.businessSettings.phoneInput).toHaveValue(expectedData.phone);
    }
    
    if (expectedData.email) {
      await expect(this.businessSettings.emailInput).toHaveValue(expectedData.email);
    }
  }
} 