
import fetchApi from './api';
import userDataService from './userDataService';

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
  totalHT?: number;
  totalTTC?: number;
  subtotal?: number;
  tax?: number;
  total?: number;
  notes?: string;
  quoteId?: string;
  quoteRef?: string;
  createdAt: string;
  archived?: boolean;
  enterpriseId: string;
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
  enterpriseId?: string;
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
  paymentDate?: string;
}

// Invoice service functions
const getAllInvoices = async (): Promise<Invoice[]> => {
  // Get the user's enterprise ID from userDataService
  const enterpriseId = userDataService.getEnterpriseId();
  
  console.log("Getting invoices for enterprise:", enterpriseId);
  
  // Make sure we have an enterpriseId
  if (!enterpriseId) {
    console.error("CRITICAL: No enterpriseId available when fetching invoices!");
    userDataService.reloadFromStorage();
    const reloadedEnterpriseId = userDataService.getEnterpriseId();
    
    if (reloadedEnterpriseId) {
      console.log("Successfully recovered enterpriseId:", reloadedEnterpriseId);
      return fetchApi(`/invoices?enterpriseId=${reloadedEnterpriseId}`);
    } else {
      console.error("Failed to recover enterpriseId, returning empty invoices array");
      return []; // Return empty array instead of all invoices for security
    }
  }
  
  // If we have an enterprise ID, filter invoices by it
  return fetchApi(`/invoices?enterpriseId=${enterpriseId}`);
};

const getInvoice = async (id: string): Promise<Invoice> => {
  // Add enterpriseId to request for security
  const enterpriseId = userDataService.getEnterpriseId();
  
  if (enterpriseId) {
    console.log(`Getting invoice ${id} with enterpriseId filter:`, enterpriseId);
    return fetchApi(`/invoices/${id}?enterpriseId=${enterpriseId}`);
  }
  
  console.log(`Getting invoice ${id} without enterpriseId filter`);
  return fetchApi(`/invoices/${id}`);
};

const createInvoice = async (invoice: CreateInvoiceRequest): Promise<Invoice> => {
  // Get the user's enterprise ID from userDataService
  const enterpriseId = userDataService.getEnterpriseId();
  
  if (!enterpriseId) {
    throw new Error("No enterprise ID available for the current user");
  }
  
  // Ensure the invoice is associated with the user's enterprise
  const invoiceWithEnterprise = {
    ...invoice,
    enterpriseId
  };
  
  console.log("Creating invoice with number:", invoice.number, "for enterprise:", enterpriseId);
  return fetchApi('/invoices', {
    method: 'POST',
    body: JSON.stringify(invoiceWithEnterprise),
  });
};

const updateInvoice = async (id: string, invoice: UpdateInvoiceRequest): Promise<void> => {
  return fetchApi(`/invoices/${id}`, {
    method: 'PUT',
    body: JSON.stringify(invoice),
  });
};

const archiveInvoice = async (id: string): Promise<void> => {
  // Update the invoice with archived status
  return updateInvoice(id, {
    archived: true,
    status: 'archived'
  });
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
