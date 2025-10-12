/**
 * Query Orchestration Layer
 * 
 * Features:
 * - Parallel query execution
 * - Query waterfalls (sequential dependencies)
 * - Intelligent prefetching
 * - Query deduplication
 * - Background synchronization
 */

import { useQueries, useQuery, useQueryClient, UseQueryOptions } from '@tanstack/react-query';
import { useEffect, useCallback } from 'react';

interface QueryConfig {
  queryKey: any[];
  queryFn: () => Promise<any>;
  enabled?: boolean;
  staleTime?: number;
  gcTime?: number;
  refetchInterval?: number | false;
}

interface WaterfallQuery extends QueryConfig {
  dependsOn?: string[]; // IDs of queries this depends on
  id: string;
}

interface OrchestrationResult<T = any> {
  data: T | undefined;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
}

/**
 * Hook for executing parallel queries efficiently
 */
export function useParallelQueries<T = any>(
  queries: QueryConfig[]
): OrchestrationResult<T[]> {
  const results = useQueries({
    queries: queries.map(query => ({
      queryKey: query.queryKey,
      queryFn: query.queryFn,
      enabled: query.enabled ?? true,
      staleTime: query.staleTime,
      gcTime: query.gcTime,
      refetchInterval: query.refetchInterval,
    })),
  });
  
  const isLoading = results.some(r => r.isLoading);
  const isError = results.some(r => r.isError);
  const error = results.find(r => r.error)?.error as Error | null;
  const data = results.map(r => r.data);
  
  const refetch = useCallback(() => {
    results.forEach(r => r.refetch());
  }, [results]);
  
  return {
    data: data as T[],
    isLoading,
    isError,
    error,
    refetch,
  };
}

/**
 * Hook for executing waterfall queries (with dependencies)
 */
export function useWaterfallQueries(
  queries: WaterfallQuery[]
): Record<string, OrchestrationResult> {
  const queryClient = useQueryClient();
  const resultsMap: Record<string, OrchestrationResult> = {};
  
  // Build dependency graph
  const queryMap = new Map(queries.map(q => [q.id, q]));
  const completedQueries = new Set<string>();
  
  queries.forEach(query => {
    const canExecute = !query.dependsOn || 
      query.dependsOn.every(depId => completedQueries.has(depId));
    
    const queryResult = useQuery({
      queryKey: query.queryKey,
      queryFn: query.queryFn,
      enabled: (query.enabled ?? true) && canExecute,
      staleTime: query.staleTime,
      gcTime: query.gcTime,
      refetchInterval: query.refetchInterval,
    });
    
    if (queryResult.isSuccess) {
      completedQueries.add(query.id);
    }
    
    resultsMap[query.id] = {
      data: queryResult.data,
      isLoading: queryResult.isLoading,
      isError: queryResult.isError,
      error: queryResult.error,
      refetch: queryResult.refetch,
    };
  });
  
  return resultsMap;
}

/**
 * Hook for dashboard data orchestration
 * Fetches all dashboard data efficiently with proper dependencies
 */
export function useDashboardData() {
  const queryClient = useQueryClient();
  
  // Import hooks dynamically to avoid circular dependencies
  const { useClients, useClientStats } = require('@/shared/hooks/useClients');
  const { useInvoices, useInvoiceStats } = require('@/shared/hooks/useInvoices');
  
  // Parallel queries that don't depend on each other
  const parallelQueries = [
    {
      id: 'clients',
      queryKey: ['clients', 'list', { limit: 50 }],
      queryFn: async () => {
        const { default: encryptedClientService } = await import('@/shared/services/encryptedClientService');
        return encryptedClientService.getClients({ limit: 50 });
      },
      staleTime: 1000 * 60 * 5, // 5 minutes
    },
    {
      id: 'invoices',
      queryKey: ['invoices', 'list', { limit: 50 }],
      queryFn: async () => {
        const { default: invoiceService } = await import('@/shared/services/invoiceService');
        return invoiceService.getInvoices({ limit: 50 });
      },
      staleTime: 1000 * 60 * 5,
    },
    {
      id: 'clientStats',
      queryKey: ['clients', 'stats'],
      queryFn: async () => {
        const { default: encryptedClientService } = await import('@/shared/services/encryptedClientService');
        return encryptedClientService.getClientStats();
      },
      staleTime: 1000 * 60 * 5,
    },
    {
      id: 'invoiceStats',
      queryKey: ['invoices', 'stats'],
      queryFn: async () => {
        const { default: invoiceService } = await import('@/shared/services/invoiceService');
        return invoiceService.getInvoiceStats();
      },
      staleTime: 1000 * 60 * 5,
    },
  ];
  
  const results = useParallelQueries(parallelQueries);
  
  return {
    clients: results.data?.[0],
    invoices: results.data?.[1],
    clientStats: results.data?.[2],
    invoiceStats: results.data?.[3],
    isLoading: results.isLoading,
    isError: results.isError,
    error: results.error,
    refetch: results.refetch,
  };
}

/**
 * Intelligent prefetching hook
 * Prefetches data when user hovers over links or scrolls
 */
