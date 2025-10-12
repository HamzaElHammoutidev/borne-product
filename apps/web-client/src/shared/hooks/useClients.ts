import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import clientService, { 
  ClientQueryParams, 
  PaginatedResponse, 
  ClientStats, 
  BulkOperationResult 
} from '../services/clientService';
import encryptedClientService from '../services/encryptedClientService';
import storage from '../../lib/storage';
import { useCallback, useMemo } from 'react';
import userDataService from '../services/userDataService';
import { 
  CACHE_TIMES, 
  RETRY_CONFIG, 
  CACHE_KEYS, 
  INVALIDATION_PATTERNS,
  CACHE_METRICS,
  CACHE_DEBUG 
} from '../config/cacheConfig';

// Use centralized cache configuration
const QUERY_KEYS = CACHE_KEYS.QUERY_KEYS;

// Use centralized storage keys
const STORAGE_KEYS = CACHE_KEYS.STORAGE_KEYS;

// Import types from shared types
import { Client, CreateClientInput, UpdateClientInput } from '../types/client.d';

/**
 * Options interface for useClients hook
 */
interface UseClientsOptions {
  staleTime?: number;
  enterpriseId?: string;
}

/**
 * Custom hook for retrieving and managing clients using React Query with pagination support
 */
export const useClients = (params: ClientQueryParams = {}, options: UseClientsOptions = { staleTime: 1000 * 60 * 5 }) => {
  const queryClient = useQueryClient();
  
  // Enhanced clients query with better caching and error handling
  const clientsQuery = useQuery({
    queryKey: [...QUERY_KEYS.lists(), params],
    queryFn: async (): Promise<PaginatedResponse<Client>> => {
      try {
        let response: PaginatedResponse<Client>;
        
        if (params.enterpriseId) {
          // For superadmin users with specific enterprise selection
          response = await encryptedClientService.getClientsByEnterprise(params.enterpriseId, params);
        } else {
          // Check if we have a valid enterpriseId before calling the service
          const hasValidEnterpriseId = userDataService.hasValidEnterpriseId();
          
          if (!hasValidEnterpriseId) {
            console.warn('No valid enterpriseId available, returning empty response');
            return {
              data: [],
              pagination: {
                page: 1,
                limit: params.limit || 20,
                total: 0,
                totalPages: 0,
                hasNext: false,
                hasPrevious: false,
              },
            };
          }
          
          response = await encryptedClientService.getClients(params);
        }
        
        // Enhanced caching strategy - cache both individual clients and the list
        const cacheKey = STORAGE_KEYS.clientList(params.enterpriseId);
        storage.setItem(cacheKey, response.data, { 
          encrypt: true, 
          expiry: CACHE_TIMES.STORAGE_EXPIRY.CLIENT_DATA
        });
        
        // Cache individual clients for faster detail access
        response.data.forEach(client => {
          storage.setItem(STORAGE_KEYS.clientDetail(client.id), client, { 
            encrypt: true,
            expiry: CACHE_TIMES.STORAGE_EXPIRY.CLIENT_DATA
          });
        });
        
        // Track cache performance
        CACHE_METRICS.trackCacheHit(cacheKey, 'network');
        
        return response;
      } catch (error) {
        console.error('Error fetching clients:', error);
        
        // Enhanced fallback strategy
        const cacheKey = STORAGE_KEYS.clientList(params.enterpriseId);
        const cachedClients = storage.getItem<Client[]>(cacheKey, { encrypt: true });
        
        if (cachedClients) {
          console.log('Using cached clients due to fetch error');
          CACHE_METRICS.trackCacheHit(cacheKey, 'storage');
          return {
            data: cachedClients,
            pagination: {
              page: 1,
              limit: params.limit || 20,
              total: cachedClients.length,
              totalPages: 1,
              hasNext: false,
              hasPrevious: false,
            },
          };
        }
        
        // Return empty response as fallback
        return {
          data: [],
          pagination: {
            page: 1,
            limit: params.limit || 20,
            total: 0,
            totalPages: 0,
            hasNext: false,
            hasPrevious: false,
          },
        };
      }
    },
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_LIST,
    gcTime: CACHE_TIMES.GC_TIMES.CLIENT_LIST,
    ...RETRY_CONFIG,
    // Enable query if we have enterpriseId (for superadmin) or valid enterpriseId (for regular users)
    enabled: params.enterpriseId ? true : userDataService.hasValidEnterpriseId(),
    // Refetch on window focus for fresh data
    refetchOnWindowFocus: true,
    // Refetch on reconnect
    refetchOnReconnect: true,
  });


  // Enhanced create client mutation with optimistic updates
  const createClientMutation = useMutation({
    mutationFn: (client: CreateClientInput) => {
      return encryptedClientService.createClient(client);
    },
    onMutate: async (newClient) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.lists() });

      // Snapshot the previous value
      const previousClients = queryClient.getQueryData<PaginatedResponse<Client>>(QUERY_KEYS.lists());

      // Optimistically update the cache with a temporary client
      const optimisticClient: Client = {
        id: `temp-${Date.now()}`, // Temporary ID
        ...newClient,
        enterpriseId: newClient.enterpriseId || userDataService.getEnterpriseId() || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Update all client list queries
      queryClient.setQueriesData<PaginatedResponse<Client>>(
        { queryKey: QUERY_KEYS.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: [optimisticClient, ...old.data],
            pagination: {
              ...old.pagination,
              total: old.pagination.total + 1,
            },
          };
        }
      );

      // Show optimistic toast
      toast.success('Creating client...', {
        description: `Creating client "${newClient.name}"...`
      });

      // Return context for rollback
      return { previousClients, optimisticClient };
    },
    onSuccess: (newClient, variables, context) => {
      // Update the cache with the real client data
      queryClient.setQueriesData<PaginatedResponse<Client>>(
        { queryKey: QUERY_KEYS.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map(client => 
              client.id === context?.optimisticClient.id ? newClient : client
            ),
          };
        }
      );

      // Cache the new client individually
      storage.setItem(`client_${newClient.id}`, newClient, { 
        encrypt: true,
        expiry: 1000 * 60 * 60 * 24
      });
      
      // Remove draft from storage
      storage.removeItem(STORAGE_KEYS.draftClient);
      
      toast.success('Client created successfully', {
        description: `Client "${newClient.name}" has been created.`
      });
      
      // Invalidate related queries for fresh data
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats() });
    },
    onError: (error, variables, context) => {
      // Rollback optimistic update
      if (context?.previousClients) {
        queryClient.setQueriesData({ queryKey: QUERY_KEYS.lists() }, context.previousClients);
      }
      
      console.error('Error creating client:', error);
      toast.error('Error creating client', {
        description: error instanceof Error ? error.message : 'Failed to create client.'
      });
    }
  });

  // Enhanced update client mutation with optimistic updates
  const updateClientMutation = useMutation({
    mutationFn: ({ id, client }: { id: string; client: UpdateClientInput }) => {
      return encryptedClientService.updateClient(id, client);
    },
    onMutate: async ({ id, client }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.detail(id) });
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.lists() });

      // Snapshot the previous values
      const previousClient = queryClient.getQueryData<Client>(QUERY_KEYS.detail(id));
      const previousClients = queryClient.getQueryData<PaginatedResponse<Client>>(QUERY_KEYS.lists());

      // Optimistically update the client
      const optimisticClient: Client = {
        ...previousClient!,
        ...client,
        id,
        updatedAt: new Date().toISOString(),
      };

      // Update the detail cache
      queryClient.setQueryData(QUERY_KEYS.detail(id), optimisticClient);
      
      // Update all list caches
      queryClient.setQueriesData<PaginatedResponse<Client>>(
        { queryKey: QUERY_KEYS.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map(item => item.id === id ? optimisticClient : item),
          };
        }
      );

      // Show optimistic toast
      toast.success('Updating client...', {
        description: `Updating client "${client.name || previousClient?.name}"...`
      });

      // Return context for rollback
      return { previousClient, previousClients, optimisticClient };
    },
    onSuccess: (updatedClient, { id }, context) => {
      // Update caches with real data
      queryClient.setQueryData(QUERY_KEYS.detail(id), updatedClient);
      
      queryClient.setQueriesData<PaginatedResponse<Client>>(
        { queryKey: QUERY_KEYS.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map(item => item.id === id ? updatedClient : item),
          };
        }
      );

      // Cache the updated client
      storage.setItem(`client_${id}`, updatedClient, { 
        encrypt: true,
        expiry: 1000 * 60 * 60 * 24
      });
      
      // Remove edit draft from storage
      storage.removeItem(STORAGE_KEYS.editClient(id));
      
      toast.success('Client updated successfully', {
        description: `Client "${updatedClient.name}" has been updated.`
      });
      
      // Invalidate related queries for fresh data
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
    },
    onError: (error, { id }, context) => {
      // Rollback optimistic updates
      if (context?.previousClient) {
        queryClient.setQueryData(QUERY_KEYS.detail(id), context.previousClient);
      }
      if (context?.previousClients) {
        queryClient.setQueriesData({ queryKey: QUERY_KEYS.lists() }, context.previousClients);
      }
      
      console.error('Error updating client:', error);
      toast.error('Error updating client', {
        description: error instanceof Error ? error.message : 'Failed to update client.'
      });
    }
  });

  // Enhanced delete client mutation with optimistic updates
  const deleteClientMutation = useMutation({
    mutationFn: (id: string) => {
      return encryptedClientService.deleteClient(id);
    },
    onMutate: async (id) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.detail(id) });
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.lists() });

      // Snapshot the previous values
      const previousClient = queryClient.getQueryData<Client>(QUERY_KEYS.detail(id));
      const previousClients = queryClient.getQueryData<PaginatedResponse<Client>>(QUERY_KEYS.lists());

      // Optimistically remove the client from all caches
      queryClient.removeQueries({ queryKey: QUERY_KEYS.detail(id) });
      
      queryClient.setQueriesData<PaginatedResponse<Client>>(
        { queryKey: QUERY_KEYS.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.filter(item => item.id !== id),
            pagination: {
              ...old.pagination,
              total: Math.max(0, old.pagination.total - 1),
            },
          };
        }
      );

      // Show optimistic toast
      toast.success('Deleting client...', {
        description: `Deleting client "${previousClient?.name || 'Unknown'}"...`
      });

      // Return context for rollback
      return { previousClient, previousClients };
    },
    onSuccess: (_, id, context) => {
      // Remove related data from storage
      storage.removeItem(`client_${id}`);
      storage.removeItem(STORAGE_KEYS.editClient(id));
      
      toast.success('Client deleted successfully', {
        description: 'The client has been deleted.'
      });
      
      // Invalidate related queries for fresh data
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats() });
    },
    onError: (error, id, context) => {
      // Rollback optimistic updates
      if (context?.previousClient) {
        queryClient.setQueryData(QUERY_KEYS.detail(id), context.previousClient);
      }
      if (context?.previousClients) {
        queryClient.setQueriesData({ queryKey: QUERY_KEYS.lists() }, context.previousClients);
      }
      
      console.error('Error deleting client:', error);
      toast.error('Error deleting client', {
        description: error instanceof Error ? error.message : 'Failed to delete client.'
      });
    }
  });

  // For saving draft clients (won't be sent to server)
  const saveDraftClient = useCallback((client: Partial<CreateClientInput>) => {
    storage.setItem(STORAGE_KEYS.draftClient, client, { 
      storageType: 'local',
      expiry: 1000 * 60 * 60 * 24 * 7 // 7 days
    });
  }, []);

  // For retrieving draft clients
  const getDraftClient = useCallback(() => {
    return storage.getItem<Partial<CreateClientInput>>(STORAGE_KEYS.draftClient);
  }, []);

  // For clearing draft clients
  const clearDraftClient = useCallback(() => {
    storage.removeItem(STORAGE_KEYS.draftClient);
  }, []);

  // For saving in-progress edits
  const saveClientEdit = useCallback((id: string, client: Partial<UpdateClientInput>) => {
    storage.setItem(STORAGE_KEYS.editClient(id), client, { 
      storageType: 'local',
      expiry: 1000 * 60 * 60 * 24 * 7 // 7 days
    });
  }, []);

  // For retrieving in-progress edits
  const getClientEdit = useCallback((id: string) => {
    return storage.getItem<Partial<UpdateClientInput>>(STORAGE_KEYS.editClient(id));
  }, []);

  // For clearing in-progress edits
  const clearClientEdit = useCallback((id: string) => {
    storage.removeItem(STORAGE_KEYS.editClient(id));
  }, []);

  return {
    // Queries
    clientsQuery,
    
    // Mutations
    createClient: createClientMutation.mutate,
    updateClient: updateClientMutation.mutate,
    deleteClient: deleteClientMutation.mutate,
    
    // Additional mutation states for UI feedback
    isCreating: createClientMutation.isPending,
    isUpdating: updateClientMutation.isPending,
    isDeleting: deleteClientMutation.isPending,
    
    // Draft management
    saveDraftClient,
    getDraftClient,
    clearDraftClient,
    
    // Edit management
    saveClientEdit,
    getClientEdit,
    clearClientEdit,
  };
};

