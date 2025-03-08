import { Page, Locator, expect } from '@playwright/test';

export class QuoteDetailsPage {
  readonly page: Page;
  readonly backButton: Locator;
  readonly archiveButton: Locator;
  readonly createInvoiceButton: Locator;
  readonly editButton: Locator;
  readonly quoteStatusBadge: Locator;
  readonly quoteItems: Locator;
  readonly invoiceDialog: {
    dueDateInput: Locator;
    confirmButton: Locator;
    cancelButton: Locator;
  };

  constructor(page: Page) {
    this.page = page;
    this.backButton = page.getByRole('button', { name: 'Back' });
    this.archiveButton = page.getByRole('button', { name: 'Archive' });
    this.createInvoiceButton = page.getByRole('button', { name: 'Create Invoice' });
    this.editButton = page.getByRole('button', { name: 'Edit' });
    this.quoteStatusBadge = page.locator('.status-badge');
    this.quoteItems = page.locator('table tbody tr');
    
    // Invoice creation dialog
    this.invoiceDialog = {
      dueDateInput: page.locator('input[name="dueDate"]'),
      confirmButton: page.getByRole('button', { name: 'Create' }),
      cancelButton: page.getByRole('button', { name: 'Cancel' })
    };
  }

  async archiveQuote() {
    await this.archiveButton.click();
    
    // Wait for toast notification
    await this.page.waitForSelector('.toast-success', { state: 'visible' });
    
    // Should be redirected back to quotes list
    await expect(this.page).toHaveURL(/\/quotes$/);
  }

  async createInvoice(dueDate: string) {
    await this.createInvoiceButton.click();
    
    // Fill in the due date
    await this.invoiceDialog.dueDateInput.fill(dueDate);
    
    // Confirm creation
    await this.invoiceDialog.confirmButton.click();
    
    // Wait for toast notification and redirect to invoice details
    await this.page.waitForSelector('.toast-success', { state: 'visible' });
    
    // Should be redirected to the new invoice details
    await expect(this.page).toHaveURL(/\/invoices\/[a-zA-Z0-9-]+$/);
  }

  async getItemCount() {
    return this.quoteItems.count();
  }

  async goBack() {
    await this.backButton.click();
    await expect(this.page).toHaveURL(/\/quotes$/);
  }
} 