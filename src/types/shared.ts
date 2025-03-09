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
  id?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  tax?: number;
  discount?: number;
  total?: number;
  [key: string]: any;
}

export interface Invoice {
  id: string;
  number: string;
  date: string;
  dueDate?: string;
  clientId: string;
  client?: Client;
  items: InvoiceItem[];
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'archived' | string;
  notes?: string;
  paymentDate?: string;
  paymentMethod?: string;
  totalHT?: number;
  totalTTC?: number;
  tax?: number;
  quoteId?: string;
  quoteRef?: string;
  enterpriseId: string;
  archived?: boolean;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: any;
}

export interface CreateInvoiceInput {
  number: string;
  date: string;
  dueDate?: string;
  clientId: string;
  items: InvoiceItem[];
  status: 'draft' | 'sent' | 'paid' | 'overdue' | string;
  notes?: string;
  totalHT?: number;
  totalTTC?: number;
  tax?: number;
  quoteId?: string;
  quoteRef?: string;
  [key: string]: any;
}

export interface UpdateInvoiceInput {
  number?: string;
  date?: string;
  dueDate?: string;
  clientId?: string;
  items?: InvoiceItem[];
  status?: 'draft' | 'sent' | 'paid' | 'overdue' | 'archived' | string;
  notes?: string;
  paymentDate?: string;
  paymentMethod?: string;
  totalHT?: number;
  totalTTC?: number;
  tax?: number;
  archived?: boolean;
  [key: string]: any;
}

// Quote related types
export interface Quote {
  id: string;
  number: string;
  date: string;
  validUntil?: string;
  clientId: string;
  client?: Client;
  items: InvoiceItem[];
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired' | 'archived' | string;
  notes?: string;
  totalHT?: number;
  totalTTC?: number;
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