/**
 * Enhanced hook for fetching a single client by ID
 */
export const useClient = (id: string) => {
  return useQuery({
    queryKey: QUERY_KEYS.detail(id),
    queryFn: async () => {
      try {
        const client = await encryptedClientService.getClient(id);
        
        // Enhanced caching - cache individual client
        if (client) {
          storage.setItem(STORAGE_KEYS.clientDetail(id), client, { 
            encrypt: true,
            expiry: CACHE_TIMES.STORAGE_EXPIRY.CLIENT_DATA
          });
        }
        
        // Track cache performance
        CACHE_METRICS.trackCacheHit(STORAGE_KEYS.clientDetail(id), 'network');
        
        return client;
      } catch (error) {
        console.error(`Error fetching client ${id}:`, error);
        
        // Enhanced fallback - try cache first
        const cachedClient = storage.getItem<Client>(STORAGE_KEYS.clientDetail(id), { encrypt: true });
        if (cachedClient) {
          console.log(`Using cached client ${id} due to fetch error`);
          CACHE_METRICS.trackCacheHit(STORAGE_KEYS.clientDetail(id), 'storage');
          return cachedClient;
        }
        
        throw error;
      }
    },
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_DETAIL,
    gcTime: CACHE_TIMES.GC_TIMES.CLIENT_DETAIL,
    ...RETRY_CONFIG,
    // Enable query only if we have a valid ID
    enabled: !!id,
    // Refetch on window focus for fresh data
    refetchOnWindowFocus: true,
  });
};

