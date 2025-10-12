/**
 * Common types shared across the application
 */

// User related types
export interface User {
  id: string;
  email: string;
  name?: string;
  role?: string;
  enterpriseId?: string;
  [key: string]: any;
}

// Client related types
export interface Client {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  enterpriseId: string;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: any;
}

export interface CreateClientInput {
  name: string;
  email: string;
  phone?: string;
  address?: string;
  enterpriseId?: string;
  [key: string]: any;
}

export interface UpdateClientInput {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  [key: string]: any;
}

// Invoice related types
export interface InvoiceItem {
  id: string;
  productId?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
  lineTotal: number;
  sortOrder: number;
  [key: string]: any;
}

export interface Payment {
  id: string;
  amount: number;
  paymentDate: string;
  paymentMethod: 'BANK_TRANSFER' | 'CASH' | 'CHECK' | 'CREDIT_CARD' | 'PAYPAL' | 'OTHER';
  reference?: string;
  notes?: string;
  recent: boolean;
  overdue: boolean;
  [key: string]: any;
}

export interface Invoice {
  id: string;
  businessId: string;
  clientId: string;
  quoteId?: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  status: 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE' | 'CANCELLED' | 'ARCHIVED';
  subtotal: number;
  totalVat: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  paymentTerms?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  items: InvoiceItem[];
  payments: Payment[];
  fullyPaid: boolean;
  overdue: boolean;
  partiallyPaid: boolean;
  daysOverdue?: number;
  [key: string]: any;
}

export interface CreateInvoiceInput {
  clientId: string;
  quoteId?: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  paymentTerms?: string;
  notes?: string;
  items: CreateInvoiceItemInput[];
  [key: string]: any;
}

export interface CreateInvoiceItemInput {
  productId?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate?: number;
  sortOrder?: number;
  [key: string]: any;
}

export interface UpdateInvoiceInput {
  clientId?: string;
  quoteId?: string;
  invoiceNumber?: string;
  issueDate?: string;
  dueDate?: string;
  paymentTerms?: string;
  notes?: string;
  items?: UpdateInvoiceItemInput[];
  [key: string]: any;
}

export interface UpdateInvoiceItemInput {
  id: string;
  productId?: string;
  description?: string;
  quantity?: number;
  unitPrice?: number;
  vatRate?: number;
  sortOrder?: number;
  [key: string]: any;
}

// Quote related types
export interface Quote {
  id: string;
  number?: string; // Legacy field, kept for backward compatibility
  quoteNumber?: string; // Preferred field from backend
  date?: string; // Legacy field, kept for backward compatibility
  issueDate?: string; // Preferred field from backend
  validUntil?: string;
  clientId: string;
  client?: Client; // Legacy nested object
  clientName?: string; // Flat field from backend
  clientEmail?: string; // Flat field from backend
  items: InvoiceItem[];
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired' | 'archived' | string;
  notes?: string;
  totalHT?: number; // Legacy field
  totalTTC?: number; // Legacy field
  subtotal?: number; // Preferred field from backend
  totalAmount?: number; // Preferred field from backend
  totalVat?: number; // From backend
  tax?: number;
  enterpriseId: string;
  archived?: boolean;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: any;
}

export interface CreateQuoteInput {
  number: string;
  date: string;
  validUntil?: string;
  clientId: string;
  items: InvoiceItem[];
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired' | string;
  notes?: string;
  totalHT?: number;
  totalTTC?: number;
  tax?: number;
  [key: string]: any;
}

export interface UpdateQuoteInput {
  number?: string;
  date?: string;
  validUntil?: string;
  clientId?: string;
  items?: InvoiceItem[];
  status?: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired' | 'archived' | string;
  notes?: string;
  totalHT?: number;
  totalTTC?: number;
  tax?: number;
  archived?: boolean;
  [key: string]: any;
}

// Enterprise related types
export interface Enterprise {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  logo?: string;
  tax?: {
    id?: string;
    value?: number;
    [key: string]: any;
  };
  settings?: {
    invoicePrefix?: string;
    quotePrefix?: string;
    defaultPaymentTerms?: number;
    defaultQuoteValidity?: number;
    [key: string]: any;
  };
  createdAt?: string;
  updatedAt?: string;
  [key: string]: any;
}

export interface CreateEnterpriseInput {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  logo?: string;
  tax?: {
    id?: string;
    value?: number;
    [key: string]: any;
  };
  settings?: {
    invoicePrefix?: string;
    quotePrefix?: string;
    defaultPaymentTerms?: number;
    defaultQuoteValidity?: number;
    [key: string]: any;
  };
  [key: string]: any;
}

export interface UpdateEnterpriseInput {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  logo?: string;
  tax?: {
    id?: string;
    value?: number;
    [key: string]: any;
  };
  settings?: {
    invoicePrefix?: string;
    quotePrefix?: string;
    defaultPaymentTerms?: number;
    defaultQuoteValidity?: number;
    [key: string]: any;
  };
  [key: string]: any;
}

// Numbering related types
export interface NumberingSequence {
  id: string;
  enterpriseId: string;
  type: 'invoice' | 'quote' | string;
  prefix: string;
  separator: string;
  nextNumber: number;
  digits: number;
  isEnabled: boolean;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: any;
}

export interface CreateNumberingSequenceInput {
  enterpriseId: string;
  type: 'invoice' | 'quote' | string;
  prefix: string;
  separator: string;
  nextNumber: number;
  digits: number;
  isEnabled: boolean;
  [key: string]: any;
}

export interface UpdateNumberingSequenceInput {
  prefix?: string;
  separator?: string;
  nextNumber?: number;
  digits?: number;
  isEnabled?: boolean;
  [key: string]: any;
} 