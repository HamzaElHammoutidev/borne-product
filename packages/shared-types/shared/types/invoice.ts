/**
 * Invoice type definitions shared between frontend and backend
 */

/**
 * Status types for invoices
 */
export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled' | 'archived';

/**
 * Invoice item structure
 */
export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  amount?: number; // Calculated amount (quantity * unitPrice)
}

/**
 * Invoice structure that is consistent across frontend and backend
 */
export interface Invoice {
  id: string;
  number: string;
  clientId: string;
  date: string;
  dueDate: string;
  status: InvoiceStatus;
  items: InvoiceItem[];
  
  // Financial details
  subtotal: number;       // Same as totalHT
  tax: number;            // Tax amount
  total: number;          // Same as totalTTC
  
  // Ensuring both naming conventions are available
  totalHT?: number;       // For frontend compatibility (same as subtotal)
  totalTTC?: number;      // For frontend compatibility (same as total)
  
  notes?: string;
  terms?: string;
  
  // Reference to original quote
  quoteId?: string;
  quoteRef?: string;
  
  // Payment details
  paymentMethod?: string;
  paymentDate?: string;
  
  createdAt: string | Date;
  archived?: boolean;
  enterpriseId: string;
}

/**
 * Used for creating new invoices
 */
export type CreateInvoiceInput = Omit<Invoice, 'id' | 'createdAt'>;

/**
 * Used for updating existing invoices
 */
export type UpdateInvoiceInput = Partial<Omit<Invoice, 'id' | 'createdAt'>>;

/**
 * Used for creating invoice items
 */
export type InvoiceItemInput = Omit<InvoiceItem, 'id' | 'amount'>; 