/**
 * Enhanced hook for client statistics with better caching
 */
export const useClientStats = (enterpriseId?: string, options: { enabled?: boolean } = {}) => {
  return useQuery({
    queryKey: QUERY_KEYS.stats(enterpriseId),
    queryFn: async () => {
      try {
        const stats = await encryptedClientService.getClientStats();
        
        // Cache stats for offline access
        const cacheKey = enterpriseId ? `client_stats_${enterpriseId}` : 'client_stats';
        storage.setItem(cacheKey, stats, { 
          encrypt: true,
          expiry: 1000 * 60 * 60 * 24 // 24 hours
        });
        
        return stats;
      } catch (error) {
        console.error('Error fetching client stats:', error);
        
        // Try to get from cache in case of error
        const cacheKey = enterpriseId ? `client_stats_${enterpriseId}` : 'client_stats';
        const cachedStats = storage.getItem<ClientStats>(cacheKey, { encrypt: true });
        if (cachedStats) {
          console.log('Using cached client stats due to fetch error');
          return cachedStats;
        }
        
        throw error;
      }
    },
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_STATS,
    gcTime: CACHE_TIMES.GC_TIMES.CLIENT_STATS,
    ...RETRY_CONFIG,
    enabled: options.enabled !== false, // Allow explicit disable
    // Refetch on window focus for fresh data
    refetchOnWindowFocus: true,
  });
};

