
import fetchApi from './api';
import userDataService from './userDataService';

export interface QuoteItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
}

export interface Quote {
  id: string;
  number: string;
  clientId: string;
  date: string;
  validUntil: string;
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired' | 'archived';
  items: QuoteItem[];
  totalHT?: number;
  totalTTC?: number;
  subtotal?: number;
  tax?: number;
  total?: number;
  notes?: string;
  createdAt: string;
  archived?: boolean;
  enterpriseId: string;
}

export interface CreateQuoteRequest {
  clientId: string;
  date: string;
  validUntil: string;
  number: string;
  status: string;
  items: QuoteItem[];
  totalHT: number;
  totalTTC: number;
  notes?: string;
  enterpriseId?: string;
}

export interface UpdateQuoteRequest {
  clientId?: string;
  date?: string;
  validUntil?: string;
  status?: string;
  items?: QuoteItem[];
  totalHT?: number;
  totalTTC?: number;
  notes?: string;
  archived?: boolean;
}

// Quote service functions
const getAllQuotes = async (): Promise<Quote[]> => {
  // Get the user's enterprise ID from userDataService
  const enterpriseId = userDataService.getEnterpriseId();
  
  console.log("Getting quotes for enterprise:", enterpriseId);
  
  // Make sure we have an enterpriseId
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

const createQuote = async (quote: CreateQuoteRequest): Promise<Quote> => {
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

const updateQuote = async (id: string, quote: UpdateQuoteRequest): Promise<void> => {
  console.log(`Updating quote ${id} with data:`, quote);
  return fetchApi(`/quotes/${id}`, {
    method: 'PUT',
    body: JSON.stringify(quote),
  });
};

const archiveQuote = async (id: string): Promise<void> => {
  console.log(`Archiving quote ${id}`);
  // Update the quote with archived status
  return updateQuote(id, {
    archived: true,
    status: 'archived'
  });
};

const deleteQuote = async (id: string): Promise<void> => {
  return fetchApi(`/quotes/${id}`, {
    method: 'DELETE',
  });
};

export default {
  getAllQuotes,
  getQuote,
  createQuote,
  updateQuote,
  archiveQuote,
  deleteQuote,
};
