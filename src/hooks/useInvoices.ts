import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import invoiceService from '@/services/invoiceService';
import storage from '@/lib/storage';
import { Invoice, InvoiceItem, CreateInvoiceInput, UpdateInvoiceInput } from '@/types/shared';
import { useCallback, useEffect } from 'react';
import userDataService from '@/services/userDataService';

// Keys for React Query cache
const QUERY_KEYS = {
  all: ['invoices'] as const,
  lists: () => [...QUERY_KEYS.all, 'list'] as const,
  list: (filters: any) => [...QUERY_KEYS.lists(), { filters }] as const,
  details: () => [...QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...QUERY_KEYS.details(), id] as const,
};

// Keys for persistent storage
const STORAGE_KEYS = {
  draftInvoice: 'draft_invoice',
  editInvoice: (id: string) => `edit_invoice_${id}`,
  lastViewedInvoice: 'last_viewed_invoice',
};

/**
 * Custom hook for retrieving and managing invoices using React Query
 */
export const useInvoices = (options = { staleTime: 1000 * 60 * 5 }) => {
  const queryClient = useQueryClient();
  
  // Get all invoices - only loads when component using this query mounts
  const invoicesQuery = useQuery({
    queryKey: QUERY_KEYS.lists(),
    queryFn: async () => {
      try {
        // Check if we have a valid enterpriseId before calling the service
        const hasValidEnterpriseId = userDataService.hasValidEnterpriseId();
        
        if (!hasValidEnterpriseId) {
          console.warn('No valid enterpriseId available, using empty invoices array');
          return [];
        }
        
        const invoices = await invoiceService.getAllInvoices();
        
        // Cache the result in localStorage for offline access (encrypted)
        storage.setItem('cached_invoices', invoices, { 
          encrypt: true, 
          expiry: 1000 * 60 * 60 * 24 // 24 hours
        });
        
        return invoices;
      } catch (error) {
        console.error('Error fetching invoices:', error);
        
        // Try to get from cache in case of error
        const cachedInvoices = storage.getItem<Invoice[]>('cached_invoices', { encrypt: true });
        if (cachedInvoices) {
          console.log('Using cached invoices due to fetch error');
          return cachedInvoices;
        }
        
        // Return empty array as fallback
        return [];
      }
    },
    staleTime: options.staleTime,
    // Don't refetch if there's no valid enterpriseId
    enabled: userDataService.hasValidEnterpriseId()
  });

  // Get a single invoice by ID
  const useInvoice = (id: string) => {
    return useQuery({
      queryKey: QUERY_KEYS.detail(id),
      queryFn: async () => {
        try {
          const invoice = await invoiceService.getInvoice(id);
          
          // Cache this individual invoice for offline access
          if (invoice) {
            storage.setItem(`invoice_${id}`, invoice, { 
              encrypt: true,
              expiry: 1000 * 60 * 60 * 24 // 24 hours
            });
          }
          
          return invoice;
        } catch (error) {
          console.error(`Error fetching invoice ${id}:`, error);
          
          // Try to get from cache in case of error
          const cachedInvoice = storage.getItem<Invoice>(`invoice_${id}`, { encrypt: true });
          if (cachedInvoice) {
            console.log(`Using cached invoice ${id} due to fetch error`);
            return cachedInvoice;
          }
          
          throw error;
        }
      },
      // Don't refetch this invoice too often
      staleTime: 1000 * 60 * 5 // 5 minutes
    });
  };

  // Create invoice mutation
  const createInvoiceMutation = useMutation({
    mutationFn: (invoice: CreateInvoiceInput) => {
      return invoiceService.createInvoice(invoice);
    },
    onSuccess: (newInvoice) => {
      // Update the invoices cache with the new invoice
      queryClient.setQueryData<Invoice[]>(QUERY_KEYS.lists(), (old = []) => {
        return [...old, newInvoice];
      });
      
      // Remove draft from storage
      storage.removeItem(STORAGE_KEYS.draftInvoice);
      
      toast.success('Facture créée', {
        description: `La facture ${newInvoice.number} a été créée avec succès.`
      });
      
      // Invalidate the invoices list query to refetch in the background
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
    },
    onError: (error) => {
      console.error('Error creating invoice:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de créer la facture.'
      });
    }
  });

  // Update invoice mutation
  const updateInvoiceMutation = useMutation({
    mutationFn: ({ id, invoice }: { id: string; invoice: UpdateInvoiceInput }) => {
      return invoiceService.updateInvoice(id, invoice);
    },
    onSuccess: (_, { id, invoice }) => {
      // Update the invoice in the query cache
      queryClient.setQueryData<Invoice>(QUERY_KEYS.detail(id), (old) => {
        return old ? { ...old, ...invoice } : undefined;
      });
      
      // Update the invoice in the list cache
      queryClient.setQueryData<Invoice[]>(QUERY_KEYS.lists(), (old = []) => {
        return old.map(item => item.id === id ? { ...item, ...invoice } as Invoice : item);
      });
      
      // Remove draft edit from storage
      storage.removeItem(STORAGE_KEYS.editInvoice(id));
      
      toast.success('Facture mise à jour', {
        description: 'La facture a été mise à jour avec succès.'
      });
      
      // Invalidate the invoice and invoices queries to refetch in the background
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
    },
    onError: (error) => {
      console.error('Error updating invoice:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de mettre à jour la facture.'
      });
    }
  });

  // Delete invoice mutation
  const deleteInvoiceMutation = useMutation({
    mutationFn: (id: string) => {
      return invoiceService.deleteInvoice(id);
    },
    onSuccess: (_, id) => {
      // Remove the invoice from the query cache
      queryClient.setQueryData<Invoice[]>(QUERY_KEYS.lists(), (old = []) => {
        return old.filter(item => item.id !== id);
      });
      
      // Remove related data from storage
      storage.removeItem(`invoice_${id}`);
      storage.removeItem(STORAGE_KEYS.editInvoice(id));
      
      toast.success('Facture supprimée', {
        description: 'La facture a été supprimée avec succès.'
      });
      
      // Invalidate the invoices list query to refetch in the background
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
    },
    onError: (error) => {
      console.error('Error deleting invoice:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de supprimer la facture.'
      });
    }
  });

  // Archive invoice mutation
  const archiveInvoiceMutation = useMutation({
    mutationFn: (id: string) => {
      return invoiceService.archiveInvoice(id);
    },
    onSuccess: (_, id) => {
      // Update the invoices cache with archived status
      queryClient.setQueryData<Invoice[]>(QUERY_KEYS.lists(), (old = []) => {
        return old.map(item => {
          if (item.id === id) {
            return { 
              ...item, 
              archived: true, 
              status: 'archived' as const 
            };
          }
          return item;
        });
      });
      
      // Update the individual invoice cache
      queryClient.setQueryData<Invoice>(QUERY_KEYS.detail(id), (old) => {
        if (!old) return undefined;
        return { 
          ...old, 
          archived: true, 
          status: 'archived' as const 
        };
      });
      
      toast.success('Facture archivée', {
        description: 'La facture a été archivée avec succès.'
      });
      
      // Invalidate queries to refetch in the background
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
    },
    onError: (error) => {
      console.error('Error archiving invoice:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible d\'archiver la facture.'
      });
    }
  });

  // For saving draft invoices (won't be sent to server)
  const saveDraftInvoice = useCallback((invoice: Partial<CreateInvoiceInput>) => {
    storage.setItem(STORAGE_KEYS.draftInvoice, invoice, { 
      storageType: 'local',
      expiry: 1000 * 60 * 60 * 24 * 7 // 7 days
    });
  }, []);

  // For retrieving draft invoices
  const getDraftInvoice = useCallback(() => {
    return storage.getItem<Partial<CreateInvoiceInput>>(STORAGE_KEYS.draftInvoice);
  }, []);

  // For clearing draft invoices
  const clearDraftInvoice = useCallback(() => {
    storage.removeItem(STORAGE_KEYS.draftInvoice);
  }, []);

  // For saving in-progress edits
  const saveInvoiceEdit = useCallback((id: string, invoice: Partial<UpdateInvoiceInput>) => {
    storage.setItem(STORAGE_KEYS.editInvoice(id), invoice, { 
      storageType: 'local',
      expiry: 1000 * 60 * 60 * 24 * 7 // 7 days
    });
  }, []);

  // For retrieving in-progress edits
  const getInvoiceEdit = useCallback((id: string) => {
    return storage.getItem<Partial<UpdateInvoiceInput>>(STORAGE_KEYS.editInvoice(id));
  }, []);

  // For clearing in-progress edits
  const clearInvoiceEdit = useCallback((id: string) => {
    storage.removeItem(STORAGE_KEYS.editInvoice(id));
  }, []);

  return {
    // Queries
    invoicesQuery,
    useInvoice,
    
    // Mutations
    createInvoice: createInvoiceMutation.mutate,
    updateInvoice: updateInvoiceMutation.mutate,
    deleteInvoice: deleteInvoiceMutation.mutate,
    archiveInvoice: archiveInvoiceMutation.mutate,
    
    // Additional mutation states for UI feedback
    isCreating: createInvoiceMutation.isPending,
    isUpdating: updateInvoiceMutation.isPending,
    isDeleting: deleteInvoiceMutation.isPending,
    isArchiving: archiveInvoiceMutation.isPending,
    
    // Draft management
    saveDraftInvoice,
    getDraftInvoice,
    clearDraftInvoice,
    
    // Edit management
    saveInvoiceEdit,
    getInvoiceEdit,
    clearInvoiceEdit,
  };
}; 