/**
 * Enhanced hook for client search with better caching
 */
export const useClientSearch = (query: string, params: ClientQueryParams = {}) => {
  return useQuery({
    queryKey: QUERY_KEYS.search(query, params),
    queryFn: async () => {
      try {
        const results = await encryptedClientService.searchClients(query, params);
        
        // Cache search results for faster subsequent searches
        const cacheKey = `search_${query}_${JSON.stringify(params)}`;
        storage.setItem(cacheKey, results, { 
          encrypt: true,
          expiry: 1000 * 60 * 60 * 2 // 2 hours
        });
        
        return results;
      } catch (error) {
        console.error('Error searching clients:', error);
        
        // Try to get from cache in case of error
        const cacheKey = `search_${query}_${JSON.stringify(params)}`;
        const cachedResults = storage.getItem<PaginatedResponse<Client>>(cacheKey, { encrypt: true });
        if (cachedResults) {
          console.log('Using cached search results due to fetch error');
          return cachedResults;
        }
        
        throw error;
      }
    },
    enabled: query && query.trim().length >= 2,
    staleTime: CACHE_TIMES.STALE_TIMES.SEARCH_RESULTS,
    gcTime: CACHE_TIMES.GC_TIMES.SEARCH_RESULTS,
    ...RETRY_CONFIG,
  });
};

