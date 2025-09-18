import { Page, Locator, expect } from '@playwright/test';

export class InvoiceDetailsPage {
  readonly page: Page;
  readonly backButton: Locator;
  readonly archiveButton: Locator;
  readonly downloadButton: Locator;
  readonly editButton: Locator;
  readonly invoiceStatusBadge: Locator;
  readonly invoiceItems: Locator;

  constructor(page: Page) {
    this.page = page;
    this.backButton = page.getByRole('button', { name: 'Back' });
    this.archiveButton = page.getByRole('button', { name: 'Archive' });
    this.downloadButton = page.getByRole('button', { name: 'Download PDF' });
    this.editButton = page.getByRole('button', { name: 'Edit' });
    this.invoiceStatusBadge = page.locator('.status-badge');
    this.invoiceItems = page.locator('table tbody tr');
  }

  async archiveInvoice() {
    await this.archiveButton.click();
    
    // Wait for toast notification
    await this.page.waitForSelector('.toast-success', { state: 'visible' });
    
    // Should be redirected back to invoices list
    await expect(this.page).toHaveURL(/\/invoices$/);
  }

  async getItemCount() {
    return this.invoiceItems.count();
  }

  async goBack() {
    await this.backButton.click();
    await expect(this.page).toHaveURL(/\/invoices$/);
  }
} 