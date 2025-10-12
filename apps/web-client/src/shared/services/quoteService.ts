import fetchApi from './api';
import userDataService from './userDataService';
import { Quote, CreateQuoteInput, UpdateQuoteInput } from '@/shared/types/shared';

/**
 * Quote Service - Real API Integration
 * 
 * This service provides complete integration with the backend API
 * for all quote operations.
 */

// Get all quotes (for current user/enterprise)
const getAllQuotes = async (): Promise<Quote[]> => {
  try {
    const userRole = userDataService.getUserRole();
    const enterpriseId = userDataService.getEnterpriseId();
    
    console.log("API getAllQuotes - Role:", userRole, "Enterprise:", enterpriseId);
    
    // Make API call
    const response = await fetchApi('/quotes');
    
    // Handle array or object response
    if (Array.isArray(response)) {
      return response;
    }
    
    // Handle paginated response
    if (response && response.data && Array.isArray(response.data)) {
      return response.data;
    }
    
    // Handle wrapper response
    if (response && response.quotes && Array.isArray(response.quotes)) {
      return response.quotes;
    }
    
    console.warn("Unexpected response format:", response);
    return [];
  } catch (error) {
    console.error("Error fetching quotes:", error);
    throw error;
  }
};

// Get quotes by enterprise (for superadmin)
const getQuotesByEnterprise = async (enterpriseId: string): Promise<Quote[]> => {
  try {
    console.log("API getQuotesByEnterprise for:", enterpriseId);
    
    const response = await fetchApi(`/quotes?enterpriseId=${enterpriseId}`);
    
    // Handle array or object response
    if (Array.isArray(response)) {
      return response;
    }
    
    if (response && response.data && Array.isArray(response.data)) {
      return response.data;
    }
    
    if (response && response.quotes && Array.isArray(response.quotes)) {
      return response.quotes;
    }
    
    return [];
  } catch (error) {
    console.error("Error fetching quotes by enterprise:", error);
    throw error;
  }
};

// Get single quote by ID
const getQuote = async (id: string): Promise<Quote> => {
  try {
    console.log(`API getQuote ${id}`);
    
    const response = await fetchApi(`/quotes/${id}`);
    
    // Handle direct quote response
    if (response && response.id) {
      return response;
    }
    
    // Handle wrapped response
    if (response && response.data && response.data.id) {
      return response.data;
    }
    
    if (response && response.quote && response.quote.id) {
      return response.quote;
    }
    
    throw new Error(`Quote ${id} not found`);
  } catch (error) {
    console.error(`Error fetching quote ${id}:`, error);
    throw error;
  }
};

// Create a new quote
const createQuote = async (quote: CreateQuoteInput): Promise<Quote> => {
  try {
    console.log("API createQuote:", quote);
    
    const enterpriseId = userDataService.getEnterpriseId();
    
    if (!enterpriseId) {
      throw new Error("No enterprise ID available for the current user");
    }
    
    // Prepare the payload
    const payload = {
      ...quote,
      enterpriseId,
    };
    
    const response = await fetchApi('/quotes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    
    console.log("API createQuote response:", response);
    
    // Handle direct quote response
    if (response && response.id) {
      return response;
    }
    
    // Handle wrapped response
    if (response && response.data && response.data.id) {
      return response.data;
    }
    
    if (response && response.quote && response.quote.id) {
      return response.quote;
    }
    
    throw new Error("Failed to create quote - invalid response format");
  } catch (error) {
    console.error("Error creating quote:", error);
    throw error;
  }
};

// Update an existing quote
const updateQuote = async (id: string, quote: UpdateQuoteInput): Promise<Quote> => {
  try {
    console.log(`API updateQuote ${id}:`, quote);
    
    const response = await fetchApi(`/quotes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(quote),
    });
    
    // Handle direct quote response
    if (response && response.id) {
      return response;
    }
    
    // Handle wrapped response
    if (response && response.data && response.data.id) {
      return response.data;
    }
    
    if (response && response.quote && response.quote.id) {
      return response.quote;
    }
    
    throw new Error("Failed to update quote - invalid response format");
  } catch (error) {
    console.error(`Error updating quote ${id}:`, error);
    throw error;
  }
};

// Archive a quote
const archiveQuote = async (id: string): Promise<Quote> => {
  try {
    console.log(`API archiveQuote ${id}`);
    
    const response = await fetchApi(`/quotes/${id}/archive`, {
      method: 'PUT',
    });
    
    // Handle response
    if (response && response.id) {
      return response;
    }
    
    if (response && response.data && response.data.id) {
      return response.data;
    }
    
    throw new Error("Failed to archive quote - invalid response format");
  } catch (error) {
    console.error(`Error archiving quote ${id}:`, error);
    throw error;
  }
};

// Unarchive a quote
const unarchiveQuote = async (id: string): Promise<Quote> => {
  try {
    console.log(`API unarchiveQuote ${id}`);
    
    const response = await fetchApi(`/quotes/${id}/unarchive`, {
      method: 'PUT',
    });
    
    // Handle response
    if (response && response.id) {
      return response;
    }
    
    if (response && response.data && response.data.id) {
      return response.data;
    }
    
    throw new Error("Failed to unarchive quote - invalid response format");
  } catch (error) {
    console.error(`Error unarchiving quote ${id}:`, error);
    throw error;
  }
};

// Delete a quote
const deleteQuote = async (id: string): Promise<void> => {
  try {
    console.log(`API deleteQuote ${id}`);
    
    await fetchApi(`/quotes/${id}`, {
      method: 'DELETE',
    });
  } catch (error) {
    console.error(`Error deleting quote ${id}:`, error);
    throw error;
  }
};

// Convert quote to invoice
const convertToInvoice = async (quoteId: string): Promise<any> => {
  try {
    console.log(`API convertToInvoice for quote ${quoteId}`);
    
    const response = await fetchApi(`/quotes/${quoteId}/convert`, {
      method: 'POST',
    });
    
    // Handle direct invoice response
    if (response && response.id) {
      return response;
    }
    
    // Handle wrapped response
    if (response && response.data) {
      return response.data;
    }
    
    if (response && response.invoice) {
      return response.invoice;
    }
    
    return response;
  } catch (error) {
    console.error(`Error converting quote ${quoteId} to invoice:`, error);
    throw error;
  }
};

export default {
  getAllQuotes,
  getQuotesByEnterprise,
  getQuote,
  createQuote,
  updateQuote,
  archiveQuote,
  unarchiveQuote,
  deleteQuote,
  convertToInvoice,
};
