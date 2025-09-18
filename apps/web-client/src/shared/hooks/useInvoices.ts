import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import invoiceService from '@/services/invoiceService';
import storage from '@/lib/storage';
import { Invoice, InvoiceItem, CreateInvoiceInput, UpdateInvoiceInput } from '@/shared/types/shared';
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
 * Options interface for useInvoices hook
 */
interface UseInvoicesOptions {
  staleTime?: number;
  enterpriseId?: string;
}

/**
 * Custom hook for retrieving and managing invoices using React Query
 */
export const useInvoices = (options: UseInvoicesOptions = { staleTime: 1000 * 60 * 5 }) => {
  const queryClient = useQueryClient();
  
  // Get all invoices - only loads when component using this query mounts
  const invoicesQuery = useQuery({
    queryKey: QUERY_KEYS.lists(),
    queryFn: async () => {
      try {
        const invoices = await invoiceService.getAllInvoices();
        
        // Cache the result in localStorage for offline access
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
    staleTime: options.staleTime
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
        if (!old) return undefined;
        // Only update the fields that are provided in the update request
        const updatedInvoice = { ...old };
        if (invoice.clientId !== undefined) updatedInvoice.clientId = invoice.clientId;
        if (invoice.quoteId !== undefined) updatedInvoice.quoteId = invoice.quoteId;
        if (invoice.invoiceNumber !== undefined) updatedInvoice.invoiceNumber = invoice.invoiceNumber;
        if (invoice.issueDate !== undefined) updatedInvoice.issueDate = invoice.issueDate;
        if (invoice.dueDate !== undefined) updatedInvoice.dueDate = invoice.dueDate;
        if (invoice.paymentTerms !== undefined) updatedInvoice.paymentTerms = invoice.paymentTerms;
        if (invoice.notes !== undefined) updatedInvoice.notes = invoice.notes;
        if (invoice.items !== undefined) {
          // For now, we'll keep the existing items since updating them requires more complex logic
          // In a real implementation, you'd merge the items properly
        }
        return updatedInvoice;
      });
      
      // Update the invoice in the list cache
      queryClient.setQueryData<Invoice[]>(QUERY_KEYS.lists(), (old = []) => {
        return old.map(item => {
          if (item.id === id) {
            const updatedItem = { ...item };
            if (invoice.clientId !== undefined) updatedItem.clientId = invoice.clientId;
            if (invoice.quoteId !== undefined) updatedItem.quoteId = invoice.quoteId;
            if (invoice.invoiceNumber !== undefined) updatedItem.invoiceNumber = invoice.invoiceNumber;
            if (invoice.issueDate !== undefined) updatedItem.issueDate = invoice.issueDate;
            if (invoice.dueDate !== undefined) updatedItem.dueDate = invoice.dueDate;
            if (invoice.paymentTerms !== undefined) updatedItem.paymentTerms = invoice.paymentTerms;
            if (invoice.notes !== undefined) updatedItem.notes = invoice.notes;
            return updatedItem;
          }
          return item;
        });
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

  // Mark as sent mutation
  const markAsSentMutation = useMutation({
    mutationFn: (id: string) => {
      return invoiceService.markAsSent(id);
    },
    onSuccess: (updatedInvoice, id) => {
      // Update the invoice in the query cache
      queryClient.setQueryData<Invoice>(QUERY_KEYS.detail(id), updatedInvoice);
      queryClient.setQueryData<Invoice[]>(QUERY_KEYS.lists(), (old = []) => {
        return old.map(item => item.id === id ? updatedInvoice : item);
      });
      
      toast.success('Facture envoyée', {
        description: 'La facture a été marquée comme envoyée.'
      });
      
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
    },
    onError: (error) => {
      console.error('Error marking invoice as sent:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de marquer la facture comme envoyée.'
      });
    }
  });

  // Mark as paid mutation
  const markAsPaidMutation = useMutation({
    mutationFn: (id: string) => {
      return invoiceService.markAsPaid(id);
    },
    onSuccess: (updatedInvoice, id) => {
      // Update the invoice in the query cache
      queryClient.setQueryData<Invoice>(QUERY_KEYS.detail(id), updatedInvoice);
      queryClient.setQueryData<Invoice[]>(QUERY_KEYS.lists(), (old = []) => {
        return old.map(item => item.id === id ? updatedInvoice : item);
      });
      
      toast.success('Facture payée', {
        description: 'La facture a été marquée comme payée.'
      });
      
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
    },
    onError: (error) => {
      console.error('Error marking invoice as paid:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de marquer la facture comme payée.'
      });
    }
  });

  // Mark as cancelled mutation
  const markAsCancelledMutation = useMutation({
    mutationFn: (id: string) => {
      return invoiceService.markAsCancelled(id);
    },
    onSuccess: (updatedInvoice, id) => {
      // Update the invoice in the query cache
      queryClient.setQueryData<Invoice>(QUERY_KEYS.detail(id), updatedInvoice);
      queryClient.setQueryData<Invoice[]>(QUERY_KEYS.lists(), (old = []) => {
        return old.map(item => item.id === id ? updatedInvoice : item);
      });
      
      toast.success('Facture annulée', {
        description: 'La facture a été marquée comme annulée.'
      });
      
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
    },
    onError: (error) => {
      console.error('Error marking invoice as cancelled:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible d\'annuler la facture.'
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
              status: 'ARCHIVED' as const 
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
          status: 'ARCHIVED' as const 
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

  // Invoice Items mutations
  const addInvoiceItemMutation = useMutation({
    mutationFn: ({ invoiceId, item }: { invoiceId: string; item: any }) => {
      return invoiceService.addInvoiceItem(invoiceId, item);
    },
    onSuccess: (updatedInvoice, { invoiceId }) => {
      queryClient.setQueryData<Invoice>(QUERY_KEYS.detail(invoiceId), updatedInvoice);
      queryClient.setQueryData<Invoice[]>(QUERY_KEYS.lists(), (old = []) => {
        return old.map(item => item.id === invoiceId ? updatedInvoice : item);
      });
      
      toast.success('Article ajouté', {
        description: 'L\'article a été ajouté à la facture.'
      });
      
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(invoiceId) });
    },
    onError: (error) => {
      console.error('Error adding invoice item:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible d\'ajouter l\'article.'
      });
    }
  });

  const updateInvoiceItemMutation = useMutation({
    mutationFn: ({ invoiceId, itemId, item }: { invoiceId: string; itemId: string; item: any }) => {
      return invoiceService.updateInvoiceItem(invoiceId, itemId, item);
    },
    onSuccess: (updatedInvoice, { invoiceId }) => {
      queryClient.setQueryData<Invoice>(QUERY_KEYS.detail(invoiceId), updatedInvoice);
      queryClient.setQueryData<Invoice[]>(QUERY_KEYS.lists(), (old = []) => {
        return old.map(item => item.id === invoiceId ? updatedInvoice : item);
      });
      
      toast.success('Article mis à jour', {
        description: 'L\'article a été mis à jour.'
      });
      
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(invoiceId) });
    },
    onError: (error) => {
      console.error('Error updating invoice item:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de mettre à jour l\'article.'
      });
    }
  });

  const removeInvoiceItemMutation = useMutation({
    mutationFn: ({ invoiceId, itemId }: { invoiceId: string; itemId: string }) => {
      return invoiceService.removeInvoiceItem(invoiceId, itemId);
    },
    onSuccess: (updatedInvoice, { invoiceId }) => {
      queryClient.setQueryData<Invoice>(QUERY_KEYS.detail(invoiceId), updatedInvoice);
      queryClient.setQueryData<Invoice[]>(QUERY_KEYS.lists(), (old = []) => {
        return old.map(item => item.id === invoiceId ? updatedInvoice : item);
      });
      
      toast.success('Article supprimé', {
        description: 'L\'article a été supprimé de la facture.'
      });
      
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(invoiceId) });
    },
    onError: (error) => {
      console.error('Error removing invoice item:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de supprimer l\'article.'
      });
    }
  });

  // Payments mutations
  const addPaymentMutation = useMutation({
    mutationFn: ({ invoiceId, payment }: { invoiceId: string; payment: any }) => {
      return invoiceService.addPayment(invoiceId, payment);
    },
    onSuccess: (updatedInvoice, { invoiceId }) => {
      queryClient.setQueryData<Invoice>(QUERY_KEYS.detail(invoiceId), updatedInvoice);
      queryClient.setQueryData<Invoice[]>(QUERY_KEYS.lists(), (old = []) => {
        return old.map(item => item.id === invoiceId ? updatedInvoice : item);
      });
      
      toast.success('Paiement ajouté', {
        description: 'Le paiement a été ajouté à la facture.'
      });
      
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(invoiceId) });
    },
    onError: (error) => {
      console.error('Error adding payment:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible d\'ajouter le paiement.'
      });
    }
  });

  const updatePaymentMutation = useMutation({
    mutationFn: ({ invoiceId, paymentId, payment }: { invoiceId: string; paymentId: string; payment: any }) => {
      return invoiceService.updatePayment(invoiceId, paymentId, payment);
    },
    onSuccess: (updatedInvoice, { invoiceId }) => {
      queryClient.setQueryData<Invoice>(QUERY_KEYS.detail(invoiceId), updatedInvoice);
      queryClient.setQueryData<Invoice[]>(QUERY_KEYS.lists(), (old = []) => {
        return old.map(item => item.id === invoiceId ? updatedInvoice : item);
      });
      
      toast.success('Paiement mis à jour', {
        description: 'Le paiement a été mis à jour.'
      });
      
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(invoiceId) });
    },
    onError: (error) => {
      console.error('Error updating payment:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de mettre à jour le paiement.'
      });
    }
  });

  const removePaymentMutation = useMutation({
    mutationFn: ({ invoiceId, paymentId }: { invoiceId: string; paymentId: string }) => {
      return invoiceService.removePayment(invoiceId, paymentId);
    },
    onSuccess: (updatedInvoice, { invoiceId }) => {
      queryClient.setQueryData<Invoice>(QUERY_KEYS.detail(invoiceId), updatedInvoice);
      queryClient.setQueryData<Invoice[]>(QUERY_KEYS.lists(), (old = []) => {
        return old.map(item => item.id === invoiceId ? updatedInvoice : item);
      });
      
      toast.success('Paiement supprimé', {
        description: 'Le paiement a été supprimé de la facture.'
      });
      
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(invoiceId) });
    },
    onError: (error) => {
      console.error('Error removing payment:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de supprimer le paiement.'
      });
    }
  });

  return {
    // Queries
    invoicesQuery,
    useInvoice,
    
    // Mutations
    createInvoice: createInvoiceMutation.mutate,
    updateInvoice: updateInvoiceMutation.mutate,
    deleteInvoice: deleteInvoiceMutation.mutate,
    markAsSent: markAsSentMutation.mutate,
    markAsPaid: markAsPaidMutation.mutate,
    markAsCancelled: markAsCancelledMutation.mutate,
    archiveInvoice: archiveInvoiceMutation.mutate,
    
    // Invoice Items mutations
    addInvoiceItem: addInvoiceItemMutation.mutate,
    updateInvoiceItem: updateInvoiceItemMutation.mutate,
    removeInvoiceItem: removeInvoiceItemMutation.mutate,
    
    // Payments mutations
    addPayment: addPaymentMutation.mutate,
    updatePayment: updatePaymentMutation.mutate,
    removePayment: removePaymentMutation.mutate,
    
    // Additional mutation states for UI feedback
    isCreating: createInvoiceMutation.isPending,
    isUpdating: updateInvoiceMutation.isPending,
    isDeleting: deleteInvoiceMutation.isPending,
    isMarkingAsSent: markAsSentMutation.isPending,
    isMarkingAsPaid: markAsPaidMutation.isPending,
    isMarkingAsCancelled: markAsCancelledMutation.isPending,
    isArchiving: archiveInvoiceMutation.isPending,
    isAddingItem: addInvoiceItemMutation.isPending,
    isUpdatingItem: updateInvoiceItemMutation.isPending,
    isRemovingItem: removeInvoiceItemMutation.isPending,
    isAddingPayment: addPaymentMutation.isPending,
    isUpdatingPayment: updatePaymentMutation.isPending,
    isRemovingPayment: removePaymentMutation.isPending,
    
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