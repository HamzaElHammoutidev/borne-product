import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import inventoryTransferService, {
  InventoryTransfer,
  InitiateTransferRequest,
  TransferStatus,
  TransferTrackingResponse,
} from '../services/inventoryTransferService';

/**
 * Query keys for inventory transfers
 */
const QUERY_KEYS = {
  all: ['inventory', 'transfers'] as const,
  lists: () => [...QUERY_KEYS.all, 'list'] as const,
  list: (businessId: string, status?: TransferStatus) => [...QUERY_KEYS.lists(), businessId, status] as const,
  details: () => [...QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string, businessId: string) => [...QUERY_KEYS.details(), id, businessId] as const,
  pending: (businessId: string) => [...QUERY_KEYS.all, 'pending', businessId] as const,
  tracking: (id: string, businessId: string) => [...QUERY_KEYS.all, 'tracking', id, businessId] as const,
};

/**
 * Hook for fetching inventory transfers
 */
export const useInventoryTransfers = (businessId: string, status?: TransferStatus) => {
  const queryClient = useQueryClient();

  const transfersQuery = useQuery({
    queryKey: QUERY_KEYS.list(businessId, status),
    queryFn: () => inventoryTransferService.getTransfers(businessId, status),
    enabled: !!businessId,
    staleTime: 1000 * 60 * 3, // 3 minutes
    gcTime: 1000 * 60 * 15, // 15 minutes
  });

  // Initiate transfer mutation
  const initiateMutation = useMutation({
    mutationFn: (data: InitiateTransferRequest) =>
      inventoryTransferService.initiateTransfer(data, businessId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.pending(businessId) });
      // Invalidate stock levels as they're affected by reservation
      queryClient.invalidateQueries({ queryKey: ['inventory', 'warehouses'] });
    },
  });

  // Complete transfer mutation
  const completeMutation = useMutation({
    mutationFn: (transferId: string) =>
      inventoryTransferService.completeTransfer(transferId, businessId),
    onSuccess: (_, transferId) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(transferId, businessId) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.pending(businessId) });
      // Invalidate stock movements and levels as they're affected
      queryClient.invalidateQueries({ queryKey: ['inventory', 'stock-movements'] });
      queryClient.invalidateQueries({ queryKey: ['inventory', 'warehouses'] });
    },
  });

  // Cancel transfer mutation
  const cancelMutation = useMutation({
    mutationFn: ({ transferId, reason }: { transferId: string; reason: string }) =>
      inventoryTransferService.cancelTransfer(transferId, reason, businessId),
    onSuccess: (_, { transferId }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(transferId, businessId) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.pending(businessId) });
      // Invalidate stock levels as reserved stock is released
      queryClient.invalidateQueries({ queryKey: ['inventory', 'warehouses'] });
    },
  });

  return {
    transfers: transfersQuery.data || [],
    isLoading: transfersQuery.isLoading,
    isError: transfersQuery.isError,
    error: transfersQuery.error,
    refetch: transfersQuery.refetch,

    // Mutations
    initiateTransfer: initiateMutation.mutate,
    completeTransfer: completeMutation.mutate,
    cancelTransfer: cancelMutation.mutate,

    // Mutation states
    isInitiating: initiateMutation.isPending,
    isCompleting: completeMutation.isPending,
    isCancelling: cancelMutation.isPending,
  };
};

/**
 * Hook for fetching pending transfers
 */
export const usePendingTransfers = (businessId: string) => {
  const pendingQuery = useQuery({
    queryKey: QUERY_KEYS.pending(businessId),
    queryFn: () => inventoryTransferService.getPendingTransfers(businessId),
    enabled: !!businessId,
    staleTime: 1000 * 60 * 2, // 2 minutes
    refetchInterval: 1000 * 60 * 3, // Auto-refresh every 3 minutes
  });

  return {
    pendingTransfers: pendingQuery.data || [],
    isLoading: pendingQuery.isLoading,
    isError: pendingQuery.isError,
    error: pendingQuery.error,
    refetch: pendingQuery.refetch,
  };
};

/**
 * Hook for tracking a transfer
 */
export const useTransferTracking = (transferId: string, businessId: string) => {
  const trackingQuery = useQuery({
    queryKey: QUERY_KEYS.tracking(transferId, businessId),
    queryFn: () => inventoryTransferService.trackTransfer(transferId, businessId),
    enabled: !!transferId && !!businessId,
    staleTime: 1000 * 60 * 1, // 1 minute
    refetchInterval: 1000 * 30, // Auto-refresh every 30 seconds for active transfers
  });

  return {
    tracking: trackingQuery.data,
    isLoading: trackingQuery.isLoading,
    isError: trackingQuery.isError,
    error: trackingQuery.error,
    refetch: trackingQuery.refetch,
  };
};

