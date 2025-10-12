/**
 * Invoice type definitions for the web client
 * These types should match the shared-types package for consistency
 */

// Status types for invoices
export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled' | 'archived';

// Priority levels for invoices
export type InvoicePriority = 'low' | 'medium' | 'high';

// Payment methods for invoices
export type PaymentMethod = 'bank_transfer' | 'credit_card' | 'cash' | 'check' | 'paypal' | 'other';

// Currency codes (ISO 4217)
export type Currency = 'EUR' | 'USD' | 'GBP' | 'CAD' | 'AUD' | 'CHF' | 'JPY';

// Enhanced invoice item structure
export interface InvoiceItem {
  id: string;
  productId?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  lineTotal: number;
  vatAmount: number;
  sortOrder: number;
  createdAt: string | Date;
}

// Payment record for invoices
export interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  reference?: string;
  notes?: string;
  createdAt: string | Date;
  createdBy: string;
}

// Enhanced invoice structure
export interface Invoice {
  id: string;
  invoiceNumber: string;
  clientId: string;
  client?: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    address?: string;
  };
  issueDate: string;
  dueDate: string;
  createdAt: string | Date;
  updatedAt: string | Date;
  lastPaymentDate?: string;
  status: InvoiceStatus;
  statusChangedAt?: string;
  statusChangedBy?: string;
  priority: InvoicePriority;
  subtotal: number;
  totalVat: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  currency: Currency;
  items: InvoiceItem[];
  itemCount: number;
  paymentTerms?: string;
  paymentMethod?: PaymentMethod;
  paymentDate?: string;
  payments: Payment[];
  businessId: string;
  enterpriseId: string;
  quoteId?: string;
  quoteRef?: string;
  notes?: string;
  terms?: string;
  tags?: string[];
  createdBy: string;
  lastModifiedBy?: string;
  version: number;
}

// Enhanced search and filter options
export interface InvoiceSearchFilters {
  globalSearch?: string;
  invoiceNumber?: string;
  clientName?: string;
  clientEmail?: string;
  issueDateFrom?: string;
  issueDateTo?: string;
  dueDateFrom?: string;
  dueDateTo?: string;
  createdDateFrom?: string;
  createdDateTo?: string;
  status?: InvoiceStatus[];
  priority?: InvoicePriority[];
  amountFrom?: number;
  amountTo?: number;
  paidAmountFrom?: number;
  paidAmountTo?: number;
  remainingAmountFrom?: number;
  remainingAmountTo?: number;
  clientId?: string[];
  clientTags?: string[];
  businessId?: string;
  enterpriseId?: string;
  createdBy?: string[];
  hasPayments?: boolean;
  isOverdue?: boolean;
  hasNotes?: boolean;
  hasQuote?: boolean;
  currency?: Currency[];
  sortBy?: 'invoiceNumber' | 'issueDate' | 'dueDate' | 'totalAmount' | 'status' | 'createdAt' | 'priority';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

// Pagination response structure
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

// Input types
export type CreateInvoiceInput = Omit<Invoice, 'id' | 'createdAt' | 'updatedAt' | 'version' | 'payments' | 'itemCount' | 'remainingAmount'>;
export type UpdateInvoiceInput = Partial<Omit<Invoice, 'id' | 'createdAt' | 'updatedAt' | 'version' | 'payments' | 'itemCount' | 'remainingAmount'>>;
export type CreateInvoiceItemInput = Omit<InvoiceItem, 'id' | 'lineTotal' | 'vatAmount' | 'createdAt'>;
export type UpdateInvoiceItemInput = Partial<CreateInvoiceItemInput>;
export type CreatePaymentInput = Omit<Payment, 'id' | 'createdAt'>;
export type UpdatePaymentInput = Partial<CreatePaymentInput>;

// Export and bulk operation types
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

export interface BulkInvoiceOperation {
  invoiceIds: string[];
  operation: 'mark_as_sent' | 'mark_as_paid' | 'archive' | 'delete' | 'send_reminders';
  parameters?: Record<string, any>;
}

export interface InvoiceStats {
  total: number;
  totalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  overdueAmount: number;
  byStatus: Record<InvoiceStatus, number>;
  byPriority: Record<InvoicePriority, number>;
  byCurrency: Record<Currency, number>;
  averagePaymentTime: number;
  overdueCount: number;
}

// Additional client-specific types can be added here if needed
export interface InvoiceFormData {
  invoiceNumber: string;
  clientId: string;
  issueDate: string;
  dueDate?: string;
  status: InvoiceStatus;
  priority: InvoicePriority;
  currency: Currency;
  subtotal: number;
  totalVat: number;
  totalAmount: number;
  items: CreateInvoiceItemInput[];
  paymentTerms?: string;
  notes?: string;
  terms?: string;
  tags?: string[];
  quoteId?: string;
  quoteRef?: string;
}

export interface InvoiceTableColumn {
  key: string;
  label: string;
  sortable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
}

export interface InvoiceTableAction {
  label: string;
  icon?: React.ReactNode;
  onClick: (invoice: Invoice) => void;
  isVisible?: (invoice: Invoice) => boolean;
  className?: string;
}

export interface InvoiceBulkAction {
  label: string;
  icon?: React.ReactNode;
  onClick: (invoices: Invoice[]) => void;
  isVisible?: (invoices: Invoice[]) => boolean;
  className?: string;
}
