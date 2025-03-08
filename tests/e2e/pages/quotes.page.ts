import { Page, Locator, expect } from '@playwright/test';

export class QuotesPage {
  readonly page: Page;
  readonly newQuoteButton: Locator;
  readonly quotesList: Locator;
  readonly createQuoteForm: {
    clientSelect: Locator;
    dateInput: Locator;
    validUntilInput: Locator;
    addItemButton: Locator;
    firstItemDescription: Locator;
    firstItemQuantity: Locator;
    firstItemUnitPrice: Locator;
    firstItemTaxRate: Locator;
    notesInput: Locator;
    saveButton: Locator;
  };

  constructor(page: Page) {
    this.page = page;
    this.newQuoteButton = page.getByRole('button', { name: 'New Quote' });
    this.quotesList = page.locator('table tbody tr');

    // Form elements for creating a new quote
    this.createQuoteForm = {
      clientSelect: page.locator('select[name="clientId"]'),
      dateInput: page.locator('input[name="date"]'),
      validUntilInput: page.locator('input[name="validUntil"]'),
      addItemButton: page.getByRole('button', { name: 'Add Item' }),
      firstItemDescription: page.locator('input[name="items.0.description"]'),
      firstItemQuantity: page.locator('input[name="items.0.quantity"]'),
      firstItemUnitPrice: page.locator('input[name="items.0.unitPrice"]'),
      firstItemTaxRate: page.locator('input[name="items.0.taxRate"]'),
      notesInput: page.locator('textarea[name="notes"]'),
      saveButton: page.getByRole('button', { name: 'Save' }),
    };
  }

  async goto() {
    await this.page.goto('/quotes');
  }

  async createNewQuote(data: {
    clientIndex: number;
    date: string;
    validUntil: string;
    description: string;
    quantity: string;
    unitPrice: string;
    taxRate: string;
    notes: string;
  }) {
    await this.newQuoteButton.click();
    
    // Wait for form to be visible
    await expect(this.createQuoteForm.clientSelect).toBeVisible();
    
    // Fill in the form
    await this.createQuoteForm.clientSelect.selectOption({ index: data.clientIndex });
    await this.createQuoteForm.dateInput.fill(data.date);
    await this.createQuoteForm.validUntilInput.fill(data.validUntil);
    
    // Add an item
    await this.createQuoteForm.addItemButton.click();
    await this.createQuoteForm.firstItemDescription.fill(data.description);
    await this.createQuoteForm.firstItemQuantity.fill(data.quantity);
    await this.createQuoteForm.firstItemUnitPrice.fill(data.unitPrice);
    await this.createQuoteForm.firstItemTaxRate.fill(data.taxRate);
    
    // Add notes
    await this.createQuoteForm.notesInput.fill(data.notes);
    
    // Save the quote
    await this.createQuoteForm.saveButton.click();
    
    // Wait for redirect back to quotes list
    await expect(this.page).toHaveURL(/\/quotes$/);
  }

  async getQuoteCount() {
    return this.quotesList.count();
  }

  async openQuoteByIndex(index: number) {
    const viewButtons = this.page.getByRole('button', { name: 'View' });
    await viewButtons.nth(index).click();
    // Wait for quote details page to load
    await expect(this.page).toHaveURL(/\/quotes\/[a-zA-Z0-9-]+$/);
  }

  async openFirstQuote() {
    await this.openQuoteByIndex(0);
  }
} 