/**
 * Enhanced hook for bulk operations with optimistic updates
 */
export const useBulkClientOperations = () => {
  const queryClient = useQueryClient();
  
  const bulkCreateMutation = useMutation({
    mutationFn: (clients: CreateClientInput[]) => encryptedClientService.bulkCreateClients(clients),
    onMutate: async (clients) => {
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.lists() });
      
      const previousClients = queryClient.getQueryData<PaginatedResponse<Client>>(QUERY_KEYS.lists());
      
      // Optimistically add all clients
      const optimisticClients: Client[] = clients.map((client, index) => ({
        id: `temp-bulk-${Date.now()}-${index}`,
        ...client,
        enterpriseId: client.enterpriseId || userDataService.getEnterpriseId() || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }));

      queryClient.setQueriesData<PaginatedResponse<Client>>(
        { queryKey: QUERY_KEYS.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: [...optimisticClients, ...old.data],
            pagination: {
              ...old.pagination,
              total: old.pagination.total + clients.length,
            },
          };
        }
      );

      toast.success('Creating clients...', {
        description: `Creating ${clients.length} clients...`
      });

      return { previousClients, optimisticClients };
    },
    onSuccess: (result, variables, context) => {
      const successCount = Array.isArray(result) ? result.length : (result as any).success || 0;
      toast.success('Bulk create completed', {
        description: `Successfully created ${successCount} clients.`
      });
      
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats() });
    },
    onError: (error, variables, context) => {
      if (context?.previousClients) {
        queryClient.setQueriesData({ queryKey: QUERY_KEYS.lists() }, context.previousClients);
      }
      
      toast.error('Bulk create failed', {
        description: error instanceof Error ? error.message : 'Failed to create clients.'
      });
    },
  });
  
  const bulkUpdateMutation = useMutation({
    mutationFn: (updates: Array<{ id: string; data: UpdateClientInput }>) => 
      encryptedClientService.bulkUpdateClients(updates),
    onMutate: async (updates) => {
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.lists() });
      
      const previousClients = queryClient.getQueryData<PaginatedResponse<Client>>(QUERY_KEYS.lists());
      
      // Optimistically update clients
      queryClient.setQueriesData<PaginatedResponse<Client>>(
        { queryKey: QUERY_KEYS.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map(client => {
              const update = updates.find(u => u.id === client.id);
              return update ? { ...client, ...update.data, updatedAt: new Date().toISOString() } : client;
            }),
          };
        }
      );

      toast.success('Updating clients...', {
        description: `Updating ${updates.length} clients...`
      });

      return { previousClients };
    },
    onSuccess: (result, variables, context) => {
      const successCount = Array.isArray(result) ? result.length : (result as any).success || 0;
      toast.success('Bulk update completed', {
        description: `Successfully updated ${successCount} clients.`
      });
      
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
    },
    onError: (error, variables, context) => {
      if (context?.previousClients) {
        queryClient.setQueriesData({ queryKey: QUERY_KEYS.lists() }, context.previousClients);
      }
      
      toast.error('Bulk update failed', {
        description: error instanceof Error ? error.message : 'Failed to update clients.'
      });
    },
  });
  
  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) => clientService.bulkDeleteClients(ids),
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.lists() });
      
      const previousClients = queryClient.getQueryData<PaginatedResponse<Client>>(QUERY_KEYS.lists());
      
      // Optimistically remove clients
      queryClient.setQueriesData<PaginatedResponse<Client>>(
        { queryKey: QUERY_KEYS.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.filter(client => !ids.includes(client.id)),
            pagination: {
              ...old.pagination,
              total: Math.max(0, old.pagination.total - ids.length),
            },
          };
        }
      );

      // Remove individual client queries
      ids.forEach(id => {
        queryClient.removeQueries({ queryKey: QUERY_KEYS.detail(id) });
        storage.removeItem(`client_${id}`);
        storage.removeItem(STORAGE_KEYS.editClient(id));
      });

      toast.success('Deleting clients...', {
        description: `Deleting ${ids.length} clients...`
      });

      return { previousClients };
    },
    onSuccess: (result, variables, context) => {
      toast.success('Bulk delete completed', {
        description: `Successfully deleted ${result.success} clients.`
      });
      
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats() });
    },
    onError: (error, variables, context) => {
      if (context?.previousClients) {
        queryClient.setQueriesData({ queryKey: QUERY_KEYS.lists() }, context.previousClients);
      }
      
      toast.error('Bulk delete failed', {
        description: error instanceof Error ? error.message : 'Failed to delete clients.'
      });
    },
  });
  
  return {
    bulkCreate: bulkCreateMutation.mutate,
    bulkUpdate: bulkUpdateMutation.mutate,
    bulkDelete: bulkDeleteMutation.mutate,
    isBulkCreating: bulkCreateMutation.isPending,
    isBulkUpdating: bulkUpdateMutation.isPending,
    isBulkDeleting: bulkDeleteMutation.isPending,
  };
};

