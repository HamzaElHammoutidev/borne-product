/**
 * Quote type definitions shared between frontend and backend
 */

/**
 * Status types for quotes
 */
export type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired' | 'archived';

/**
 * Quote item structure
 */
export interface QuoteItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  amount?: number; // Calculated amount (quantity * unitPrice)
}

/**
 * Quote structure that is consistent across frontend and backend
 */
export interface Quote {
  id: string;
  number: string;
  clientId: string;
  date: string;
  validUntil: string;
  status: QuoteStatus;
  items: QuoteItem[];
  
  // Financial details
  subtotal: number;       // Same as totalHT
  tax: number;            // Tax amount
  total: number;          // Same as totalTTC
  
  // Ensuring both naming conventions are available
  totalHT?: number;       // For frontend compatibility (same as subtotal)
  totalTTC?: number;      // For frontend compatibility (same as total)
  
  notes?: string;
  terms?: string;
  
  createdAt: string | Date;
  archived?: boolean;
  enterpriseId: string;
}

/**
 * Used for creating new quotes
 */
export type CreateQuoteInput = Omit<Quote, 'id' | 'createdAt'>;

/**
 * Used for updating existing quotes
 */
export type UpdateQuoteInput = Partial<Omit<Quote, 'id' | 'createdAt'>>;

/**
 * Used for creating quote items
 */
export type QuoteItemInput = Omit<QuoteItem, 'id' | 'amount'>; 