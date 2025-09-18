import { v4 as uuidv4 } from 'uuid';
import { Quote, CreateQuoteInput, UpdateQuoteInput } from '../../types/shared';
import { mockQuotes } from '../mockData/quotes';
import { mockClients } from '../mockData/clients';
import userDataService from '../userDataService';

// Clone the quotes array to avoid mutating the original
let quotes = [...mockQuotes];

// Get all quotes
const getAllQuotes = async (): Promise<Quote[]> => {
  // Get the user role and enterprise ID
  const userRole = userDataService.getUserRole();
  const enterpriseId = userDataService.getEnterpriseId();
  
  console.log("Getting quotes with mock data - Role:", userRole, "Enterprise:", enterpriseId);
  
  // Superadmin can see all quotes without filtering by enterprise
  if (userRole === 'superadmin') {
    return [...quotes];
  }
  
  // Regular users and admins need an enterpriseId
  if (!enterpriseId) {
    console.error("No enterpriseId available when fetching quotes!");
    return [];
  }
  
  // Filter quotes by enterprise ID
  return quotes.filter(quote => quote.enterpriseId === enterpriseId);
};

// Get a quote by ID
const getQuote = async (id: string): Promise<Quote> => {
  const enterpriseId = userDataService.getEnterpriseId();
  const userRole = userDataService.getUserRole();
  
  const quote = quotes.find(q => q.id === id);
  
  if (!quote) {
    throw new Error(`Quote with ID ${id} not found`);
  }
  
  // Check enterprise ID for security if not superadmin
  if (userRole !== 'superadmin' && enterpriseId && quote.enterpriseId !== enterpriseId) {
    throw new Error('You do not have permission to access this quote');
  }
  
  // Add client details if not already present
  if (quote.clientId && !quote.client) {
    const client = mockClients.find(c => c.id === quote.clientId);
    if (client) {
      quote.client = client;
    }
  }
  
  return { ...quote };
};

// Create a new quote
const createQuote = async (quoteData: CreateQuoteInput): Promise<Quote> => {
  const enterpriseId = userDataService.getEnterpriseId();
  
  if (!enterpriseId) {
    throw new Error("No enterprise ID available for the current user");
  }
  
  const newQuote: Quote = {
    id: `quo-${uuidv4().substring(0, 8)}`,
    ...quoteData,
    enterpriseId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  // Add client details
  const client = mockClients.find(c => c.id === newQuote.clientId);
  if (client) {
    newQuote.client = client;
  }
  
  quotes.push(newQuote);
  return { ...newQuote };
};

// Update a quote
const updateQuote = async (id: string, quoteData: UpdateQuoteInput): Promise<void> => {
  const enterpriseId = userDataService.getEnterpriseId();
  const userRole = userDataService.getUserRole();
  
  const quoteIndex = quotes.findIndex(q => q.id === id);
  
  if (quoteIndex === -1) {
    throw new Error(`Quote with ID ${id} not found`);
  }
  
  const quote = quotes[quoteIndex];
  
  // Check enterprise ID for security if not superadmin
  if (userRole !== 'superadmin' && enterpriseId && quote.enterpriseId !== enterpriseId) {
    throw new Error('You do not have permission to update this quote');
  }
  
  const updatedQuote: Quote = {
    ...quote,
    ...quoteData,
    updatedAt: new Date().toISOString(),
  };
  
  // Update client details if clientId changed
  if (quoteData.clientId && quoteData.clientId !== quote.clientId) {
    const client = mockClients.find(c => c.id === quoteData.clientId);
    if (client) {
      updatedQuote.client = client;
    }
  }
  
  quotes[quoteIndex] = updatedQuote;
};

// Archive a quote
const archiveQuote = async (id: string): Promise<void> => {
  const enterpriseId = userDataService.getEnterpriseId();
  const userRole = userDataService.getUserRole();
  
  const quoteIndex = quotes.findIndex(q => q.id === id);
  
  if (quoteIndex === -1) {
    throw new Error(`Quote with ID ${id} not found`);
  }
  
  const quote = quotes[quoteIndex];
  
  // Check enterprise ID for security if not superadmin
  if (userRole !== 'superadmin' && enterpriseId && quote.enterpriseId !== enterpriseId) {
    throw new Error('You do not have permission to archive this quote');
  }
  
  quotes[quoteIndex] = {
    ...quote,
    status: 'archived',
    archived: true,
    updatedAt: new Date().toISOString(),
  };
};

// Delete a quote
const deleteQuote = async (id: string): Promise<void> => {
  const enterpriseId = userDataService.getEnterpriseId();
  const userRole = userDataService.getUserRole();
  
  const quoteIndex = quotes.findIndex(q => q.id === id);
  
  if (quoteIndex === -1) {
    throw new Error(`Quote with ID ${id} not found`);
  }
  
  const quote = quotes[quoteIndex];
  
  // Check enterprise ID for security if not superadmin
  if (userRole !== 'superadmin' && enterpriseId && quote.enterpriseId !== enterpriseId) {
    throw new Error('You do not have permission to delete this quote');
  }
  
  quotes.splice(quoteIndex, 1);
};

// Accept a quote
const acceptQuote = async (id: string): Promise<void> => {
  const enterpriseId = userDataService.getEnterpriseId();
  const userRole = userDataService.getUserRole();
  
  const quoteIndex = quotes.findIndex(q => q.id === id);
  
  if (quoteIndex === -1) {
    throw new Error(`Quote with ID ${id} not found`);
  }
  
  const quote = quotes[quoteIndex];
  
  // Check enterprise ID for security if not superadmin
  if (userRole !== 'superadmin' && enterpriseId && quote.enterpriseId !== enterpriseId) {
    throw new Error('You do not have permission to update this quote');
  }
  
  quotes[quoteIndex] = {
    ...quote,
    status: 'accepted',
    updatedAt: new Date().toISOString(),
  };
};

// Reject a quote
const rejectQuote = async (id: string): Promise<void> => {
  const enterpriseId = userDataService.getEnterpriseId();
  const userRole = userDataService.getUserRole();
  
  const quoteIndex = quotes.findIndex(q => q.id === id);
  
  if (quoteIndex === -1) {
    throw new Error(`Quote with ID ${id} not found`);
  }
  
  const quote = quotes[quoteIndex];
  
  // Check enterprise ID for security if not superadmin
  if (userRole !== 'superadmin' && enterpriseId && quote.enterpriseId !== enterpriseId) {
    throw new Error('You do not have permission to update this quote');
  }
  
  quotes[quoteIndex] = {
    ...quote,
    status: 'rejected',
    updatedAt: new Date().toISOString(),
  };
};

export default {
  getAllQuotes,
  getQuote,
  createQuote,
  updateQuote,
  archiveQuote,
  deleteQuote,
  acceptQuote,
  rejectQuote,
}; 