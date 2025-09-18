import fetchApi from './api';
import userDataService from './userDataService';
import { Invoice, InvoiceItem, CreateInvoiceInput, UpdateInvoiceInput } from '@/shared/types/shared';

// Invoice service functions
const getAllInvoices = async (): Promise<Invoice[]> => {
  console.log("Getting all invoices");
  const response = await fetchApi('/invoices');
  return response.data || [];
};

const getInvoicesByStatus = async (status: string): Promise<Invoice[]> => {
  console.log("Getting invoices by status:", status);
  const response = await fetchApi(`/invoices?status=${status}`);
  return response.data || [];
};

const getInvoicesByClient = async (clientId: string): Promise<Invoice[]> => {
  console.log("Getting invoices by client:", clientId);
  const response = await fetchApi(`/invoices?clientId=${clientId}`);
  return response.data || [];
};

const getInvoice = async (id: string): Promise<Invoice> => {
  console.log(`Getting invoice ${id}`);
  const response = await fetchApi(`/invoices/${id}`);
  return response.data;
};

const createInvoice = async (invoice: CreateInvoiceInput): Promise<Invoice> => {
  console.log("Creating invoice with number:", invoice.invoiceNumber);
  const response = await fetchApi('/invoices', {
    method: 'POST',
    body: JSON.stringify(invoice),
  });
  return response.data;
};

const updateInvoice = async (id: string, invoice: UpdateInvoiceInput): Promise<Invoice> => {
  console.log(`Updating invoice ${id}`);
  const response = await fetchApi(`/invoices/${id}`, {
    method: 'PUT',
    body: JSON.stringify(invoice),
  });
  return response.data;
};

const markAsSent = async (id: string): Promise<Invoice> => {
  console.log(`Marking invoice ${id} as sent`);
  const response = await fetchApi(`/invoices/${id}/mark-sent`, {
    method: 'PUT'
  });
  return response.data;
};

const markAsPaid = async (id: string): Promise<Invoice> => {
  console.log(`Marking invoice ${id} as paid`);
  const response = await fetchApi(`/invoices/${id}/mark-paid`, {
    method: 'PUT'
  });
  return response.data;
};

const markAsCancelled = async (id: string): Promise<Invoice> => {
  console.log(`Marking invoice ${id} as cancelled`);
  const response = await fetchApi(`/invoices/${id}/mark-cancelled`, {
    method: 'PUT'
  });
  return response.data;
};

const archiveInvoice = async (id: string): Promise<void> => {
  console.log(`Archiving invoice ${id}`);
  await fetchApi(`/invoices/${id}/archive`, {
    method: 'PUT'
  });
};

const deleteInvoice = async (id: string): Promise<void> => {
  console.log(`Deleting invoice ${id}`);
  await fetchApi(`/invoices/${id}`, {
    method: 'DELETE',
  });
};

// Invoice Items
const addInvoiceItem = async (invoiceId: string, item: any): Promise<Invoice> => {
  console.log(`Adding item to invoice ${invoiceId}`);
  const response = await fetchApi(`/invoices/${invoiceId}/items`, {
    method: 'POST',
    body: JSON.stringify(item),
  });
  return response.data;
};

const updateInvoiceItem = async (invoiceId: string, itemId: string, item: any): Promise<Invoice> => {
  console.log(`Updating item ${itemId} in invoice ${invoiceId}`);
  const response = await fetchApi(`/invoices/${invoiceId}/items/${itemId}`, {
    method: 'PUT',
    body: JSON.stringify(item),
  });
  return response.data;
};

const removeInvoiceItem = async (invoiceId: string, itemId: string): Promise<Invoice> => {
  console.log(`Removing item ${itemId} from invoice ${invoiceId}`);
  const response = await fetchApi(`/invoices/${invoiceId}/items/${itemId}`, {
    method: 'DELETE',
  });
  return response.data;
};

// Payments
const addPayment = async (invoiceId: string, payment: any): Promise<Invoice> => {
  console.log(`Adding payment to invoice ${invoiceId}`);
  const response = await fetchApi(`/invoices/${invoiceId}/payments`, {
    method: 'POST',
    body: JSON.stringify(payment),
  });
  return response.data;
};

const updatePayment = async (invoiceId: string, paymentId: string, payment: any): Promise<Invoice> => {
  console.log(`Updating payment ${paymentId} in invoice ${invoiceId}`);
  const response = await fetchApi(`/invoices/${invoiceId}/payments/${paymentId}`, {
    method: 'PUT',
    body: JSON.stringify(payment),
  });
  return response.data;
};

const removePayment = async (invoiceId: string, paymentId: string): Promise<Invoice> => {
  console.log(`Removing payment ${paymentId} from invoice ${invoiceId}`);
  const response = await fetchApi(`/invoices/${invoiceId}/payments/${paymentId}`, {
    method: 'DELETE',
  });
  return response.data;
};

const getInvoicePayments = async (invoiceId: string): Promise<any[]> => {
  console.log(`Getting payments for invoice ${invoiceId}`);
  const response = await fetchApi(`/invoices/${invoiceId}/payments`);
  return response.data || [];
};

// Statistics
const getInvoiceStats = async (): Promise<any> => {
  console.log("Getting invoice statistics");
  const response = await fetchApi('/invoices/stats');
  return response.data;
};

const getOverdueInvoices = async (): Promise<Invoice[]> => {
  console.log("Getting overdue invoices");
  const response = await fetchApi('/invoices/overdue');
  return response.data || [];
};

const getInvoicesDueSoon = async (daysAhead: number = 7): Promise<Invoice[]> => {
  console.log(`Getting invoices due within ${daysAhead} days`);
  const response = await fetchApi(`/invoices/due-soon?daysAhead=${daysAhead}`);
  return response.data || [];
};

export default {
  getAllInvoices,
  getInvoicesByStatus,
  getInvoicesByClient,
  getInvoice,
  createInvoice,
  updateInvoice,
  markAsSent,
  markAsPaid,
  markAsCancelled,
  archiveInvoice,
  deleteInvoice,
  addInvoiceItem,
  updateInvoiceItem,
  removeInvoiceItem,
  addPayment,
  updatePayment,
  removePayment,
  getInvoicePayments,
  getInvoiceStats,
  getOverdueInvoices,
  getInvoicesDueSoon,
};
