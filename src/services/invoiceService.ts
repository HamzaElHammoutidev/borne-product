
import fetchApi from './api';

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
}

export interface Invoice {
  id: string;
  number: string;
  clientId: string;
  date: string;
  dueDate: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled' | 'archived';
  items: InvoiceItem[];
  totalHT: number;
  totalTTC: number;
  notes?: string;
  quoteId?: string;
  quoteRef?: string;
  createdAt: string;
  archived?: boolean;
}

export interface CreateInvoiceRequest {
  clientId: string;
  date: string;
  dueDate: string;
  number: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled' | 'archived';
  items: InvoiceItem[];
  totalHT: number;
  totalTTC: number;
  notes?: string;
  quoteId?: string;
  quoteRef?: string;
}

export interface UpdateInvoiceRequest {
  clientId?: string;
  date?: string;
  dueDate?: string;
  status?: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled' | 'archived';
  items?: InvoiceItem[];
  totalHT?: number;
  totalTTC?: number;
  notes?: string;
  quoteId?: string;
  archived?: boolean;
}

// Invoice service functions
const getAllInvoices = async (): Promise<Invoice[]> => {
  return fetchApi('/invoices');
};

const getInvoice = async (id: string): Promise<Invoice> => {
  return fetchApi(`/invoices/${id}`);
};

const createInvoice = async (invoice: CreateInvoiceRequest): Promise<Invoice> => {
  console.log("Creating invoice with number:", invoice.number);
  return fetchApi('/invoices', {
    method: 'POST',
    body: JSON.stringify(invoice),
  });
};

const updateInvoice = async (id: string, invoice: UpdateInvoiceRequest): Promise<void> => {
  return fetchApi(`/invoices/${id}`, {
    method: 'PUT',
    body: JSON.stringify(invoice),
  });
};

const archiveInvoice = async (id: string): Promise<void> => {
  return updateInvoice(id, { archived: true, status: 'archived' });
};

const deleteInvoice = async (id: string): Promise<void> => {
  return fetchApi(`/invoices/${id}`, {
    method: 'DELETE',
  });
};

export default {
  getAllInvoices,
  getInvoice,
  createInvoice,
  updateInvoice,
  archiveInvoice,
  deleteInvoice,
};