/**
 * Enhanced hook for client export with caching
 */
export const useClientExport = () => {
  const exportMutation = useMutation({
    mutationFn: async (params: ClientQueryParams = {}) => {
      try {
        const blob = await encryptedClientService.exportClients(params);
        
        // Cache export metadata for tracking
        const exportKey = `export_${Date.now()}_${JSON.stringify(params)}`;
        storage.setItem(exportKey, {
          timestamp: new Date().toISOString(),
          params,
          size: blob.size,
        }, { 
          storageType: 'local',
          expiry: 1000 * 60 * 60 * 24 * 7 // 7 days
        });
        
        return blob;
      } catch (error) {
        console.error('Error exporting clients:', error);
        throw error;
      }
    },
    onSuccess: (blob, params) => {
      toast.success('Export completed', {
        description: `Client data exported successfully (${(blob.size / 1024).toFixed(1)} KB)`
      });
    },
    onError: (error) => {
      toast.error('Export failed', {
        description: error instanceof Error ? error.message : 'Failed to export client data'
      });
    },
  });
  
  return {
    exportClients: exportMutation.mutate,
    isExporting: exportMutation.isPending,
    exportError: exportMutation.error,
  };
};

/**
 * Enhanced hook for enterprise-specific client management (superadmin only)
 */
