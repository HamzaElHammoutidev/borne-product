import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import quoteService from '@/services/quoteService';
import storage from '@/lib/storage';
import { useCallback } from 'react';
import userDataService from '@/services/userDataService';

// Keys for React Query cache
const QUERY_KEYS = {
  all: ['quotes'] as const,
  lists: () => [...QUERY_KEYS.all, 'list'] as const,
  list: (filters: any) => [...QUERY_KEYS.lists(), { filters }] as const,
  details: () => [...QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...QUERY_KEYS.details(), id] as const,
};

// Keys for persistent storage
const STORAGE_KEYS = {
  draftQuote: 'draft_quote',
  editQuote: (id: string) => `edit_quote_${id}`,
  lastViewedQuote: 'last_viewed_quote',
};

/**
 * Types for the quote data - ideally imported from shared types
 */
interface Quote {
  id: string;
  number: string;
  clientId: string;
  date: string;
  validUntil: string;
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';
  items: QuoteItem[];
  subtotal: number;
  tax: number;
  total: number;
  totalHT?: number;
  totalTTC?: number;
  notes?: string;
  terms?: string;
  createdAt: string | Date;
  archived?: boolean;
  enterpriseId: string;
  [key: string]: any;
}

interface QuoteItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate?: number;
  amount?: number;
  [key: string]: any;
}

interface CreateQuoteInput {
  number: string;
  clientId: string;
  date: string;
  validUntil: string;
  status?: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';
  items: QuoteItem[];
  subtotal: number;
  tax: number;
  total: number;
  notes?: string;
  terms?: string;
  enterpriseId?: string;
  [key: string]: any;
}

interface UpdateQuoteInput {
  number?: string;
  clientId?: string;
  date?: string;
  validUntil?: string;
  status?: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';
  items?: QuoteItem[];
  subtotal?: number;
  tax?: number;
  total?: number;
  notes?: string;
  terms?: string;
  [key: string]: any;
}

/**
 * Options interface for useQuotes hook
 */
interface UseQuotesOptions {
  staleTime?: number;
  enterpriseId?: string;
}

/**
 * Custom hook for retrieving and managing quotes using React Query
 */
