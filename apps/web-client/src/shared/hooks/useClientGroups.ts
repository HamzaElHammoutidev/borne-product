import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import clientGroupService, {
  ClientGroup,
  GroupMember,
  CreateGroupRequest,
  UpdateGroupRequest,
} from '../services/clientGroupService';
import { CACHE_TIMES, RETRY_CONFIG } from '../config/cacheConfig';

/**
 * Query key factory for client groups
 */
const groupKeys = {
  all: ['clientGroups'] as const,
  lists: () => [...groupKeys.all, 'list'] as const,
  list: () => [...groupKeys.lists()] as const,
  details: () => [...groupKeys.all, 'detail'] as const,
  detail: (groupId: string) => [...groupKeys.details(), groupId] as const,
  members: (groupId: string) => [...groupKeys.all, 'members', groupId] as const,
};

/**
 * Hook for managing client groups
 */
export const useClientGroups = (options: { enabled?: boolean } = {}) => {
  const queryClient = useQueryClient();

  // Query for fetching all groups
  const groupsQuery = useQuery({
    queryKey: groupKeys.list(),
    queryFn: () => clientGroupService.getGroups(),
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_LIST,
    gcTime: CACHE_TIMES.GC_TIMES.CLIENT_LIST,
    ...RETRY_CONFIG,
    enabled: options.enabled !== false,
    refetchOnWindowFocus: true,
  });

  // Mutation for creating a group
  const createGroupMutation = useMutation({
    mutationFn: (groupData: CreateGroupRequest) => 
      clientGroupService.createGroup(groupData),
    onMutate: async (newGroup) => {
      await queryClient.cancelQueries({ queryKey: groupKeys.list() });
      
      const previousGroups = queryClient.getQueryData<ClientGroup[]>(groupKeys.list());
      
      // Optimistic update
      const optimisticGroup: ClientGroup = {
        id: `temp-${Date.now()}`,
        businessId: '',
        name: newGroup.name,
        description: newGroup.description,
        groupType: newGroup.groupType || 'MANUAL',
        color: newGroup.color,
        icon: newGroup.icon,
        tags: newGroup.tags,
        memberCount: 0,
        sortOrder: newGroup.sortOrder || 0,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      
      queryClient.setQueryData<ClientGroup[]>(
        groupKeys.list(),
        (old) => old ? [...old, optimisticGroup] : [optimisticGroup]
      );
      
      return { previousGroups };
    },
    onSuccess: (newGroup, variables, context) => {
      // Replace optimistic with real data
      queryClient.setQueryData<ClientGroup[]>(
        groupKeys.list(),
        (old) => old?.map(g => 
          g.id.startsWith('temp-') ? newGroup : g
        )
      );
      
      queryClient.invalidateQueries({ queryKey: groupKeys.list() });
      toast.success('Group created successfully');
    },
    onError: (error, variables, context) => {
      if (context?.previousGroups) {
        queryClient.setQueryData(groupKeys.list(), context.previousGroups);
      }
      console.error('Error creating group:', error);
      toast.error('Failed to create group');
    },
  });

  // Mutation for updating a group
  const updateGroupMutation = useMutation({
    mutationFn: ({ groupId, data }: { groupId: string; data: UpdateGroupRequest }) =>
      clientGroupService.updateGroup(groupId, data),
    onSuccess: (updatedGroup, { groupId }) => {
      // Update in list
      queryClient.setQueryData<ClientGroup[]>(
        groupKeys.list(),
        (old) => old?.map(g => g.id === groupId ? updatedGroup : g)
      );
      
      // Update detail
      queryClient.setQueryData(groupKeys.detail(groupId), updatedGroup);
      
      queryClient.invalidateQueries({ queryKey: groupKeys.list() });
      toast.success('Group updated successfully');
    },
    onError: (error) => {
      console.error('Error updating group:', error);
      toast.error('Failed to update group');
    },
  });

  // Mutation for deleting a group
  const deleteGroupMutation = useMutation({
    mutationFn: (groupId: string) => 
      clientGroupService.deleteGroup(groupId),
    onMutate: async (groupId) => {
      await queryClient.cancelQueries({ queryKey: groupKeys.list() });
      
      const previousGroups = queryClient.getQueryData<ClientGroup[]>(groupKeys.list());
      
      // Optimistically remove
      queryClient.setQueryData<ClientGroup[]>(
        groupKeys.list(),
        (old) => old?.filter(g => g.id !== groupId)
      );
      
      return { previousGroups };
    },
    onSuccess: (_, groupId) => {
      queryClient.removeQueries({ queryKey: groupKeys.detail(groupId) });
      queryClient.removeQueries({ queryKey: groupKeys.members(groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.list() });
      toast.success('Group deleted successfully');
    },
    onError: (error, groupId, context) => {
      if (context?.previousGroups) {
        queryClient.setQueryData(groupKeys.list(), context.previousGroups);
      }
      console.error('Error deleting group:', error);
      toast.error('Failed to delete group');
    },
  });

  // Mutation for adding clients to group
  const addClientsToGroupMutation = useMutation({
    mutationFn: ({ groupId, clientIds }: { groupId: string; clientIds: string[] }) =>
      clientGroupService.addClientsToGroup(groupId, clientIds),
    onSuccess: (_, { groupId, clientIds }) => {
      // Invalidate group members and group detail (for member count)
      queryClient.invalidateQueries({ queryKey: groupKeys.members(groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.detail(groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.list() });
      
      toast.success('Clients added to group', {
        description: `${clientIds.length} client(s) added successfully`
      });
    },
    onError: (error) => {
      console.error('Error adding clients to group:', error);
      toast.error('Failed to add clients to group');
    },
  });

  // Mutation for removing clients from group
  const removeClientsFromGroupMutation = useMutation({
    mutationFn: ({ groupId, clientIds }: { groupId: string; clientIds: string[] }) =>
      clientGroupService.removeClientsFromGroup(groupId, clientIds),
    onSuccess: (_, { groupId, clientIds }) => {
      // Invalidate group members and group detail
      queryClient.invalidateQueries({ queryKey: groupKeys.members(groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.detail(groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.list() });
      
      toast.success('Clients removed from group', {
        description: `${clientIds.length} client(s) removed successfully`
      });
    },
    onError: (error) => {
      console.error('Error removing clients from group:', error);
      toast.error('Failed to remove clients from group');
    },
  });

  return {
    // Query data
    groups: groupsQuery.data || [],
    isLoading: groupsQuery.isLoading,
    isError: groupsQuery.isError,
    error: groupsQuery.error,
    
    // Mutations
    createGroup: createGroupMutation.mutate,
    updateGroup: updateGroupMutation.mutate,
    deleteGroup: deleteGroupMutation.mutate,
    addClientsToGroup: addClientsToGroupMutation.mutate,
    removeClientsFromGroup: removeClientsFromGroupMutation.mutate,
    
    // Mutation states
    isCreating: createGroupMutation.isPending,
    isUpdating: updateGroupMutation.isPending,
    isDeleting: deleteGroupMutation.isPending,
    isAddingClients: addClientsToGroupMutation.isPending,
    isRemovingClients: removeClientsFromGroupMutation.isPending,
    
    // Refetch
    refetch: groupsQuery.refetch,
  };
};

/**
 * Hook for fetching a single client group
 */
export const useClientGroup = (groupId: string, options: { enabled?: boolean } = {}) => {
  return useQuery({
    queryKey: groupKeys.detail(groupId),
    queryFn: () => clientGroupService.getGroup(groupId),
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_DETAIL,
    gcTime: CACHE_TIMES.GC_TIMES.CLIENT_DETAIL,
    ...RETRY_CONFIG,
    enabled: options.enabled !== false && !!groupId,
    refetchOnWindowFocus: true,
  });
};

/**
 * Hook for fetching group members
 */
export const useGroupMembers = (groupId: string, options: { enabled?: boolean } = {}) => {
  return useQuery({
    queryKey: groupKeys.members(groupId),
    queryFn: () => clientGroupService.getGroupMembers(groupId),
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_LIST,
    gcTime: CACHE_TIMES.GC_TIMES.CLIENT_LIST,
    ...RETRY_CONFIG,
    enabled: options.enabled !== false && !!groupId,
    refetchOnWindowFocus: true,
  });
};

