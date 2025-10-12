import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';
import { 
  Invoice, 
  CreateInvoiceInput, 
  UpdateInvoiceInput, 
  InvoiceStats, 
  PaginatedResponse 
} from '../types/invoice';
import { 
  InvoiceQueryParams, 
  InvoiceItemInput, 
  PaymentInput, 
  BulkInvoiceOperation, 
  InvoiceExportParams 
} from '../services/invoiceService';
import encryptedInvoiceService from '../services/encryptedInvoiceService';
import { CACHE_KEYS } from '../config/cacheConfig';

/**
 * Enterprise-grade Invoice Hooks
 * 
 * Features:
 * - Comprehensive caching with React Query
 * - Optimistic updates for better UX
 * - Automatic cache invalidation
 * - Enterprise-specific queries for superadmin
 * - Bulk operations support
 * - Export functionality
 */

/**
 * Main hook for invoice list management
 */
export const useInvoices = (params: InvoiceQueryParams = {}) => {
  const queryClient = useQueryClient();
  
  const invoicesQuery = useQuery({
    queryKey: CACHE_KEYS.QUERY_KEYS.invoices.list(params),
    queryFn: () => encryptedInvoiceService.getInvoices(params),
    staleTime: CACHE_KEYS.STALE_TIMES.INVOICE_LIST,
    gcTime: CACHE_KEYS.GC_TIMES.INVOICE_LIST,
  });

  const createInvoice = useMutation({
    mutationFn: encryptedInvoiceService.createInvoice,
    onSuccess: (newInvoice) => {
      // Invalidate and refetch invoice lists
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.all });
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.stats });
      
      // Optimistically add to current list if it exists
      queryClient.setQueryData(
        CACHE_KEYS.QUERY_KEYS.invoices.list(params),
        (oldData: PaginatedResponse<Invoice> | undefined) => {
          if (!oldData) return oldData;
          return {
            ...oldData,
            data: [newInvoice, ...oldData.data],
            pagination: {
              ...oldData.pagination,
              total: oldData.pagination.total + 1,
            },
          };
        }
      );

      toast({
        title: 'Success',
        description: 'Invoice created successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create invoice',
        variant: 'destructive',
      });
    },
  });

  const updateInvoice = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateInvoiceInput }) =>
      encryptedInvoiceService.updateInvoice(id, data),
    onSuccess: (updatedInvoice) => {
      // Update the specific invoice in cache
      queryClient.setQueryData(
        CACHE_KEYS.QUERY_KEYS.invoices.detail(updatedInvoice.id),
        updatedInvoice
      );

      // Invalidate lists to ensure consistency
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.all });
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.stats });

      toast({
        title: 'Success',
        description: 'Invoice updated successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update invoice',
        variant: 'destructive',
      });
    },
  });

  const deleteInvoice = useMutation({
    mutationFn: encryptedInvoiceService.deleteInvoice,
    onSuccess: (_, invoiceId) => {
      // Remove from cache
      queryClient.removeQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.detail(invoiceId) });
      
      // Invalidate lists
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.all });
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.stats });

      toast({
        title: 'Success',
        description: 'Invoice deleted successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete invoice',
        variant: 'destructive',
      });
    },
  });

  return {
    invoicesQuery,
    createInvoice: createInvoice.mutate,
    updateInvoice: updateInvoice.mutate,
    deleteInvoice: deleteInvoice.mutate,
    isCreating: createInvoice.isPending,
    isUpdating: updateInvoice.isPending,
    isDeleting: deleteInvoice.isPending,
  };
}; 

/**
 * Hook for single invoice management
 */
export const useInvoice = (id: string) => {
  const queryClient = useQueryClient();

  const invoiceQuery = useQuery({
    queryKey: CACHE_KEYS.QUERY_KEYS.invoices.detail(id),
    queryFn: () => encryptedInvoiceService.getInvoice(id),
    enabled: !!id,
    staleTime: CACHE_KEYS.STALE_TIMES.INVOICE_DETAIL,
    gcTime: CACHE_KEYS.GC_TIMES.INVOICE_DETAIL,
  });

  const updateInvoice = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateInvoiceInput }) =>
      encryptedInvoiceService.updateInvoice(id, data),
    onSuccess: (updatedInvoice) => {
      queryClient.setQueryData(
        CACHE_KEYS.QUERY_KEYS.invoices.detail(id),
        updatedInvoice
      );
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.all });
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.stats });

      toast({
        title: 'Success',
        description: 'Invoice updated successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update invoice',
        variant: 'destructive',
      });
    },
  });

  return {
    invoiceQuery,
    updateInvoice: updateInvoice.mutate,
    isUpdating: updateInvoice.isPending,
  };
};

