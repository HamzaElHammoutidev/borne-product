import { Page, Locator, expect } from '@playwright/test';

export class ClientsPage {
  readonly page: Page;
  readonly pageTitle: Locator;
  readonly clientsList: Locator;
  readonly addClientButton: Locator;
  readonly clientForm: {
    nameInput: Locator;
    emailInput: Locator;
    phoneInput: Locator;
    addressInput: Locator;
    iceInput: Locator;
    rcInput: Locator;
    submitButton: Locator;
    cancelButton: Locator;
  };

  constructor(page: Page) {
    this.page = page;
    this.pageTitle = page.locator('h1:has-text("Clients")');
    this.clientsList = page.locator('table tbody tr');
    this.addClientButton = page.getByRole('button', { name: 'Add Client' });
    
    // Form elements for adding/editing clients
    this.clientForm = {
      nameInput: page.locator('input[name="name"]'),
      emailInput: page.locator('input[name="email"]'),
      phoneInput: page.locator('input[name="phone"]'),
      addressInput: page.locator('textarea[name="address"]'),
      iceInput: page.locator('input[name="ice"]'),
      rcInput: page.locator('input[name="rc"]'),
      submitButton: page.getByRole('button', { name: 'Save' }),
      cancelButton: page.getByRole('button', { name: 'Cancel' })
    };
  }

  async goto() {
    await this.page.goto('/clients');
    await expect(this.pageTitle).toBeVisible();
  }

  async getClientCount() {
    return this.clientsList.count();
  }

  async createClient(clientData: {
    name: string;
    email: string;
    phone?: string;
    address?: string;
    ice?: string;
    rc?: string;
  }) {
    // Click add client button
    await this.addClientButton.click();
    
    // Wait for form to appear
    await expect(this.clientForm.nameInput).toBeVisible();
    
    // Fill required fields
    await this.clientForm.nameInput.fill(clientData.name);
    await this.clientForm.emailInput.fill(clientData.email);
    
    // Fill optional fields if provided
    if (clientData.phone) {
      await this.clientForm.phoneInput.fill(clientData.phone);
    }
    
    if (clientData.address) {
      await this.clientForm.addressInput.fill(clientData.address);
    }
    
    if (clientData.ice) {
      await this.clientForm.iceInput.fill(clientData.ice);
    }
    
    if (clientData.rc) {
      await this.clientForm.rcInput.fill(clientData.rc);
    }
    
    // Submit form
    await this.clientForm.submitButton.click();
    
    // Wait for confirmation toast and client to appear in list
    await this.page.waitForSelector('.toast-success', { state: 'visible' });
    await this.page.waitForSelector(`tr:has-text("${clientData.name}")`, { state: 'visible' });
  }

  async viewClientDetails(name: string) {
    // Find the row with the client
    const clientRow = this.page.locator(`tr:has-text("${name}")`);
    await expect(clientRow).toBeVisible();
    
    // Click the view button in that row
    await clientRow.locator('button:has([data-testid="eye-icon"])').click();
    
    // Wait for client details page to load
    await expect(this.page).toHaveURL(/\/clients\/[a-zA-Z0-9-]+$/);
  }

  async editClient(name: string, newData: {
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    ice?: string;
    rc?: string;
  }) {
    // Find the row with the client
    const clientRow = this.page.locator(`tr:has-text("${name}")`);
    await expect(clientRow).toBeVisible();
    
    // Click the edit button in that row
    await clientRow.locator('button:has([data-testid="edit-icon"])').click();
    
    // Wait for form to appear
    await expect(this.clientForm.nameInput).toBeVisible();
    
    // Update fields if provided
    if (newData.name) {
      await this.clientForm.nameInput.fill(newData.name);
    }
    
    if (newData.email) {
      await this.clientForm.emailInput.fill(newData.email);
    }
    
    if (newData.phone) {
      await this.clientForm.phoneInput.fill(newData.phone);
    }
    
    if (newData.address) {
      await this.clientForm.addressInput.fill(newData.address);
    }
    
    if (newData.ice) {
      await this.clientForm.iceInput.fill(newData.ice);
    }
    
    if (newData.rc) {
      await this.clientForm.rcInput.fill(newData.rc);
    }
    
    // Submit form
    await this.clientForm.submitButton.click();
    
    // Wait for confirmation toast
    await this.page.waitForSelector('.toast-success', { state: 'visible' });
  }

  async deleteClient(name: string) {
    // Find the row with the client
    const clientRow = this.page.locator(`tr:has-text("${name}")`);
    await expect(clientRow).toBeVisible();
    
    // Click the delete button in that row
    await clientRow.locator('button:has([data-testid="trash-icon"])').click();
    
    // Confirm deletion in the modal
    await this.page.getByRole('button', { name: 'Delete' }).click();
    
    // Wait for confirmation and the client to disappear
    await this.page.waitForSelector('.toast-success', { state: 'visible' });
    await expect(clientRow).not.toBeVisible();
  }
} 