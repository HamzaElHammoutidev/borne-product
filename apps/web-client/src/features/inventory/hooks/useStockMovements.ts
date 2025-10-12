import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import stockMovementService, {
  StockMovement,
  RecordStockMovementRequest,
  StockMovementFilterRequest,
} from '../services/stockMovementService';

/**
 * Query keys for stock movements
 */
const QUERY_KEYS = {
  all: ['inventory', 'stock-movements'] as const,
  lists: () => [...QUERY_KEYS.all, 'list'] as const,
  list: (businessId: string, page: number, size: number) => [...QUERY_KEYS.lists(), businessId, page, size] as const,
  details: () => [...QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string, businessId: string) => [...QUERY_KEYS.details(), id, businessId] as const,
  itemMovements: (itemId: string, businessId: string) => [...QUERY_KEYS.all, 'item', itemId, businessId] as const,
  warehouseMovements: (warehouseId: string, businessId: string) => [...QUERY_KEYS.all, 'warehouse', warehouseId, businessId] as const,
  filtered: (filter: StockMovementFilterRequest, businessId: string) => [...QUERY_KEYS.all, 'filter', filter, businessId] as const,
};

/**
 * Hook for fetching stock movements with pagination
 */
export const useStockMovements = (businessId: string, page = 0, size = 20) => {
  const queryClient = useQueryClient();

  const movementsQuery = useQuery({
    queryKey: QUERY_KEYS.list(businessId, page, size),
    queryFn: () => stockMovementService.getMovements(businessId, page, size),
    enabled: !!businessId,
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
  });

  // Record movement mutation
  const recordMutation = useMutation({
    mutationFn: (data: RecordStockMovementRequest) =>
      stockMovementService.recordMovement(data, businessId),
    onSuccess: () => {
      // Invalidate all movement queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.all });
      // Invalidate stock levels
      queryClient.invalidateQueries({ queryKey: ['inventory', 'items'] });
      queryClient.invalidateQueries({ queryKey: ['inventory', 'warehouses'] });
    },
  });

  return {
    movements: movementsQuery.data || [],
    isLoading: movementsQuery.isLoading,
    isError: movementsQuery.isError,
    error: movementsQuery.error,
    refetch: movementsQuery.refetch,

    // Mutation
    recordMovement: recordMutation.mutate,
    isRecording: recordMutation.isPending,
  };
};

/**
 * Hook for fetching movements for a specific item
 */
export const useItemMovements = (itemId: string, businessId: string) => {
  const movementsQuery = useQuery({
    queryKey: QUERY_KEYS.itemMovements(itemId, businessId),
    queryFn: () => stockMovementService.getItemMovements(itemId, businessId),
    enabled: !!itemId && !!businessId,
    staleTime: 1000 * 60 * 3,
  });

  return {
    movements: movementsQuery.data || [],
    isLoading: movementsQuery.isLoading,
    isError: movementsQuery.isError,
    error: movementsQuery.error,
    refetch: movementsQuery.refetch,
  };
};

/**
 * Hook for fetching movements for a specific warehouse
 */
export const useWarehouseMovements = (warehouseId: string, businessId: string) => {
  const movementsQuery = useQuery({
    queryKey: QUERY_KEYS.warehouseMovements(warehouseId, businessId),
    queryFn: () => stockMovementService.getWarehouseMovements(warehouseId, businessId),
    enabled: !!warehouseId && !!businessId,
    staleTime: 1000 * 60 * 3,
  });

  return {
    movements: movementsQuery.data || [],
    isLoading: movementsQuery.isLoading,
    isError: movementsQuery.isError,
    error: movementsQuery.error,
    refetch: movementsQuery.refetch,
  };
};

/**
 * Hook for filtering stock movements
 */
export const useFilteredStockMovements = (filter: StockMovementFilterRequest, businessId: string) => {
  const filterQuery = useQuery({
    queryKey: QUERY_KEYS.filtered(filter, businessId),
    queryFn: () => stockMovementService.filterMovements(filter, businessId),
    enabled: !!businessId,
    staleTime: 1000 * 60 * 2,
  });

  return {
    movements: filterQuery.data || [],
    isLoading: filterQuery.isLoading,
    isError: filterQuery.isError,
    error: filterQuery.error,
    refetch: filterQuery.refetch,
  };
};