/**
 * Hook for invoice statistics
 */
export const useInvoiceStats = (enterpriseId?: string) => {
  return useQuery({
    queryKey: CACHE_KEYS.QUERY_KEYS.invoices.stats(enterpriseId),
    queryFn: () => encryptedInvoiceService.getInvoiceStats(enterpriseId),
    staleTime: CACHE_KEYS.STALE_TIMES.INVOICE_STATS,
    gcTime: CACHE_KEYS.GC_TIMES.INVOICE_STATS,
  });
};

/**
 * Hook for enterprise-specific invoices (superadmin only)
 */
export const useEnterpriseInvoices = (enterpriseId: string, params: InvoiceQueryParams = {}) => {
  const queryClient = useQueryClient();

  const enterpriseInvoicesQuery = useQuery({
    queryKey: CACHE_KEYS.QUERY_KEYS.invoices.enterprise(enterpriseId, params),
    queryFn: () => encryptedInvoiceService.getInvoicesByEnterprise(enterpriseId, params),
    enabled: !!enterpriseId,
    staleTime: CACHE_KEYS.STALE_TIMES.INVOICE_LIST,
    gcTime: CACHE_KEYS.GC_TIMES.INVOICE_LIST,
  });

  const enterpriseStatsQuery = useQuery({
    queryKey: CACHE_KEYS.QUERY_KEYS.invoices.stats(enterpriseId),
    queryFn: () => encryptedInvoiceService.getInvoiceStats(enterpriseId),
    enabled: !!enterpriseId,
    staleTime: CACHE_KEYS.STALE_TIMES.INVOICE_STATS,
    gcTime: CACHE_KEYS.GC_TIMES.INVOICE_STATS,
  });

  const invalidateEnterpriseQueries = () => {
    queryClient.invalidateQueries({ 
      queryKey: CACHE_KEYS.QUERY_KEYS.invoices.enterprise(enterpriseId, {}) 
    });
    queryClient.invalidateQueries({ 
      queryKey: CACHE_KEYS.QUERY_KEYS.invoices.stats(enterpriseId) 
    });
  };

        return {
    enterpriseInvoicesQuery,
    enterpriseStatsQuery,
    invalidateEnterpriseQueries,
    invoices: enterpriseInvoicesQuery.data?.data || [],
    stats: enterpriseStatsQuery.data,
    isLoading: enterpriseInvoicesQuery.isLoading,
    isStatsLoading: enterpriseStatsQuery.isLoading,
    error: enterpriseInvoicesQuery.error || enterpriseStatsQuery.error,
  };
};

/**
 * Hook for invoice item management
 */
export const useInvoiceItems = (invoiceId: string) => {
  const queryClient = useQueryClient();
  
  const addItem = useMutation({
    mutationFn: (item: InvoiceItemInput) => 
      encryptedInvoiceService.addInvoiceItem(invoiceId, item),
    onSuccess: () => {
      // Invalidate invoice detail to refetch with new items
      queryClient.invalidateQueries({ 
        queryKey: CACHE_KEYS.QUERY_KEYS.invoices.detail(invoiceId) 
      });
      
      toast({
        title: 'Success',
        description: 'Item added successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to add item',
        variant: 'destructive',
      });
    },
  });

  const updateItem = useMutation({
    mutationFn: ({ itemId, item }: { itemId: string; item: InvoiceItemInput }) =>
      encryptedInvoiceService.updateInvoiceItem(invoiceId, itemId, item),
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: CACHE_KEYS.QUERY_KEYS.invoices.detail(invoiceId) 
      });
      
      toast({
        title: 'Success',
        description: 'Item updated successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update item',
        variant: 'destructive',
      });
    },
  });
  
  const deleteItem = useMutation({
    mutationFn: (itemId: string) => 
      encryptedInvoiceService.deleteInvoiceItem(invoiceId, itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: CACHE_KEYS.QUERY_KEYS.invoices.detail(invoiceId) 
      });
      
      toast({
        title: 'Success',
        description: 'Item deleted successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete item',
        variant: 'destructive',
      });
    },
  });

          return {
    addItem: addItem.mutate,
    updateItem: updateItem.mutate,
    deleteItem: deleteItem.mutate,
    isAdding: addItem.isPending,
    isUpdating: updateItem.isPending,
    isDeleting: deleteItem.isPending,
  };
};

