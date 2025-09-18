import fetchApi from './api';
import userDataService from './userDataService';
import { Quote, QuoteItem, CreateQuoteInput, UpdateQuoteInput } from '@/shared/types/shared';

// Quote service functions
const getAllQuotes = async (): Promise<Quote[]> => {
  // Get the user role and enterprise ID
  const userRole = userDataService.getUserRole();
  const enterpriseId = userDataService.getEnterpriseId();
  
  console.log("Getting quotes - Role:", userRole, "Enterprise:", enterpriseId);
  
  // Superadmin can see all quotes without filtering by enterprise
  if (userRole === 'superadmin') {
    console.log("Superadmin fetching all quotes");
    return fetchApi('/quotes');
  }
  
  // Make sure regular users and admins have an enterpriseId
  if (!enterpriseId) {
    console.error("CRITICAL: No enterpriseId available when fetching quotes!");
    userDataService.reloadFromStorage();
    const reloadedEnterpriseId = userDataService.getEnterpriseId();
    
    if (reloadedEnterpriseId) {
      console.log("Successfully recovered enterpriseId:", reloadedEnterpriseId);
      return fetchApi(`/quotes?enterpriseId=${reloadedEnterpriseId}`);
    } else {
      console.error("Failed to recover enterpriseId, returning empty quotes array");
      return []; // Return empty array instead of all quotes for security
    }
  }
  
  // If we have an enterprise ID, filter quotes by it
  return fetchApi(`/quotes?enterpriseId=${enterpriseId}`);
};

const getQuotesByEnterprise = async (enterpriseId: string): Promise<Quote[]> => {
  console.log("Getting quotes for enterprise:", enterpriseId);
  return fetchApi(`/quotes?enterpriseId=${enterpriseId}`);
};

const getQuote = async (id: string): Promise<Quote> => {
  // Add enterpriseId to request for security
  const enterpriseId = userDataService.getEnterpriseId();
  
  if (enterpriseId) {
    console.log(`Getting quote ${id} with enterpriseId filter:`, enterpriseId);
    return fetchApi(`/quotes/${id}?enterpriseId=${enterpriseId}`);
  }
  
  console.log(`Getting quote ${id} without enterpriseId filter`);
  return fetchApi(`/quotes/${id}`);
};

const createQuote = async (quote: CreateQuoteInput): Promise<Quote> => {
  // Get the user's enterprise ID from userDataService
  const enterpriseId = userDataService.getEnterpriseId();
  
  if (!enterpriseId) {
    throw new Error("No enterprise ID available for the current user");
  }
  
  // Ensure the quote is associated with the user's enterprise
  const quoteWithEnterprise = {
    ...quote,
    enterpriseId
  };
  
  console.log("Creating quote with number:", quote.number, "for enterprise:", enterpriseId);
  return fetchApi('/quotes', {
    method: 'POST',
    body: JSON.stringify(quoteWithEnterprise),
  });
};

const updateQuote = async (id: string, quote: UpdateQuoteInput): Promise<void> => {
  console.log(`Updating quote ${id} with data:`, quote);
  return fetchApi(`/quotes/${id}`, {
    method: 'PUT',
    body: JSON.stringify(quote),
  });
};

const archiveQuote = async (id: string): Promise<void> => {
  console.log(`Archiving quote ${id}`);
  // Call the dedicated archive endpoint
  return fetchApi(`/quotes/${id}/archive`, {
    method: 'PUT'
  });
};

const deleteQuote = async (id: string): Promise<void> => {
  return fetchApi(`/quotes/${id}`, {
    method: 'DELETE',
  });
};

const convertToInvoice = async (quoteId: string): Promise<any> => {
  console.log(`Converting quote ${quoteId} to invoice`);
  return fetchApi(`/quotes/${quoteId}/convert-to-invoice`, {
    method: 'POST',
  });
};

export default {
  getAllQuotes,
  getQuotesByEnterprise,
  getQuote,
  createQuote,
  updateQuote,
  archiveQuote,
  deleteQuote,
  convertToInvoice,
};