export const useEnterpriseClients = (
  enterpriseId: string,
  options: ClientQueryParams & { enabled?: boolean } = {}
) => {
  const queryClient = useQueryClient();
  
  // Extract enabled flag and params
  const { enabled, ...params } = options;
  
  // Enterprise clients query with enhanced caching
  const enterpriseClientsQuery = useQuery({
    queryKey: [...QUERY_KEYS.lists(), 'enterprise', enterpriseId, params],
    queryFn: async (): Promise<PaginatedResponse<Client>> => {
      try {
        if (!enterpriseId || enterpriseId.trim().length === 0) {
          throw new Error('Enterprise ID is required for enterprise client queries');
        }

        const response = await encryptedClientService.getClientsByEnterprise(enterpriseId, params);
        
        // Enhanced caching strategy for enterprise-specific data
        const cacheKey = `enterprise_clients_${enterpriseId}_${JSON.stringify(params)}`;
        storage.setItem(cacheKey, response.data, { 
          encrypt: true, 
          expiry: CACHE_TIMES.STORAGE_EXPIRY.CLIENT_DATA
        });
        
        // Cache individual clients for faster detail access
        response.data.forEach(client => {
          storage.setItem(STORAGE_KEYS.clientDetail(client.id), client, { 
            encrypt: true,
            expiry: CACHE_TIMES.STORAGE_EXPIRY.CLIENT_DATA
          });
        });
        
        // Track cache performance
        CACHE_METRICS.trackCacheHit(cacheKey, 'network');
        
        return response;
      } catch (error) {
        console.error(`Error fetching enterprise clients for ${enterpriseId}:`, error);
        
        // Enhanced fallback strategy for enterprise data
        const cacheKey = `enterprise_clients_${enterpriseId}_${JSON.stringify(params)}`;
        const cachedClients = storage.getItem<Client[]>(cacheKey, { encrypt: true });
        
        if (cachedClients) {
          console.log(`Using cached enterprise clients for ${enterpriseId} due to fetch error`);
          CACHE_METRICS.trackCacheHit(cacheKey, 'storage');
          return {
            data: cachedClients,
            pagination: {
              page: params.page || 1,
              limit: params.limit || 20,
              total: cachedClients.length,
              totalPages: 1,
              hasNext: false,
              hasPrevious: false,
            },
          };
        }
        
        // Return empty response as fallback
        return {
          data: [],
          pagination: {
            page: params.page || 1,
            limit: params.limit || 20,
            total: 0,
            totalPages: 0,
            hasNext: false,
            hasPrevious: false,
          },
        };
      }
    },
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_LIST,
    gcTime: CACHE_TIMES.GC_TIMES.CLIENT_LIST,
    ...RETRY_CONFIG,
    // Enable query only if we have a valid enterprise ID and explicit enabled flag
    enabled: enabled !== false && !!enterpriseId && enterpriseId.trim().length > 0,
    // Refetch on window focus for fresh data
    refetchOnWindowFocus: true,
    // Refetch on reconnect
    refetchOnReconnect: true,
  });

  // Enterprise-specific client statistics
  const enterpriseStatsQuery = useQuery({
    queryKey: [...QUERY_KEYS.stats(), 'enterprise', enterpriseId],
    queryFn: async () => {
      try {
        const stats = await encryptedClientService.getClientStats();
        
        // Cache stats for offline access
        const cacheKey = `enterprise_client_stats_${enterpriseId}`;
        storage.setItem(cacheKey, stats, { 
          encrypt: true,
          expiry: 1000 * 60 * 60 * 24 // 24 hours
        });
        
        return stats;
      } catch (error) {
        console.error(`Error fetching enterprise client stats for ${enterpriseId}:`, error);
        
        // Try to get from cache in case of error
        const cacheKey = `enterprise_client_stats_${enterpriseId}`;
        const cachedStats = storage.getItem<ClientStats>(cacheKey, { encrypt: true });
        if (cachedStats) {
          console.log(`Using cached enterprise client stats for ${enterpriseId} due to fetch error`);
          return cachedStats;
        }
        
        throw error;
      }
    },
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_STATS,
    gcTime: CACHE_TIMES.GC_TIMES.CLIENT_STATS,
    ...RETRY_CONFIG,
    enabled: enabled !== false && !!enterpriseId && enterpriseId.trim().length > 0,
    refetchOnWindowFocus: true,
  });

  // Invalidate enterprise-specific queries
  const invalidateEnterpriseQueries = useCallback(() => {
    queryClient.invalidateQueries({ 
      queryKey: [...QUERY_KEYS.lists(), 'enterprise', enterpriseId] 
    });
    queryClient.invalidateQueries({ 
      queryKey: [...QUERY_KEYS.stats(), 'enterprise', enterpriseId] 
    });
  }, [queryClient, enterpriseId]);

  return {
    // Queries
    enterpriseClientsQuery,
    enterpriseStatsQuery,
    
    // Data accessors
    clients: enterpriseClientsQuery.data?.data || [],
    pagination: enterpriseClientsQuery.data?.pagination,
    stats: enterpriseStatsQuery.data,
    
    // Loading states
    isLoading: enterpriseClientsQuery.isLoading,
    isStatsLoading: enterpriseStatsQuery.isLoading,
    isError: enterpriseClientsQuery.isError || enterpriseStatsQuery.isError,
    error: enterpriseClientsQuery.error || enterpriseStatsQuery.error,
    
    // Actions
    refetch: enterpriseClientsQuery.refetch,
    refetchStats: enterpriseStatsQuery.refetch,
    invalidateEnterpriseQueries,
  };
};

/**
 * Cache management utilities
 */
