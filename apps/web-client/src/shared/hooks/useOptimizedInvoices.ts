import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthProvider';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import invoiceService from '@/shared/services/invoiceService';

/**
 * Hook for optimized invoice data prefetching
 * 
 * Provides prefetching capabilities to improve perceived performance
 * by loading data before it's actually needed.
 */
export const useInvoicePrefetch = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { selectedEnterprise } = useSuperAdmin();

  const prefetchInvoiceList = useCallback(async (params: any) => {
    try {
      // Create a query key that matches what the actual component would use
      const queryKey = ['invoices', 'list', params];
      
      // Check if data is already cached
      const existingData = queryClient.getQueryData(queryKey);
      if (existingData) {
        return; // Already cached, no need to prefetch
      }

      // Prefetch the data
      await queryClient.prefetchQuery({
        queryKey,
        queryFn: () => invoiceService.getInvoices(params),
        staleTime: 5 * 60 * 1000, // 5 minutes
      });
    } catch (error) {
      console.warn('Failed to prefetch invoice list:', error);
      // Don't throw - prefetching is optional
    }
  }, [queryClient]);

  const prefetchInvoiceStats = useCallback(async (enterpriseId?: string) => {
    try {
      const queryKey = ['invoices', 'stats', enterpriseId];
      
      // Check if data is already cached
      const existingData = queryClient.getQueryData(queryKey);
      if (existingData) {
        return; // Already cached, no need to prefetch
      }

      // Prefetch the stats
      await queryClient.prefetchQuery({
        queryKey,
        queryFn: () => invoiceService.getInvoiceStats(enterpriseId),
        staleTime: 10 * 60 * 1000, // 10 minutes
      });
    } catch (error) {
      console.warn('Failed to prefetch invoice stats:', error);
      // Don't throw - prefetching is optional
    }
  }, [queryClient]);

  const prefetchRecentInvoices = useCallback(async (limit: number = 10) => {
    try {
      const params = {
        page: 1,
        limit,
        sortBy: 'createdAt' as const,
        sortOrder: 'desc' as const,
      };

      // Use the same prefetch logic as invoice list
      await prefetchInvoiceList(params);
    } catch (error) {
      console.warn('Failed to prefetch recent invoices:', error);
      // Don't throw - prefetching is optional
    }
  }, [prefetchInvoiceList]);

  const prefetchInvoiceDetails = useCallback(async (invoiceId: string) => {
    try {
      const queryKey = ['invoices', 'detail', invoiceId];
      
      // Check if data is already cached
      const existingData = queryClient.getQueryData(queryKey);
      if (existingData) {
        return; // Already cached, no need to prefetch
      }

      // Prefetch the invoice details
      await queryClient.prefetchQuery({
        queryKey,
        queryFn: () => invoiceService.getInvoice(invoiceId),
        staleTime: 5 * 60 * 1000, // 5 minutes
      });
    } catch (error) {
      console.warn('Failed to prefetch invoice details:', error);
      // Don't throw - prefetching is optional
    }
  }, [queryClient]);

  return {
    prefetchInvoiceList,
    prefetchInvoiceStats,
    prefetchRecentInvoices,
    prefetchInvoiceDetails,
  };
};

/**
 * Hook for optimized invoice data management
 * 
 * Provides additional utilities for managing invoice data efficiently
 */
export const useOptimizedInvoices = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { selectedEnterprise } = useSuperAdmin();

  const invalidateInvoiceQueries = useCallback((invoiceId?: string) => {
    if (invoiceId) {
      // Invalidate specific invoice
      queryClient.invalidateQueries({ queryKey: ['invoices', 'detail', invoiceId] });
    }
    
    // Always invalidate list and stats
    queryClient.invalidateQueries({ queryKey: ['invoices', 'list'] });
    queryClient.invalidateQueries({ queryKey: ['invoices', 'stats'] });
  }, [queryClient]);

  const updateInvoiceCache = useCallback((invoiceId: string, updatedInvoice: any) => {
    // Update the specific invoice in cache
    queryClient.setQueryData(['invoices', 'detail', invoiceId], updatedInvoice);
    
    // Update the invoice in any list caches
    queryClient.setQueriesData(
      { queryKey: ['invoices', 'list'] },
      (oldData: any) => {
        if (!oldData?.data) return oldData;
        
        return {
          ...oldData,
          data: oldData.data.map((invoice: any) => 
            invoice.id === invoiceId ? updatedInvoice : invoice
          ),
        };
      }
    );
  }, [queryClient]);

  const removeInvoiceFromCache = useCallback((invoiceId: string) => {
    // Remove from detail cache
    queryClient.removeQueries({ queryKey: ['invoices', 'detail', invoiceId] });
    
    // Remove from list caches
    queryClient.setQueriesData(
      { queryKey: ['invoices', 'list'] },
      (oldData: any) => {
        if (!oldData?.data) return oldData;
        
        return {
          ...oldData,
          data: oldData.data.filter((invoice: any) => invoice.id !== invoiceId),
        };
      }
    );
  }, [queryClient]);

  return {
    invalidateInvoiceQueries,
    updateInvoiceCache,
    removeInvoiceFromCache,
  };
};

export default useInvoicePrefetch;