export const useQuotes = (options: UseQuotesOptions = { staleTime: 1000 * 60 * 5 }) => {
  const queryClient = useQueryClient();
  
  // Get all quotes - only loads when component using this query mounts
  const quotesQuery = useQuery({
    queryKey: options.enterpriseId ? [...QUERY_KEYS.lists(), options.enterpriseId] : QUERY_KEYS.lists(),
    queryFn: async () => {
      try {
        let quotes: Quote[];
        
        if (options.enterpriseId) {
          // For superadmin users with specific enterprise selection
          quotes = await quoteService.getQuotesByEnterprise(options.enterpriseId);
        } else {
          // Check if we have a valid enterpriseId before calling the service
          const hasValidEnterpriseId = userDataService.hasValidEnterpriseId();
          
          if (!hasValidEnterpriseId) {
            console.warn('No valid enterpriseId available, using empty quotes array');
            return [];
          }
          
          quotes = await quoteService.getAllQuotes();
        }
        
        // Cache the result in localStorage for offline access
        const cacheKey = options.enterpriseId ? `cached_quotes_${options.enterpriseId}` : 'cached_quotes';
        storage.setItem(cacheKey, quotes, { 
          encrypt: true, 
          expiry: 1000 * 60 * 60 * 24 // 24 hours
        });
        
        return quotes;
      } catch (error) {
        console.error('Error fetching quotes:', error);
        
        // Try to get from cache in case of error
        const cacheKey = options.enterpriseId ? `cached_quotes_${options.enterpriseId}` : 'cached_quotes';
        const cachedQuotes = storage.getItem<Quote[]>(cacheKey, { encrypt: true });
        if (cachedQuotes) {
          console.log('Using cached quotes due to fetch error');
          return cachedQuotes;
        }
        
        // Return empty array as fallback
        return [];
      }
    },
    staleTime: options.staleTime,
    // Enable query if we have enterpriseId (for superadmin) or valid enterpriseId (for regular users)
    enabled: options.enterpriseId ? true : userDataService.hasValidEnterpriseId()
  });

  // Get a single quote by ID
  const useQuote = (id: string) => {
    return useQuery({
      queryKey: QUERY_KEYS.detail(id),
      queryFn: async () => {
        try {
          const quote = await quoteService.getQuote(id);
          
          // Cache this individual quote for offline access
          if (quote) {
            storage.setItem(`quote_${id}`, quote, { 
              encrypt: true,
              expiry: 1000 * 60 * 60 * 24 // 24 hours
            });
          }
          
          return quote;
        } catch (error) {
          console.error(`Error fetching quote ${id}:`, error);
          
          // Try to get from cache in case of error
          const cachedQuote = storage.getItem<Quote>(`quote_${id}`, { encrypt: true });
          if (cachedQuote) {
            console.log(`Using cached quote ${id} due to fetch error`);
            return cachedQuote;
          }
          
          throw error;
        }
      },
      // Don't refetch this quote too often
      staleTime: 1000 * 60 * 5 // 5 minutes
    });
  };

  // Create quote mutation
  const createQuoteMutation = useMutation({
    mutationFn: (quote: CreateQuoteInput) => {
      return quoteService.createQuote(quote);
    },
    onSuccess: (newQuote) => {
      // Update the quotes cache with the new quote
      queryClient.setQueryData<Quote[]>(QUERY_KEYS.lists(), (old = []) => {
        return [...old, newQuote];
      });
      
      // Remove draft from storage
      storage.removeItem(STORAGE_KEYS.draftQuote);
      
      toast.success('Devis créé', {
        description: `Le devis ${newQuote.number} a été créé avec succès.`
      });
      
      // Invalidate the quotes list query to refetch in the background
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
    },
    onError: (error) => {
      console.error('Error creating quote:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de créer le devis.'
      });
    }
  });

  // Update quote mutation
  const updateQuoteMutation = useMutation({
    mutationFn: ({ id, quote }: { id: string; quote: UpdateQuoteInput }) => {
      return quoteService.updateQuote(id, quote);
    },
    onSuccess: (updatedQuote, { id }) => {
      // Update the quote in the query cache
      queryClient.setQueryData(QUERY_KEYS.detail(id), updatedQuote);
      
      // Update the quote in the list cache
      queryClient.setQueryData<Quote[]>(QUERY_KEYS.lists(), (old = []) => {
        return old.map(item => item.id === id ? updatedQuote : item);
      });
      
      // Remove edit draft from storage
      storage.removeItem(STORAGE_KEYS.editQuote(id));
      
      toast.success('Devis mis à jour', {
        description: `Le devis ${updatedQuote.number || updatedQuote.quoteNumber || id} a été mis à jour avec succès.`
      });
      
      // Invalidate related queries to refetch in the background
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
    },
    onError: (error) => {
      console.error('Error updating quote:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de mettre à jour le devis.'
      });
    }
  });

  // Delete quote mutation
  const deleteQuoteMutation = useMutation({
    mutationFn: (id: string) => {
      return quoteService.deleteQuote(id);
    },
    onSuccess: (_, id) => {
      // Remove the quote from the query cache
      queryClient.setQueryData<Quote[]>(QUERY_KEYS.lists(), (old = []) => {
        return old.filter(item => item.id !== id);
      });
      
      // Remove related data from storage
      storage.removeItem(`quote_${id}`);
      storage.removeItem(STORAGE_KEYS.editQuote(id));
      
      toast.success('Devis supprimé', {
        description: 'Le devis a été supprimé avec succès.'
      });
      
      // Invalidate the quotes list query to refetch in the background
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
    },
    onError: (error) => {
      console.error('Error deleting quote:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de supprimer le devis.'
      });
    }
  });

  // Convert quote to invoice mutation
  const convertToInvoiceMutation = useMutation({
    mutationFn: (quoteId: string) => {
      return quoteService.convertToInvoice(quoteId);
    },
    onSuccess: (newInvoice, quoteId) => {
      // Update the quote status in the cache
      queryClient.setQueryData<Quote[]>(QUERY_KEYS.lists(), (old = []) => {
        return old.map(item => {
          if (item.id === quoteId) {
            return { ...item, status: 'accepted' as const };
          }
          return item;
        });
      });
      
      toast.success('Facture créée', {
        description: `La facture a été créée à partir du devis ${quoteId}.`
      });
      
      // Invalidate quotes and invoices queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
    },
    onError: (error) => {
      console.error('Error converting quote to invoice:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de convertir le devis en facture.'
      });
    }
  });

  // For saving draft quotes (won't be sent to server)
  const saveDraftQuote = useCallback((quote: Partial<CreateQuoteInput>) => {
    storage.setItem(STORAGE_KEYS.draftQuote, quote, { 
      storageType: 'local',
      expiry: 1000 * 60 * 60 * 24 * 7 // 7 days
    });
  }, []);

  // For retrieving draft quotes
  const getDraftQuote = useCallback(() => {
    return storage.getItem<Partial<CreateQuoteInput>>(STORAGE_KEYS.draftQuote);
  }, []);

  // For clearing draft quotes
  const clearDraftQuote = useCallback(() => {
    storage.removeItem(STORAGE_KEYS.draftQuote);
  }, []);

  // For saving in-progress edits
  const saveQuoteEdit = useCallback((id: string, quote: Partial<UpdateQuoteInput>) => {
    storage.setItem(STORAGE_KEYS.editQuote(id), quote, { 
      storageType: 'local',
      expiry: 1000 * 60 * 60 * 24 * 7 // 7 days
    });
  }, []);

  // For retrieving in-progress edits
  const getQuoteEdit = useCallback((id: string) => {
    return storage.getItem<Partial<UpdateQuoteInput>>(STORAGE_KEYS.editQuote(id));
  }, []);

  // For clearing in-progress edits
  const clearQuoteEdit = useCallback((id: string) => {
    storage.removeItem(STORAGE_KEYS.editQuote(id));
  }, []);

  return {
    // Queries
    quotesQuery,
    useQuote,
    
    // Mutations
    createQuote: createQuoteMutation.mutate,
    updateQuote: updateQuoteMutation.mutate,
    deleteQuote: deleteQuoteMutation.mutate,
    convertToInvoice: convertToInvoiceMutation.mutate,
    
    // Additional mutation states for UI feedback
    isCreating: createQuoteMutation.isPending,
    isUpdating: updateQuoteMutation.isPending,
    isDeleting: deleteQuoteMutation.isPending,
    isConverting: convertToInvoiceMutation.isPending,
    
    // Draft management
    saveDraftQuote,
    getDraftQuote,
    clearDraftQuote,
    
    // Edit management
    saveQuoteEdit,
    getQuoteEdit,
    clearQuoteEdit,
  };
};
