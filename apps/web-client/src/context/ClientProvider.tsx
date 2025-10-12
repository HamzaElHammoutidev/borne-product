import React, { createContext, useContext, ReactNode, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useClients as useClientsHook } from '@/shared/hooks/useClients';
import { useSuperAdmin } from './SuperAdminContext';
import { useAuth } from './AuthProvider';
import { toast } from 'sonner';
import webSocketService from '@/shared/services/websocketService';

// Re-export types
export interface Client {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  enterpriseId: string;
  [key: string]: any;
}

export interface CreateClientInput {
  name: string;
  email: string;
  phone?: string;
  address?: string;
  enterpriseId?: string;
  [key: string]: any;
}

export interface UpdateClientInput {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  [key: string]: any;
}

// Create a context with a default value
const ClientContext = createContext<ReturnType<typeof useClientsHook> | null>(null);

/**
 * Custom hook to use the client context
 */
export const useClients = () => {
  const context = useContext(ClientContext);
  
  if (!context) {
    throw new Error('useClients must be used within a ClientProvider');
  }
  
  // Add compatibility layer for old API
  return {
    ...context,
    // Provide properties expected by components using the old API
    clients: context.clientsQuery?.data || [],
    isLoading: context.clientsQuery?.isLoading || false,
    // Map functions to match old API expectations
    addClient: async (client: CreateClientInput): Promise<Client> => {
      const result = await context.createClient(client);
      return result as unknown as Client;
    },
    updateClient: async (id: string, client: UpdateClientInput): Promise<Client> => {
      const result = await context.updateClient({ id, client });
      return result as unknown as Client;
    },
    deleteClient: async (id: string): Promise<void> => {
      await context.deleteClient(id);
    },
    getClient: async (id: string): Promise<Client | undefined> => {
      try {
        const clientQuery = context.useClient(id);
        return clientQuery.data;
      } catch (error) {
        console.error('Error getting client:', error);
        return undefined;
      }
    },
    refreshClients: async (): Promise<void> => {
      await context.clientsQuery?.refetch();
    }
  };
};

/**
 * Real-time WebSocket connection for client updates
 */
const useClientWebSocket = (enterpriseId?: string) => {
  const queryClient = useQueryClient();

  useEffect(() => {
    // Only connect if we have a valid enterprise context and WebSocket is enabled
    console.log('WebSocket connection attempt:', { 
      enterpriseId, 
      websocketEnabled: import.meta.env.VITE_ENABLE_WEBSOCKET 
    });
    
    if (!enterpriseId || import.meta.env.VITE_ENABLE_WEBSOCKET === 'false') {
      console.log('WebSocket disabled or no enterprise context');
      return;
    }

    const handleWebSocketMessage = (data: any) => {
      switch (data.type) {
        case 'CLIENT_CREATED':
          // Invalidate and refetch client lists
          queryClient.invalidateQueries({ queryKey: ['clients', 'list'] });
          toast.success('New client added', {
            description: `Client "${data.name}" has been created.`,
          });
          break;

        case 'CLIENT_UPDATED':
          // Update specific client in cache
          queryClient.setQueryData(['clients', 'detail', data.id], data);
          queryClient.invalidateQueries({ queryKey: ['clients', 'list'] });
          toast.success('Client updated', {
            description: `Client "${data.name}" has been updated.`,
          });
          break;

        case 'CLIENT_DELETED':
          // Remove client from cache
          queryClient.removeQueries({ queryKey: ['clients', 'detail', data] });
          queryClient.invalidateQueries({ queryKey: ['clients', 'list'] });
          toast.success('Client deleted', {
            description: 'A client has been deleted.',
          });
          break;

        case 'CLIENT_BULK_UPDATED':
          // Invalidate all client queries for bulk operations
          queryClient.invalidateQueries({ queryKey: ['clients'] });
          toast.success('Bulk operation completed', {
            description: `${data.count} clients have been updated.`,
          });
          break;

        default:
          console.log('Unknown WebSocket message type:', data.type);
      }
    };

    // Connect to WebSocket service
    webSocketService.connect(enterpriseId, {
      onClientCreated: (client) => handleWebSocketMessage({ type: 'CLIENT_CREATED', ...client }),
      onClientUpdated: (client) => handleWebSocketMessage({ type: 'CLIENT_UPDATED', ...client }),
      onClientDeleted: (clientId) => handleWebSocketMessage({ type: 'CLIENT_DELETED', data: clientId }),
      onBulkOperation: (operation, count) => handleWebSocketMessage({ type: 'CLIENT_BULK_UPDATED', data: { operation, count } }),
      onConnect: () => console.log('WebSocket connected successfully'),
      onDisconnect: () => console.log('WebSocket disconnected'),
      onError: (error) => console.error('WebSocket error:', error),
    });

    return () => {
      webSocketService.disconnect();
    };
  }, [enterpriseId, queryClient]);
};

/**
 * Client provider component with real-time updates
 */
export const ClientProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { selectedEnterprise } = useSuperAdmin();
  
  // Determine enterpriseId based on user role
  const enterpriseId = user?.role === 'superadmin' && selectedEnterprise 
    ? selectedEnterprise.id 
    : undefined;
  
  // Use the hook with enterprise context
  const clients = useClientsHook({ enterpriseId }, { staleTime: 1000 * 60 * 5 });
  
  // Set up real-time WebSocket connection
  useClientWebSocket(enterpriseId);
  
  return (
    <ClientContext.Provider value={clients}>
      {children}
    </ClientContext.Provider>
  );
};

export default ClientProvider; 