/**
 * Hook for payment management
 */
export const usePayments = (invoiceId: string) => {
  const queryClient = useQueryClient();

  const paymentsQuery = useQuery({
    queryKey: CACHE_KEYS.QUERY_KEYS.invoices.payments(invoiceId),
    queryFn: () => encryptedInvoiceService.getPayments(invoiceId),
    enabled: !!invoiceId,
    staleTime: CACHE_KEYS.STALE_TIMES.INVOICE_DETAIL,
    gcTime: CACHE_KEYS.GC_TIMES.INVOICE_DETAIL,
  });

  const addPayment = useMutation({
    mutationFn: (payment: PaymentInput) => 
      encryptedInvoiceService.addPayment(invoiceId, payment),
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: CACHE_KEYS.QUERY_KEYS.invoices.payments(invoiceId) 
      });
      queryClient.invalidateQueries({ 
        queryKey: CACHE_KEYS.QUERY_KEYS.invoices.detail(invoiceId) 
      });
      queryClient.invalidateQueries({ 
        queryKey: CACHE_KEYS.QUERY_KEYS.invoices.stats() 
      });
      
      toast({
        title: 'Success',
        description: 'Payment added successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to add payment',
        variant: 'destructive',
      });
    },
  });

  const updatePayment = useMutation({
    mutationFn: ({ paymentId, payment }: { paymentId: string; payment: PaymentInput }) =>
      encryptedInvoiceService.updatePayment(invoiceId, paymentId, payment),
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: CACHE_KEYS.QUERY_KEYS.invoices.payments(invoiceId) 
      });
      queryClient.invalidateQueries({ 
        queryKey: CACHE_KEYS.QUERY_KEYS.invoices.detail(invoiceId) 
      });
      
      toast({
        title: 'Success',
        description: 'Payment updated successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update payment',
        variant: 'destructive',
      });
    },
  });

  const deletePayment = useMutation({
    mutationFn: (paymentId: string) => 
      encryptedInvoiceService.deletePayment(invoiceId, paymentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: CACHE_KEYS.QUERY_KEYS.invoices.payments(invoiceId) 
      });
      queryClient.invalidateQueries({ 
        queryKey: CACHE_KEYS.QUERY_KEYS.invoices.detail(invoiceId) 
      });
      queryClient.invalidateQueries({ 
        queryKey: CACHE_KEYS.QUERY_KEYS.invoices.stats() 
      });
      
      toast({
        title: 'Success',
        description: 'Payment deleted successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete payment',
        variant: 'destructive',
      });
    },
  });
  
  return {
    paymentsQuery,
    addPayment: addPayment.mutate,
    updatePayment: updatePayment.mutate,
    deletePayment: deletePayment.mutate,
    isAdding: addPayment.isPending,
    isUpdating: updatePayment.isPending,
    isDeleting: deletePayment.isPending,
  };
};

/**
 * Hook for bulk invoice operations
 */