export const useClientCacheManagement = () => {
  const queryClient = useQueryClient();
  
  const clearAllCache = useCallback(() => {
    // Clear React Query cache
    queryClient.clear();
    
    // Clear localStorage cache
    const keysToRemove = Object.keys(localStorage).filter(key => 
      key.startsWith('client_') || 
      key.startsWith('cached_clients') || 
      key.startsWith('client_stats') ||
      key.startsWith('search_') ||
      key.startsWith('export_') ||
      key.startsWith('draft_client') ||
      key.startsWith('edit_client_')
    );
    
    keysToRemove.forEach(key => {
      localStorage.removeItem(key);
    });
    
    toast.success('Cache cleared', {
      description: 'All client data cache has been cleared.'
    });
  }, [queryClient]);
  
  const clearExpiredCache = useCallback(() => {
    // This would be called periodically to clean up expired cache entries
    const now = Date.now();
    const keysToCheck = Object.keys(localStorage).filter(key => 
      key.startsWith('client_') || 
      key.startsWith('cached_clients') || 
      key.startsWith('client_stats') ||
      key.startsWith('search_')
    );
    
    let clearedCount = 0;
    keysToCheck.forEach(key => {
      try {
        const item = localStorage.getItem(key);
        if (item) {
          const parsed = JSON.parse(item);
          if (parsed.expiry && parsed.expiry < now) {
            localStorage.removeItem(key);
            clearedCount++;
          }
        }
      } catch (error) {
        // If we can't parse the item, remove it
        localStorage.removeItem(key);
        clearedCount++;
      }
    });
    
    if (clearedCount > 0) {
      console.log(`Cleared ${clearedCount} expired cache entries`);
    }
  }, []);
  
  const getCacheStats = useCallback(() => {
    const stats = {
      totalEntries: 0,
      totalSize: 0,
      byType: {
        clients: 0,
        stats: 0,
        search: 0,
        exports: 0,
        drafts: 0,
      }
    };
    
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith('client_') || key.startsWith('cached_clients')) {
        stats.byType.clients++;
      } else if (key.startsWith('client_stats')) {
        stats.byType.stats++;
      } else if (key.startsWith('search_')) {
        stats.byType.search++;
      } else if (key.startsWith('export_')) {
        stats.byType.exports++;
      } else if (key.startsWith('draft_client') || key.startsWith('edit_client_')) {
        stats.byType.drafts++;
      }
      
      if (key.startsWith('client_') || key.startsWith('cached_clients') || 
          key.startsWith('client_stats') || key.startsWith('search_') ||
          key.startsWith('export_') || key.startsWith('draft_client') ||
          key.startsWith('edit_client_')) {
        stats.totalEntries++;
        const item = localStorage.getItem(key);
        if (item) {
          stats.totalSize += item.length;
        }
      }
    });
    
    return stats;
  }, []);
  
  return {
    clearAllCache,
    clearExpiredCache,
    getCacheStats,
  };
};

/**
 * Hook for advanced client filtering with pagination (NEW - Phase 6)
 * Uses the POST /filter endpoint for complex queries
 */
export const useClientFilter = (filterRequest: {
  page?: number;
  size?: number;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
  clientType?: string;
  industry?: string;
  tags?: string[];
  minBalance?: number;
  maxBalance?: number;
  searchQuery?: string;
  includeInactive?: boolean;
} = {}, options: { enabled?: boolean } = {}) => {
  const queryClient = useQueryClient();
  
  const filterQuery = useQuery({
    queryKey: [...QUERY_KEYS.lists(), 'filter', filterRequest],
    queryFn: () => clientService.filterClients(filterRequest),
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_LIST,
    gcTime: CACHE_TIMES.GC_TIMES.CLIENT_LIST,
    ...RETRY_CONFIG,
    enabled: options.enabled !== false,
    refetchOnWindowFocus: false, // Don't refetch on focus for filtered results
  });
  
  return {
    // Data
    clients: filterQuery.data?.content || [],
    pageNumber: filterQuery.data?.pageNumber || 0,
    pageSize: filterQuery.data?.pageSize || 20,
    totalElements: filterQuery.data?.totalElements || 0,
    totalPages: filterQuery.data?.totalPages || 0,
    first: filterQuery.data?.first || true,
    last: filterQuery.data?.last || false,
    hasNext: filterQuery.data?.hasNext || false,
    hasPrevious: filterQuery.data?.hasPrevious || false,
    
    // States
    isLoading: filterQuery.isLoading,
    isError: filterQuery.isError,
    error: filterQuery.error,
    
    // Actions
    refetch: filterQuery.refetch,
  };
}; 