export function usePrefetching() {
  const queryClient = useQueryClient();
  
  /**
   * Prefetch client detail when hovering over client row
   */
  const prefetchClient = useCallback(async (clientId: string) => {
    await queryClient.prefetchQuery({
      queryKey: ['clients', 'detail', clientId],
      queryFn: async () => {
        const { default: encryptedClientService } = await import('@/shared/services/encryptedClientService');
        return encryptedClientService.getClient(clientId);
      },
      staleTime: 1000 * 60 * 10, // 10 minutes
    });
  }, [queryClient]);
  
  /**
   * Prefetch invoice detail when hovering over invoice row
   */
  const prefetchInvoice = useCallback(async (invoiceId: string) => {
    await queryClient.prefetchQuery({
      queryKey: ['invoices', 'detail', invoiceId],
      queryFn: async () => {
        const { default: invoiceService } = await import('@/shared/services/invoiceService');
        return invoiceService.getInvoice(invoiceId);
      },
      staleTime: 1000 * 60 * 10,
    });
  }, [queryClient]);
  
  /**
   * Prefetch next page when user scrolls near bottom
   */
  const prefetchNextPage = useCallback(async (
    resourceType: 'clients' | 'invoices',
    currentPage: number,
    params: any = {}
  ) => {
    const nextPage = currentPage + 1;
    
    await queryClient.prefetchQuery({
      queryKey: [resourceType, 'list', { ...params, page: nextPage }],
      queryFn: async () => {
        if (resourceType === 'clients') {
          const { default: encryptedClientService } = await import('@/shared/services/encryptedClientService');
          return encryptedClientService.getClients({ ...params, page: nextPage });
        } else {
          const { default: invoiceService } = await import('@/shared/services/invoiceService');
          return invoiceService.getInvoices({ ...params, page: nextPage });
        }
      },
      staleTime: 1000 * 60 * 5,
    });
  }, [queryClient]);
  
  return {
    prefetchClient,
    prefetchInvoice,
    prefetchNextPage,
  };
}

/**
 * Background sync hook
 * Keeps data fresh in the background
 */
export function useBackgroundSync(
  resourceTypes: Array<'clients' | 'invoices' | 'quotes'>,
  interval = 60000 // 1 minute default
) {
  const queryClient = useQueryClient();
  
  useEffect(() => {
    const syncInterval = setInterval(() => {
      resourceTypes.forEach(resourceType => {
        // Invalidate queries to trigger refetch
        queryClient.invalidateQueries({ 
          queryKey: [resourceType], 
          refetchType: 'active' // Only refetch active queries
        });
      });
    }, interval);
    
    return () => clearInterval(syncInterval);
  }, [queryClient, resourceTypes, interval]);
}

/**
 * Optimized query hook for client management
 * Includes pagination, search, and filtering
 */
export function useOptimizedClientManagement(params: {
  page: number;
  limit: number;
  searchQuery?: string;
  filters?: any;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}) {
  const queryClient = useQueryClient();
  const { prefetchNextPage } = usePrefetching();
  
  // Main query
  const clientsQuery = useQuery({
    queryKey: ['clients', 'list', params],
    queryFn: async () => {
      const { default: encryptedClientService } = await import('@/shared/services/encryptedClientService');
      return encryptedClientService.getClients(params);
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
  });
  
  // Prefetch next page when current page loads
  useEffect(() => {
    if (clientsQuery.isSuccess && clientsQuery.data?.pagination?.hasNext) {
      prefetchNextPage('clients', params.page, params);
    }
  }, [clientsQuery.isSuccess, params.page, prefetchNextPage]);
  
  return clientsQuery;
}

/**
 * Optimized query hook for invoice management
 */
export function useOptimizedInvoiceManagement(params: {
  page: number;
  limit: number;
  searchQuery?: string;
  filters?: any;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}) {
  const queryClient = useQueryClient();
  const { prefetchNextPage } = usePrefetching();
  
  // Main query
  const invoicesQuery = useQuery({
    queryKey: ['invoices', 'list', params],
    queryFn: async () => {
      const { default: invoiceService } = await import('@/shared/services/invoiceService');
      return invoiceService.getInvoices(params);
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
  });
  
  // Prefetch next page when current page loads
  useEffect(() => {
    if (invoicesQuery.isSuccess && invoicesQuery.data?.pagination?.hasNext) {
      prefetchNextPage('invoices', params.page, params);
    }
  }, [invoicesQuery.isSuccess, params.page, prefetchNextPage]);
  
  return invoicesQuery;
}

/**
 * Query invalidation helper
 * Provides centralized way to invalidate related queries
 */
export function useQueryInvalidation() {
  const queryClient = useQueryClient();
  
  const invalidateClients = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['clients'] });
  }, [queryClient]);
  
  const invalidateInvoices = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['invoices'] });
  }, [queryClient]);
  
  const invalidateQuotes = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['quotes'] });
  }, [queryClient]);
  
  const invalidateAll = useCallback(() => {
    queryClient.invalidateQueries();
  }, [queryClient]);
  
  return {
    invalidateClients,
    invalidateInvoices,
    invalidateQuotes,
    invalidateAll,
  };
}

export default {
  useParallelQueries,
  useWaterfallQueries,
  useDashboardData,
  usePrefetching,
  useBackgroundSync,
  useOptimizedClientManagement,
  useOptimizedInvoiceManagement,
  useQueryInvalidation,
};
