import { v4 as uuidv4 } from 'uuid';
import { Invoice, CreateInvoiceInput, UpdateInvoiceInput } from '../../types/shared';
import { mockInvoices } from '../mockData/invoices';
import { mockClients } from '../mockData/clients';
import userDataService from '../userDataService';

// Clone the invoices array to avoid mutating the original
let invoices = [...mockInvoices];

// Get all invoices
const getAllInvoices = async (): Promise<Invoice[]> => {
  // Get the user role and enterprise ID
  const userRole = userDataService.getUserRole();
  const enterpriseId = userDataService.getEnterpriseId();
  
  console.log("Getting invoices with mock data - Role:", userRole, "Enterprise:", enterpriseId);
  
  // Superadmin can see all invoices without filtering by enterprise
  if (userRole === 'superadmin') {
    return [...invoices];
  }
  
  // Regular users and admins need an enterpriseId
  if (!enterpriseId) {
    console.error("No enterpriseId available when fetching invoices!");
    return [];
  }
  
  // Filter invoices by enterprise ID
  return invoices.filter(invoice => invoice.enterpriseId === enterpriseId);
};

// Get an invoice by ID
const getInvoice = async (id: string): Promise<Invoice> => {
  const enterpriseId = userDataService.getEnterpriseId();
  const userRole = userDataService.getUserRole();
  
  const invoice = invoices.find(inv => inv.id === id);
  
  if (!invoice) {
    throw new Error(`Invoice with ID ${id} not found`);
  }
  
  // Check enterprise ID for security if not superadmin
  if (userRole !== 'superadmin' && enterpriseId && invoice.enterpriseId !== enterpriseId) {
    throw new Error('You do not have permission to access this invoice');
  }
  
  // Add client details if not already present
  if (invoice.clientId && !invoice.client) {
    const client = mockClients.find(c => c.id === invoice.clientId);
    if (client) {
      invoice.client = client;
    }
  }
  
  return { ...invoice };
};

// Create a new invoice
const createInvoice = async (invoiceData: CreateInvoiceInput): Promise<Invoice> => {
  const enterpriseId = userDataService.getEnterpriseId();
  
  if (!enterpriseId) {
    throw new Error("No enterprise ID available for the current user");
  }
  
  const newInvoice: Invoice = {
    id: `inv-${uuidv4().substring(0, 8)}`,
    ...invoiceData,
    enterpriseId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  // Add client details
  const client = mockClients.find(c => c.id === newInvoice.clientId);
  if (client) {
    newInvoice.client = client;
  }
  
  invoices.push(newInvoice);
  return { ...newInvoice };
};

// Update an invoice
const updateInvoice = async (id: string, invoiceData: UpdateInvoiceInput): Promise<void> => {
  const enterpriseId = userDataService.getEnterpriseId();
  const userRole = userDataService.getUserRole();
  
  const invoiceIndex = invoices.findIndex(inv => inv.id === id);
  
  if (invoiceIndex === -1) {
    throw new Error(`Invoice with ID ${id} not found`);
  }
  
  const invoice = invoices[invoiceIndex];
  
  // Check enterprise ID for security if not superadmin
  if (userRole !== 'superadmin' && enterpriseId && invoice.enterpriseId !== enterpriseId) {
    throw new Error('You do not have permission to update this invoice');
  }
  
  const updatedInvoice: Invoice = {
    ...invoice,
    ...invoiceData,
    updatedAt: new Date().toISOString(),
  };
  
  // Update client details if clientId changed
  if (invoiceData.clientId && invoiceData.clientId !== invoice.clientId) {
    const client = mockClients.find(c => c.id === invoiceData.clientId);
    if (client) {
      updatedInvoice.client = client;
    }
  }
  
  invoices[invoiceIndex] = updatedInvoice;
};

// Archive an invoice
const archiveInvoice = async (id: string): Promise<void> => {
  const enterpriseId = userDataService.getEnterpriseId();
  const userRole = userDataService.getUserRole();
  
  const invoiceIndex = invoices.findIndex(inv => inv.id === id);
  
  if (invoiceIndex === -1) {
    throw new Error(`Invoice with ID ${id} not found`);
  }
  
  const invoice = invoices[invoiceIndex];
  
  // Check enterprise ID for security if not superadmin
  if (userRole !== 'superadmin' && enterpriseId && invoice.enterpriseId !== enterpriseId) {
    throw new Error('You do not have permission to archive this invoice');
  }
  
  invoices[invoiceIndex] = {
    ...invoice,
    status: 'archived',
    archived: true,
    updatedAt: new Date().toISOString(),
  };
};

// Delete an invoice
const deleteInvoice = async (id: string): Promise<void> => {
  const enterpriseId = userDataService.getEnterpriseId();
  const userRole = userDataService.getUserRole();
  
  const invoiceIndex = invoices.findIndex(inv => inv.id === id);
  
  if (invoiceIndex === -1) {
    throw new Error(`Invoice with ID ${id} not found`);
  }
  
  const invoice = invoices[invoiceIndex];
  
  // Check enterprise ID for security if not superadmin
  if (userRole !== 'superadmin' && enterpriseId && invoice.enterpriseId !== enterpriseId) {
    throw new Error('You do not have permission to delete this invoice');
  }
  
  invoices.splice(invoiceIndex, 1);
};

export default {
  getAllInvoices,
  getInvoice,
  createInvoice,
  updateInvoice,
  archiveInvoice,
  deleteInvoice,
}; 