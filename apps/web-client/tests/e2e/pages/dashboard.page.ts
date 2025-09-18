import { Page, Locator, expect } from '@playwright/test';

export class DashboardPage {
  readonly page: Page;
  readonly quotesLink: Locator;
  readonly invoicesLink: Locator;
  readonly clientsLink: Locator;
  readonly userProfileButton: Locator;
  readonly logoutButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.quotesLink = page.getByRole('link', { name: 'Quotes' });
    this.invoicesLink = page.getByRole('link', { name: 'Invoices' });
    this.clientsLink = page.getByRole('link', { name: 'Clients' });
    this.userProfileButton = page.locator('[aria-label="Open user menu"]');
    this.logoutButton = page.getByText('Logout');
  }

  async goto() {
    await this.page.goto('/dashboard');
  }

  async navigateToQuotes() {
    await this.quotesLink.click();
    await expect(this.page).toHaveURL(/\/quotes/);
  }

  async navigateToInvoices() {
    await this.invoicesLink.click();
    await expect(this.page).toHaveURL(/\/invoices/);
  }

  async navigateToClients() {
    await this.clientsLink.click();
    await expect(this.page).toHaveURL(/\/clients/);
  }

  async logout() {
    await this.userProfileButton.click();
    await this.logoutButton.click();
    await expect(this.page).toHaveURL(/\/login/);
  }
} 