import { test as base } from '@playwright/test';

// Test data for quotes and invoices
export const TEST_QUOTE_DATA = {
  clientIndex: 0, // First client in dropdown
  date: new Date().toISOString().split('T')[0], // Today
  validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days from now
  description: 'Test service item',
  quantity: '2',
  unitPrice: '100',
  taxRate: '20',
  notes: 'Test quote created by automated test',
};

export const TEST_INVOICE_DATA = {
  dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days from now
};

// Create a fixture that makes test data available
export const test = base.extend({
  testQuoteData: async ({}, use) => {
    await use(TEST_QUOTE_DATA);
  },
  
  testInvoiceData: async ({}, use) => {
    await use(TEST_INVOICE_DATA);
  },
}); 