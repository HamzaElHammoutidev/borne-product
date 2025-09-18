import { expect } from '@playwright/test';
import { test } from './fixtures/auth.fixture';
import { QuotesPage } from './pages/quotes.page';
import { QuoteDetailsPage } from './pages/quote-details.page';
import { TEST_QUOTE_DATA } from './fixtures/test-data.fixture';

test.describe('Quotes Management', () => {
  test('should display quotes list', async ({ authenticatedPage }) => {
    const quotesPage = new QuotesPage(authenticatedPage);
    
    // Navigate to quotes page
    await quotesPage.goto();
    
    // Verify quotes list is visible
    await expect(quotesPage.quotesList).toBeVisible();
  });

  test('should create a new quote', async ({ authenticatedPage }) => {
    const quotesPage = new QuotesPage(authenticatedPage);
    
    // Navigate to quotes page
    await quotesPage.goto();
    
    // Count quotes before creating a new one
    const initialCount = await quotesPage.getQuoteCount();
    
    // Create a new quote
    await quotesPage.createNewQuote(TEST_QUOTE_DATA);
    
    // Verify a new quote was added
    await authenticatedPage.waitForTimeout(1000); // Allow time for UI to update
    const newCount = await quotesPage.getQuoteCount();
    expect(newCount).toBeGreaterThan(initialCount);
  });

  test('should view quote details', async ({ authenticatedPage }) => {
    const quotesPage = new QuotesPage(authenticatedPage);
    
    // Navigate to quotes page
    await quotesPage.goto();
    
    // Check if there are any quotes
    const quoteCount = await quotesPage.getQuoteCount();
    if (quoteCount === 0) {
      // Create a quote if none exist
      await quotesPage.createNewQuote(TEST_QUOTE_DATA);
    }
    
    // Open the first quote
    await quotesPage.openFirstQuote();
    
    // Verify we're on the quote details page
    const detailsPage = new QuoteDetailsPage(authenticatedPage);
    await expect(detailsPage.archiveButton).toBeVisible();
    await expect(detailsPage.createInvoiceButton).toBeVisible();
  });

  test('should create an invoice from a quote', async ({ authenticatedPage }) => {
    const quotesPage = new QuotesPage(authenticatedPage);
    
    // Navigate to quotes page
    await quotesPage.goto();
    
    // Check if there are any quotes
    const quoteCount = await quotesPage.getQuoteCount();
    if (quoteCount === 0) {
      // Create a quote if none exist
      await quotesPage.createNewQuote(TEST_QUOTE_DATA);
    }
    
    // Open the first quote
    await quotesPage.openFirstQuote();
    
    // Create an invoice from the quote
    const detailsPage = new QuoteDetailsPage(authenticatedPage);
    const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]; // 30 days from now
    await detailsPage.createInvoice(dueDate);
    
    // Verify we're redirected to the invoice details page
    await expect(authenticatedPage).toHaveURL(/\/invoices\/[a-zA-Z0-9-]+$/);
  });

  test('should archive a quote', async ({ authenticatedPage }) => {
    const quotesPage = new QuotesPage(authenticatedPage);
    
    // Navigate to quotes page
    await quotesPage.goto();
    
    // Check if there are any quotes
    const quoteCount = await quotesPage.getQuoteCount();
    if (quoteCount === 0) {
      // Create a quote if none exist
      await quotesPage.createNewQuote(TEST_QUOTE_DATA);
    }
    
    // Count quotes before archiving
    const initialCount = await quotesPage.getQuoteCount();
    
    // Open the first quote
    await quotesPage.openFirstQuote();
    
    // Archive the quote
    const detailsPage = new QuoteDetailsPage(authenticatedPage);
    await detailsPage.archiveQuote();
    
    // Verify we're back on quotes list and there's one fewer quote
    await expect(authenticatedPage).toHaveURL(/\/quotes$/);
    await authenticatedPage.waitForTimeout(1000); // Allow time for UI to update
    const newCount = await quotesPage.getQuoteCount();
    expect(newCount).toBeLessThan(initialCount);
  });
}); 