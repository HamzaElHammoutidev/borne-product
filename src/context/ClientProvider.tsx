import React, { createContext, useContext, ReactNode } from 'react';
import { useClients as useClientsHook } from '@/hooks/useClients';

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
    clients: context.clientsQuery.data || [],
    isLoading: context.clientsQuery.isLoading,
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
      await context.clientsQuery.refetch();
    }
  };
};

/**
 * Client provider component
 */
export const ClientProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Use the hook directly
  const clients = useClientsHook();
  
  return (
    <ClientContext.Provider value={clients}>
      {children}
    </ClientContext.Provider>
  );
};

export default ClientProvider; 