import { Page, Locator, expect } from '@playwright/test';

export class InvoicesPage {
  readonly page: Page;
  readonly newInvoiceButton: Locator;
  readonly invoicesList: Locator;
  readonly refreshButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.newInvoiceButton = page.getByRole('button', { name: 'New Invoice' });
    this.invoicesList = page.locator('table tbody tr');
    this.refreshButton = page.getByRole('button', { name: 'Refresh' });
  }

  async goto() {
    await this.page.goto('/invoices');
  }

  async getInvoiceCount() {
    return this.invoicesList.count();
  }

  async openInvoiceByIndex(index: number) {
    const viewButtons = this.page.getByRole('button', { name: 'View' });
    await viewButtons.nth(index).click();
    // Wait for invoice details page to load
    await expect(this.page).toHaveURL(/\/invoices\/[a-zA-Z0-9-]+$/);
  }

  async openFirstInvoice() {
    await this.openInvoiceByIndex(0);
  }

  async refreshInvoices() {
    await this.refreshButton.click();
    // Wait for refresh to complete
    await this.page.waitForLoadState('networkidle');
  }
} 