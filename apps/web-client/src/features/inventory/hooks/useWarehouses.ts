import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import warehouseService, {
  WarehouseLocation,
  CreateWarehouseRequest,
  UpdateWarehouseRequest,
  StockLevelResponse,
} from '../services/warehouseService';

/**
 * Query keys for warehouses
 */
const QUERY_KEYS = {
  all: ['inventory', 'warehouses'] as const,
  lists: () => [...QUERY_KEYS.all, 'list'] as const,
  list: (businessId: string, isActive?: boolean) => [...QUERY_KEYS.lists(), businessId, isActive] as const,
  details: () => [...QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string, businessId: string) => [...QUERY_KEYS.details(), id, businessId] as const,
  stockLevels: (warehouseId: string, businessId: string) => [...QUERY_KEYS.all, 'stock-levels', warehouseId, businessId] as const,
};

/**
 * Hook for fetching warehouses list
 */
export const useWarehouses = (businessId: string, isActive?: boolean) => {
  const queryClient = useQueryClient();

  const warehousesQuery = useQuery({
    queryKey: QUERY_KEYS.list(businessId, isActive),
    queryFn: () => warehouseService.getWarehouses(businessId, isActive),
    enabled: !!businessId,
    staleTime: 1000 * 60 * 10, // 10 minutes (warehouses change infrequently)
    gcTime: 1000 * 60 * 60, // 1 hour
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: CreateWarehouseRequest) =>
      warehouseService.createWarehouse(data, businessId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateWarehouseRequest }) =>
      warehouseService.updateWarehouse(id, data, businessId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(variables.id, businessId) });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => warehouseService.deleteWarehouse(id, businessId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
    },
  });

  // Set primary mutation
  const setPrimaryMutation = useMutation({
    mutationFn: (id: string) => warehouseService.setPrimaryWarehouse(id, businessId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
    },
  });

  return {
    warehouses: warehousesQuery.data || [],
    isLoading: warehousesQuery.isLoading,
    isError: warehousesQuery.isError,
    error: warehousesQuery.error,
    refetch: warehousesQuery.refetch,

    // Mutations
    createWarehouse: createMutation.mutate,
    updateWarehouse: updateMutation.mutate,
    deleteWarehouse: deleteMutation.mutate,
    setPrimaryWarehouse: setPrimaryMutation.mutate,

    // Mutation states
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isSettingPrimary: setPrimaryMutation.isPending,
  };
};

/**
 * Hook for fetching warehouse stock levels
 */
export const useWarehouseStockLevels = (warehouseId: string, businessId: string) => {
  const stockLevelsQuery = useQuery({
    queryKey: QUERY_KEYS.stockLevels(warehouseId, businessId),
    queryFn: () => warehouseService.getWarehouseStockLevels(warehouseId, businessId),
    enabled: !!warehouseId && !!businessId,
    staleTime: 1000 * 60 * 3, // 3 minutes
  });

  return {
    stockLevels: stockLevelsQuery.data || [],
    isLoading: stockLevelsQuery.isLoading,
    isError: stockLevelsQuery.isError,
    error: stockLevelsQuery.error,
    refetch: stockLevelsQuery.refetch,
  };
};

