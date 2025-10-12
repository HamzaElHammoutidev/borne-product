/**
 * Invoice type definitions shared between frontend and backend
 */

/**
 * Status types for invoices
 */
export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled' | 'archived';

/**
 * Priority levels for invoices
 */
export type InvoicePriority = 'low' | 'medium' | 'high';

/**
 * Payment methods for invoices
 */
export type PaymentMethod = 'bank_transfer' | 'credit_card' | 'cash' | 'check' | 'paypal' | 'other';

/**
 * Currency codes (ISO 4217)
 */
export type Currency = 'EUR' | 'USD' | 'GBP' | 'CAD' | 'AUD' | 'CHF' | 'JPY';

/**
 * Enhanced invoice item structure
 */
export interface InvoiceItem {
  id: string;
  productId?: string; // Reference to product catalog
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  lineTotal: number; // Calculated: quantity * unitPrice
  vatAmount: number; // Calculated: lineTotal * (taxRate / 100)
  sortOrder: number; // For ordering items
  createdAt: string | Date;
}

/**
 * Payment record for invoices
 */
export interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  reference?: string; // Payment reference number
  notes?: string;
  createdAt: string | Date;
  createdBy: string;
}

/**
 * Enhanced invoice structure with comprehensive fields
 */
export interface Invoice {
  // Core identification
  id: string;
  invoiceNumber: string;
  clientId: string;
  client?: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    address?: string;
  }; // Populated client data
  
  // Dates
  issueDate: string;
  dueDate: string;
  createdAt: string | Date;
  updatedAt: string | Date;
  lastPaymentDate?: string;
  
  // Status & Workflow
  status: InvoiceStatus;
  statusChangedAt?: string;
  statusChangedBy?: string;
  priority: InvoicePriority;
  
  // Financial details
  subtotal: number; // Total before tax
  totalVat: number; // Total VAT amount
  totalAmount: number; // Total including tax
  paidAmount: number; // Amount paid so far
  remainingAmount: number; // Amount still owed
  currency: Currency;
  
  // Legacy compatibility fields
  totalHT?: number; // Same as subtotal
  totalTTC?: number; // Same as totalAmount
  tax?: number; // Same as totalVat
  
  // Items & Products
  items: InvoiceItem[];
  itemCount: number;
  
  // Payment Information
  paymentTerms?: string;
  paymentMethod?: PaymentMethod;
  paymentDate?: string;
  payments: Payment[];
  
  // Business Context
  businessId: string;
  enterpriseId: string;
  quoteId?: string;
  quoteRef?: string;
  
  // Additional Fields
  notes?: string;
  terms?: string;
  tags?: string[];
  
  // Audit Fields
  createdBy: string;
  lastModifiedBy?: string;
  version: number;
  
  // Legacy fields for backward compatibility
  number?: string; // Same as invoiceNumber
  date?: string; // Same as issueDate
  archived?: boolean; // Derived from status
}

/**
 * Enhanced search and filter options
 */
export interface InvoiceSearchFilters {
  // Text Search
  globalSearch?: string; // Search across all fields
  
  // Specific Field Filters
  invoiceNumber?: string;
  clientName?: string;
  clientEmail?: string;
  
  // Date Range Filters
  issueDateFrom?: string;
  issueDateTo?: string;
  dueDateFrom?: string;
  dueDateTo?: string;
  createdDateFrom?: string;
  createdDateTo?: string;
  
  // Status & Workflow Filters
  status?: InvoiceStatus[];
  priority?: InvoicePriority[];
  
  // Financial Filters
  amountFrom?: number;
  amountTo?: number;
  paidAmountFrom?: number;
  paidAmountTo?: number;
  remainingAmountFrom?: number;
  remainingAmountTo?: number;
  
  // Client Filters
  clientId?: string[];
  clientTags?: string[];
  
  // Business Filters
  businessId?: string;
  enterpriseId?: string;
  createdBy?: string[];
  
  // Advanced Filters
  hasPayments?: boolean;
  isOverdue?: boolean;
  hasNotes?: boolean;
  hasQuote?: boolean;
  currency?: Currency[];
  
  // Sorting & Pagination
  sortBy?: 'invoiceNumber' | 'issueDate' | 'dueDate' | 'totalAmount' | 'status' | 'createdAt' | 'priority';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

/**
 * Pagination response structure
 */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
  stats?: {
    total: number;
    draft: number;
    sent: number;
    paid: number;
    overdue: number;
    cancelled: number;
    archived: number;
  };
}

/**
 * Used for creating new invoices
 */
export type CreateInvoiceInput = Omit<Invoice, 'id' | 'createdAt' | 'updatedAt' | 'version' | 'payments' | 'itemCount' | 'remainingAmount'>;

/**
 * Used for updating existing invoices
 */
export type UpdateInvoiceInput = Partial<Omit<Invoice, 'id' | 'createdAt' | 'updatedAt' | 'version' | 'payments' | 'itemCount' | 'remainingAmount'>>;

/**
 * Used for creating invoice items
 */
export type CreateInvoiceItemInput = Omit<InvoiceItem, 'id' | 'lineTotal' | 'vatAmount' | 'createdAt'>;

/**
 * Used for updating invoice items
 */
export type UpdateInvoiceItemInput = Partial<CreateInvoiceItemInput>;

/**
 * Used for creating payments
 */
export type CreatePaymentInput = Omit<Payment, 'id' | 'createdAt'>;

/**
 * Used for updating payments
 */
export type UpdatePaymentInput = Partial<CreatePaymentInput>;

/**
 * Invoice export options
 */
export interface InvoiceExportOptions {
  format: 'csv' | 'excel' | 'pdf';
  includeItems: boolean;
  includePayments: boolean;
  includeClientDetails: boolean;
  dateRange?: {
    from: string;
    to: string;
  };
  statusFilter?: InvoiceStatus[];
  clientFilter?: string[];
  currency?: Currency;
}

/**
 * Bulk operation request
 */
export interface BulkInvoiceOperation {
  invoiceIds: string[];
  operation: 'mark_as_sent' | 'mark_as_paid' | 'archive' | 'delete' | 'send_reminders';
  parameters?: Record<string, any>;
}

/**
 * Invoice statistics
 */
export interface InvoiceStats {
  total: number;
  totalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  overdueAmount: number;
  byStatus: Record<InvoiceStatus, number>;
  byPriority: Record<InvoicePriority, number>;
  byCurrency: Record<Currency, number>;
  averagePaymentTime: number; // in days
  overdueCount: number;
} 