export const useBulkInvoiceOperations = () => {
  const queryClient = useQueryClient();

  const bulkMarkSent = useMutation({
    mutationFn: (invoiceIds: string[]) => 
      encryptedInvoiceService.bulkOperation({ operation: 'mark-sent', invoiceIds }),
    onSuccess: (_, invoiceIds) => {
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.all });
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.stats });
      
      toast({
        title: 'Success',
        description: `${invoiceIds.length} invoice(s) marked as sent`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to mark invoices as sent',
        variant: 'destructive',
      });
    },
  });

  const bulkMarkPaid = useMutation({
    mutationFn: (invoiceIds: string[]) => 
      encryptedInvoiceService.bulkOperation({ operation: 'mark-paid', invoiceIds }),
    onSuccess: (_, invoiceIds) => {
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.all });
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.stats });
      
      toast({
        title: 'Success',
        description: `${invoiceIds.length} invoice(s) marked as paid`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to mark invoices as paid',
        variant: 'destructive',
      });
    },
  });

  const bulkArchive = useMutation({
    mutationFn: (invoiceIds: string[]) => 
      encryptedInvoiceService.bulkOperation({ operation: 'archive', invoiceIds }),
    onSuccess: (_, invoiceIds) => {
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.all });
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.stats });
      
      toast({
        title: 'Success',
        description: `${invoiceIds.length} invoice(s) archived`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to archive invoices',
        variant: 'destructive',
      });
    },
  });

  const bulkDelete = useMutation({
    mutationFn: (invoiceIds: string[]) => 
      encryptedInvoiceService.bulkOperation({ operation: 'delete', invoiceIds }),
    onSuccess: (_, invoiceIds) => {
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.all });
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.stats });
      
      toast({
        title: 'Success',
        description: `${invoiceIds.length} invoice(s) deleted`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete invoices',
        variant: 'destructive',
      });
    },
  });
  
  return {
    bulkMarkSent: bulkMarkSent.mutate,
    bulkMarkPaid: bulkMarkPaid.mutate,
    bulkArchive: bulkArchive.mutate,
    bulkDelete: bulkDelete.mutate,
    isBulkOperating: bulkMarkSent.isPending || bulkMarkPaid.isPending || 
                     bulkArchive.isPending || bulkDelete.isPending,
  };
};

/**
 * Hook for invoice export
 */
export const useInvoiceExport = () => {
  const exportMutation = useMutation({
    mutationFn: (params: InvoiceExportParams) => encryptedInvoiceService.exportInvoices(params),
    onSuccess: (blob, params) => {
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoices-${Date.now()}.${params.format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: 'Success',
        description: 'Invoices exported successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to export invoices',
        variant: 'destructive',
      });
    },
  });
  
  return {
    exportInvoices: exportMutation.mutate,
    isExporting: exportMutation.isPending,
  };
};

/**
 * Hook for invoice status updates
 */
export const useInvoiceStatusUpdates = () => {
  const queryClient = useQueryClient();
  
  const markAsSent = useMutation({
    mutationFn: encryptedInvoiceService.markAsSent,
    onSuccess: (updatedInvoice) => {
      queryClient.setQueryData(
        CACHE_KEYS.QUERY_KEYS.invoices.detail(updatedInvoice.id),
        updatedInvoice
      );
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.all });
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.stats });
      
      toast({
        title: 'Success',
        description: 'Invoice marked as sent',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to mark invoice as sent',
        variant: 'destructive',
      });
    },
  });

  const markAsPaid = useMutation({
    mutationFn: encryptedInvoiceService.markAsPaid,
    onSuccess: (updatedInvoice) => {
      queryClient.setQueryData(
        CACHE_KEYS.QUERY_KEYS.invoices.detail(updatedInvoice.id),
        updatedInvoice
      );
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.all });
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.stats });
      
      toast({
        title: 'Success',
        description: 'Invoice marked as paid',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to mark invoice as paid',
        variant: 'destructive',
      });
    },
  });

  const markAsCancelled = useMutation({
    mutationFn: encryptedInvoiceService.markAsCancelled,
    onSuccess: (updatedInvoice) => {
      queryClient.setQueryData(
        CACHE_KEYS.QUERY_KEYS.invoices.detail(updatedInvoice.id),
        updatedInvoice
      );
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.all });
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.stats });
      
      toast({
        title: 'Success',
        description: 'Invoice marked as cancelled',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to mark invoice as cancelled',
        variant: 'destructive',
      });
    },
  });

  const archiveInvoice = useMutation({
    mutationFn: encryptedInvoiceService.archiveInvoice,
    onSuccess: (updatedInvoice) => {
      queryClient.setQueryData(
        CACHE_KEYS.QUERY_KEYS.invoices.detail(updatedInvoice.id),
        updatedInvoice
      );
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.all });
      queryClient.invalidateQueries({ queryKey: CACHE_KEYS.QUERY_KEYS.invoices.stats });
      
      toast({
        title: 'Success',
        description: 'Invoice archived',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to archive invoice',
        variant: 'destructive',
      });
    },
  });
  
  return {
    markAsSent: markAsSent.mutate,
    markAsPaid: markAsPaid.mutate,
    markAsCancelled: markAsCancelled.mutate,
    archiveInvoice: archiveInvoice.mutate,
    isUpdatingStatus: markAsSent.isPending || markAsPaid.isPending || 
                      markAsCancelled.isPending || archiveInvoice.isPending,
  };
};