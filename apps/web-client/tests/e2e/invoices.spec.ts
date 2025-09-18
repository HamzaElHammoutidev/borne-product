import { expect } from '@playwright/test';
import { test } from './fixtures/auth.fixture';
import { InvoicesPage } from './pages/invoices.page';
import { InvoiceDetailsPage } from './pages/invoice-details.page';
import { QuotesPage } from './pages/quotes.page';
import { QuoteDetailsPage } from './pages/quote-details.page';
import { TEST_QUOTE_DATA, TEST_INVOICE_DATA } from './fixtures/test-data.fixture';

test.describe('Invoices Management', () => {
  test('should display invoices list', async ({ authenticatedPage }) => {
    const invoicesPage = new InvoicesPage(authenticatedPage);
    
    // Navigate to invoices page
    await invoicesPage.goto();
    
    // Verify invoices list is visible
    await expect(invoicesPage.invoicesList).toBeVisible();
  });

  test('should view invoice details if any exist', async ({ authenticatedPage }) => {
    const invoicesPage = new InvoicesPage(authenticatedPage);
    
    // Navigate to invoices page
    await invoicesPage.goto();
    
    // Check if there are any invoices
    const invoiceCount = await invoicesPage.getInvoiceCount();
    if (invoiceCount > 0) {
      // Open the first invoice
      await invoicesPage.openFirstInvoice();
      
      // Verify we're on the invoice details page
      const detailsPage = new InvoiceDetailsPage(authenticatedPage);
      await expect(detailsPage.archiveButton).toBeVisible();
      await expect(detailsPage.downloadButton).toBeVisible();
    } else {
      console.log('No invoices to view - test skipped');
      test.skip();
    }
  });

  test('should create an invoice via quote conversion', async ({ authenticatedPage }) => {
    // First, navigate to quotes and ensure we have a quote
    const quotesPage = new QuotesPage(authenticatedPage);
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
    const quoteDetailsPage = new QuoteDetailsPage(authenticatedPage);
    await quoteDetailsPage.createInvoice(TEST_INVOICE_DATA.dueDate);
    
    // Verify we're on the invoice details page
    await expect(authenticatedPage).toHaveURL(/\/invoices\/[a-zA-Z0-9-]+$/);
    
    // Now navigate back to invoices list
    const invoiceDetailsPage = new InvoiceDetailsPage(authenticatedPage);
    await invoiceDetailsPage.goBack();
    
    // Verify we're on the invoices list
    await expect(authenticatedPage).toHaveURL(/\/invoices$/);
  });

  test('should archive an invoice', async ({ authenticatedPage }) => {
    const invoicesPage = new InvoicesPage(authenticatedPage);
    
    // Navigate to invoices page
    await invoicesPage.goto();
    
    // Check if there are any invoices
    const invoiceCount = await invoicesPage.getInvoiceCount();
    
    // If no invoices exist, create one via quote conversion
    if (invoiceCount === 0) {
      // Go to quotes
      const quotesPage = new QuotesPage(authenticatedPage);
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
      const quoteDetailsPage = new QuoteDetailsPage(authenticatedPage);
      await quoteDetailsPage.createInvoice(TEST_INVOICE_DATA.dueDate);
      
      // Go back to invoices list
      const invoiceDetailsPage = new InvoiceDetailsPage(authenticatedPage);
      await invoiceDetailsPage.goBack();
    }
    
    // Count invoices before archiving
    const initialCount = await invoicesPage.getInvoiceCount();
    
    // Open the first invoice
    await invoicesPage.openFirstInvoice();
    
    // Archive the invoice
    const detailsPage = new InvoiceDetailsPage(authenticatedPage);
    await detailsPage.archiveInvoice();
    
    // Verify we're back on invoices list and there's one fewer invoice
    await expect(authenticatedPage).toHaveURL(/\/invoices$/);
    await authenticatedPage.waitForTimeout(1000); // Allow time for UI to update
    const newCount = await invoicesPage.getInvoiceCount();
    expect(newCount).toBeLessThan(initialCount);
  });

  test('should refresh invoices list', async ({ authenticatedPage }) => {
    const invoicesPage = new InvoicesPage(authenticatedPage);
    
    // Navigate to invoices page
    await invoicesPage.goto();
    
    // Refresh the invoices list
    await invoicesPage.refreshInvoices();
    
    // Verify page is still on invoices list
    await expect(authenticatedPage).toHaveURL(/\/invoices$/);
  });
}); 