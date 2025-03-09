import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import clientService from '@/services/clientService';
import storage from '@/lib/storage';
import { useCallback } from 'react';
import userDataService from '@/services/userDataService';

// Keys for React Query cache
const QUERY_KEYS = {
  all: ['clients'] as const,
  lists: () => [...QUERY_KEYS.all, 'list'] as const,
  list: (filters: any) => [...QUERY_KEYS.lists(), { filters }] as const,
  details: () => [...QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...QUERY_KEYS.details(), id] as const,
};

// Keys for persistent storage
const STORAGE_KEYS = {
  draftClient: 'draft_client',
  editClient: (id: string) => `edit_client_${id}`,
  lastViewedClient: 'last_viewed_client',
};

/**
 * Types for the client data - ideally imported from shared types
 */
interface Client {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  enterpriseId: string;
  [key: string]: any;
}

interface CreateClientInput {
  name: string;
  email: string;
  phone?: string;
  address?: string;
  enterpriseId?: string;
  [key: string]: any;
}

interface UpdateClientInput {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  [key: string]: any;
}

/**
 * Custom hook for retrieving and managing clients using React Query
 */
export const useClients = (options = { staleTime: 1000 * 60 * 5 }) => {
  const queryClient = useQueryClient();
  
  // Get all clients - only loads when component using this query mounts
  const clientsQuery = useQuery({
    queryKey: QUERY_KEYS.lists(),
    queryFn: async () => {
      try {
        // Check if we have a valid enterpriseId before calling the service
        const hasValidEnterpriseId = userDataService.hasValidEnterpriseId();
        
        if (!hasValidEnterpriseId) {
          console.warn('No valid enterpriseId available, using empty clients array');
          return [];
        }
        
        const clients = await clientService.getClients();
        
        // Cache the result in localStorage for offline access
        storage.setItem('cached_clients', clients, { 
          encrypt: true, 
          expiry: 1000 * 60 * 60 * 24 // 24 hours
        });
        
        return clients;
      } catch (error) {
        console.error('Error fetching clients:', error);
        
        // Try to get from cache in case of error
        const cachedClients = storage.getItem<Client[]>('cached_clients', { encrypt: true });
        if (cachedClients) {
          console.log('Using cached clients due to fetch error');
          return cachedClients;
        }
        
        // Return empty array as fallback
        return [];
      }
    },
    staleTime: options.staleTime,
    // Don't refetch if there's no valid enterpriseId
    enabled: userDataService.hasValidEnterpriseId()
  });

  // Get a single client by ID
  const useClient = (id: string) => {
    return useQuery({
      queryKey: QUERY_KEYS.detail(id),
      queryFn: async () => {
        try {
          const client = await clientService.getClient(id);
          
          // Cache this individual client for offline access
          if (client) {
            storage.setItem(`client_${id}`, client, { 
              encrypt: true,
              expiry: 1000 * 60 * 60 * 24 // 24 hours
            });
          }
          
          return client;
        } catch (error) {
          console.error(`Error fetching client ${id}:`, error);
          
          // Try to get from cache in case of error
          const cachedClient = storage.getItem<Client>(`client_${id}`, { encrypt: true });
          if (cachedClient) {
            console.log(`Using cached client ${id} due to fetch error`);
            return cachedClient;
          }
          
          throw error;
        }
      },
      // Don't refetch this client too often
      staleTime: 1000 * 60 * 5 // 5 minutes
    });
  };

  // Create client mutation
  const createClientMutation = useMutation({
    mutationFn: (client: CreateClientInput) => {
      return clientService.createClient(client);
    },
    onSuccess: (newClient) => {
      // Update the clients cache with the new client
      queryClient.setQueryData<Client[]>(QUERY_KEYS.lists(), (old = []) => {
        return [...old, newClient];
      });
      
      // Remove draft from storage
      storage.removeItem(STORAGE_KEYS.draftClient);
      
      toast.success('Client créé', {
        description: `Le client ${newClient.name} a été créé avec succès.`
      });
      
      // Invalidate the clients list query to refetch in the background
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
    },
    onError: (error) => {
      console.error('Error creating client:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de créer le client.'
      });
    }
  });

  // Update client mutation
  const updateClientMutation = useMutation({
    mutationFn: ({ id, client }: { id: string; client: UpdateClientInput }) => {
      return clientService.updateClient(id, client);
    },
    onSuccess: (updatedClient, { id }) => {
      // Update the client in the query cache
      queryClient.setQueryData(QUERY_KEYS.detail(id), updatedClient);
      
      // Update the client in the list cache
      queryClient.setQueryData<Client[]>(QUERY_KEYS.lists(), (old = []) => {
        return old.map(item => item.id === id ? updatedClient : item);
      });
      
      // Remove edit draft from storage
      storage.removeItem(STORAGE_KEYS.editClient(id));
      
      toast.success('Client mis à jour', {
        description: `Le client ${updatedClient.name} a été mis à jour avec succès.`
      });
      
      // Invalidate related queries to refetch in the background
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
    },
    onError: (error) => {
      console.error('Error updating client:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de mettre à jour le client.'
      });
    }
  });

  // Delete client mutation
  const deleteClientMutation = useMutation({
    mutationFn: (id: string) => {
      return clientService.deleteClient(id);
    },
    onSuccess: (_, id) => {
      // Remove the client from the query cache
      queryClient.setQueryData<Client[]>(QUERY_KEYS.lists(), (old = []) => {
        return old.filter(item => item.id !== id);
      });
      
      // Remove related data from storage
      storage.removeItem(`client_${id}`);
      storage.removeItem(STORAGE_KEYS.editClient(id));
      
      toast.success('Client supprimé', {
        description: 'Le client a été supprimé avec succès.'
      });
      
      // Invalidate the clients list query to refetch in the background
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
    },
    onError: (error) => {
      console.error('Error deleting client:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de supprimer le client.'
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
    useClient,
    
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