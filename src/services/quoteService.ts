
import fetchApi from './api';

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
  totalHT: number;
  totalTTC: number;
  notes?: string;
  createdAt: string;
  archived?: boolean;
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
  return fetchApi('/quotes');
};

const getQuote = async (id: string): Promise<Quote> => {
  return fetchApi(`/quotes/${id}`);
};

const createQuote = async (quote: CreateQuoteRequest): Promise<Quote> => {
  console.log("Creating quote with number:", quote.number);
  return fetchApi('/quotes', {
    method: 'POST',
    body: JSON.stringify(quote),
  });
};

const updateQuote = async (id: string, quote: UpdateQuoteRequest): Promise<void> => {
  return fetchApi(`/quotes/${id}`, {
    method: 'PUT',
    body: JSON.stringify(quote),
  });
};

const archiveQuote = async (id: string): Promise<void> => {
  return updateQuote(id, { archived: true, status: 'archived' });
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
