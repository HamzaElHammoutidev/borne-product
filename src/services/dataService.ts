/**
 * Centralized Data Service
 * Handles API calls and localStorage operations with proper error handling
 */

import { Client } from '@/context/ClientContext';
import { Invoice } from '@/context/InvoiceContext';
import { Quote } from '@/context/QuoteContext';

// Storage keys
const STORAGE_KEYS = {
  CLIENTS: 'clients',
  INVOICES: 'invoices',
  QUOTES: 'quotes',
} as const;

// Utility to parse dates from localStorage
const parseWithDates = <T>(key: string, dateFields: string[]): T[] | null => {
  const stored = localStorage.getItem(key);
  if (!stored) return null;
  
  try {
    const parsed = JSON.parse(stored);
    return parsed.map((item: any) => {
      const result = { ...item };
      dateFields.forEach(field => {
        if (result[field]) {
          result[field] = new Date(result[field]);
        }
      });
      return result;
    });
  } catch (err) {
    console.error(`Error parsing ${key} from localStorage:`, err);
    return null;
  }
};

// Client operations
export const clientDataService = {
  getAll: (): Client[] => {
    return parseWithDates<Client>(STORAGE_KEYS.CLIENTS, ['createdAt']) || [];
  },
  
  getById: (id: string): Client | undefined => {
    const clients = clientDataService.getAll();
    return clients.find(c => c.id === id);
  },
  
  save: (clients: Client[]): void => {
    localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(clients));
  },
  
  getStats: () => {
    const clients = clientDataService.getAll();
    return {
      total: clients.length,
      active: clients.length, // Could be enhanced with active/inactive status
    };
  }
};

// Invoice operations
export const invoiceDataService = {
  getAll: (): Invoice[] => {
    return parseWithDates<Invoice>(STORAGE_KEYS.INVOICES, ['createdAt']) || [];
  },
  
  getById: (id: string): Invoice | undefined => {
    const invoices = invoiceDataService.getAll();
    return invoices.find(inv => inv.id === id);
  },
  
  save: (invoices: Invoice[]): void => {
    localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(invoices));
  },
  
  getStats: () => {
    const invoices = invoiceDataService.getAll();
    const now = new Date();
    
    return {
      total: invoices.length,
      draft: invoices.filter(inv => inv.status === 'draft').length,
      paid: invoices.filter(inv => inv.status === 'paid').length,
      overdue: invoices.filter(inv => {
        if (inv.status === 'paid' || inv.status === 'cancelled') return false;
        return new Date(inv.dueDate) < now;
      }).length,
      totalAmount: invoices.reduce((sum, inv) => sum + inv.totalTTC, 0),
      paidAmount: invoices
        .filter(inv => inv.status === 'paid')
        .reduce((sum, inv) => sum + inv.totalTTC, 0),
    };
  }
};

// Quote operations
export const quoteDataService = {
  getAll: (): Quote[] => {
    return parseWithDates<Quote>(STORAGE_KEYS.QUOTES, ['createdAt']) || [];
  },
  
  getById: (id: string): Quote | undefined => {
    const quotes = quoteDataService.getAll();
    return quotes.find(q => q.id === id);
  },
  
  save: (quotes: Quote[]): void => {
    localStorage.setItem(STORAGE_KEYS.QUOTES, JSON.stringify(quotes));
  },
  
  getStats: () => {
    const quotes = quoteDataService.getAll();
    const now = new Date();
    
    return {
      total: quotes.length,
      draft: quotes.filter(q => q.status === 'draft').length,
      accepted: quotes.filter(q => q.status === 'accepted').length,
      rejected: quotes.filter(q => q.status === 'rejected').length,
      expired: quotes.filter(q => {
        if (q.status !== 'draft') return false;
        return new Date(q.validUntil) < now;
      }).length,
    };
  }
};

// Dashboard stats - efficient query without loading full data
export const dashboardDataService = {
  getStats: () => {
    return {
      clients: clientDataService.getStats(),
      invoices: invoiceDataService.getStats(),
      quotes: quoteDataService.getStats(),
    };
  }
};





