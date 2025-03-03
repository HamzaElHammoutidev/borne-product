
import axios from 'axios';

const API_URL = 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Auth API
export const authAPI = {
  register: (email: string, password: string, name: string) => 
    api.post('/auth/register', { email, password, name }),
  
  login: (email: string, password: string) => 
    api.post('/auth/login', { email, password }),
};

// Client API
export const clientAPI = {
  getClients: (userId: string) => 
    api.get('/clients', { params: { userId } }),
  
  addClient: (clientData: any) => 
    api.post('/clients', clientData),
  
  updateClient: (id: string, clientData: any) => 
    api.put(`/clients/${id}`, clientData),
};

// Quote API
export const quoteAPI = {
  getQuotes: (userId: string) => 
    api.get('/quotes', { params: { userId } }),
  
  addQuote: (quoteData: any) => 
    api.post('/quotes', quoteData),
  
  updateQuote: (id: string, quoteData: any) => 
    api.put(`/quotes/${id}`, quoteData),
  
  deleteQuote: (id: string) => 
    api.delete(`/quotes/${id}`),
};

// Invoice API
export const invoiceAPI = {
  getInvoices: (userId: string) => 
    api.get('/invoices', { params: { userId } }),
  
  addInvoice: (invoiceData: any) => 
    api.post('/invoices', invoiceData),
  
  updateInvoice: (id: string, invoiceData: any) => 
    api.put(`/invoices/${id}`, invoiceData),
  
  deleteInvoice: (id: string) => 
    api.delete(`/invoices/${id}`),
};

// Numbering API
export const numberingAPI = {
  getSettings: (userId: string) => 
    api.get('/numbering-settings', { params: { userId } }),
  
  updateSettings: (settingsData: any) => 
    api.put('/numbering-settings', settingsData),
};

// Business API
export const businessAPI = {
  getBusiness: (userId: string) => 
    api.get('/business', { params: { userId } }),
  
  updateBusiness: (businessData: any) => 
    api.post('/business', businessData),
};

export default api;
