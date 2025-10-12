import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import inventoryItemService, {
  InventoryItem,
  CreateInventoryItemRequest,
  UpdateInventoryItemRequest,
  InventoryItemStats,
} from '../services/inventoryItemService';

/**
 * Query keys for inventory items
 */
const QUERY_KEYS = {
  all: ['inventory', 'items'] as const,
  lists: () => [...QUERY_KEYS.all, 'list'] as const,
  list: (businessId: string, isActive?: boolean) => [...QUERY_KEYS.lists(), businessId, isActive] as const,
  details: () => [...QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string, businessId: string) => [...QUERY_KEYS.details(), id, businessId] as const,
  search: (query: string, businessId: string) => [...QUERY_KEYS.all, 'search', query, businessId] as const,
  lowStock: (businessId: string) => [...QUERY_KEYS.all, 'low-stock', businessId] as const,
  stats: (businessId: string) => [...QUERY_KEYS.all, 'stats', businessId] as const,
};

/**
 * Hook for fetching inventory items list
 */
export const useInventoryItems = (businessId: string, isActive?: boolean) => {
  const queryClient = useQueryClient();

  const itemsQuery = useQuery({
    queryKey: QUERY_KEYS.list(businessId, isActive),
    queryFn: () => inventoryItemService.getItems(businessId, isActive),
    enabled: !!businessId,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 30, // 30 minutes
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: CreateInventoryItemRequest) => 
      inventoryItemService.createItem(data, businessId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats(businessId) });
    },
    onError: (error) => {
      console.error('Error creating inventory item:', error);
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateInventoryItemRequest }) =>
      inventoryItemService.updateItem(id, data, businessId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(variables.id, businessId) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats(businessId) });
    },
    onError: (error) => {
      console.error('Error updating inventory item:', error);
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => inventoryItemService.deleteItem(id, businessId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats(businessId) });
    },
    onError: (error) => {
      console.error('Error deleting inventory item:', error);
    },
  });

  return {
    // Query data
    items: itemsQuery.data || [],
    isLoading: itemsQuery.isLoading,
    isError: itemsQuery.isError,
    error: itemsQuery.error,
    refetch: itemsQuery.refetch,

    // Mutations
    createItem: createMutation.mutate,
    updateItem: updateMutation.mutate,
    deleteItem: deleteMutation.mutate,

    // Mutation states
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
};

/**
 * Hook for fetching a single inventory item
 */
export const useInventoryItem = (itemId: string, businessId: string) => {
  const queryClient = useQueryClient();

  const itemQuery = useQuery({
    queryKey: QUERY_KEYS.detail(itemId, businessId),
    queryFn: () => inventoryItemService.getItem(itemId, businessId),
    enabled: !!itemId && !!businessId,
    staleTime: 1000 * 60 * 5,
  });

  return {
    item: itemQuery.data,
    isLoading: itemQuery.isLoading,
    isError: itemQuery.isError,
    error: itemQuery.error,
    refetch: itemQuery.refetch,
  };
};

/**
 * Hook for searching inventory items
 */
export const useInventorySearch = (query: string, businessId: string) => {
  const searchQuery = useQuery({
    queryKey: QUERY_KEYS.search(query, businessId),
    queryFn: () => inventoryItemService.searchItems(query, businessId),
    enabled: !!query && query.length >= 2 && !!businessId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  return {
    items: searchQuery.data || [],
    isLoading: searchQuery.isLoading,
    isError: searchQuery.isError,
    error: searchQuery.error,
  };
};

/**
 * Hook for fetching low stock items
 */
export const useLowStockItems = (businessId: string) => {
  const lowStockQuery = useQuery({
    queryKey: QUERY_KEYS.lowStock(businessId),
    queryFn: () => inventoryItemService.getLowStockItems(businessId),
    enabled: !!businessId,
    staleTime: 1000 * 60 * 3, // 3 minutes
    refetchInterval: 1000 * 60 * 5, // Auto-refresh every 5 minutes
  });

  return {
    lowStockItems: lowStockQuery.data || [],
    isLoading: lowStockQuery.isLoading,
    isError: lowStockQuery.isError,
    error: lowStockQuery.error,
    refetch: lowStockQuery.refetch,
  };
};

/**
 * Hook for fetching inventory statistics
 */
export const useInventoryStats = (businessId: string) => {
  const statsQuery = useQuery({
    queryKey: QUERY_KEYS.stats(businessId),
    queryFn: () => inventoryItemService.getItemStats(businessId),
    enabled: !!businessId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  return {
    stats: statsQuery.data,
    isLoading: statsQuery.isLoading,
    isError: statsQuery.isError,
    error: statsQuery.error,
    refetch: statsQuery.refetch,
  };
};

