import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from "sonner";
import fetchApi from '@/services/api';
import clientService from '@/services/clientService';
import { useAuth } from './AuthProvider';
import { Client, CreateClientInput, UpdateClientInput } from '@/types/shared';

// Re-export useClients from ClientProvider to ensure compatibility
export { useClients } from './ClientProvider';

// Also re-export Client types for components that import them from here
export type { Client, CreateClientInput, UpdateClientInput };

// The rest of this file is kept for backward compatibility
// but the useClients implementation is now delegated to ClientProvider

interface ClientContextType {
  clients: Client[];
  isLoading: boolean;
  addClient: (client: CreateClientInput) => Promise<Client>;
  updateClient: (id: string, client: UpdateClientInput) => Promise<Client>;
  deleteClient: (id: string) => Promise<void>;
  getClient: (id: string) => Promise<Client | undefined>;
  refreshClients: () => Promise<void>;
}

// Note: This context is no longer directly used by components
// It's kept for backward compatibility only
const ClientContext = createContext<ClientContextType | undefined>(undefined);

// This provider is now replaced by ClientProvider from ClientProvider.tsx
export const ClientProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();

  const fetchClients = async () => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      const data = await clientService.getClients();
      setClients(data);
    } catch (error) {
      console.error('Error fetching clients:', error);
      toast.error('Failed to load clients');
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch clients on mount and when user changes
  useEffect(() => {
    if (user) {
      fetchClients();
    } else {
      setClients([]);
    }
  }, [user]);

  const addClient = async (client: CreateClientInput): Promise<Client> => {
    setIsLoading(true);
    try {
      const newClient = await clientService.createClient(client);
      setClients(prev => [...prev, newClient]);
      toast.success('Client added successfully');
      return newClient;
    } catch (error) {
      console.error('Error adding client:', error);
      toast.error('Failed to add client');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const updateClient = async (id: string, client: UpdateClientInput): Promise<Client> => {
    setIsLoading(true);
    try {
      const updatedClient = await clientService.updateClient(id, client);
      setClients(prev => prev.map(c => c.id === id ? updatedClient : c));
      toast.success('Client updated successfully');
      return updatedClient;
    } catch (error) {
      console.error('Error updating client:', error);
      toast.error('Failed to update client');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const deleteClient = async (id: string): Promise<void> => {
    setIsLoading(true);
    try {
      await clientService.deleteClient(id);
      setClients(prev => prev.filter(c => c.id !== id));
      toast.success('Client deleted successfully');
    } catch (error) {
      console.error('Error deleting client:', error);
      toast.error('Failed to delete client');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const getClient = async (id: string): Promise<Client | undefined> => {
    try {
      if (!id) return undefined;
      
      // First check if we already have it in state
      const existingClient = clients.find(c => c.id === id);
      if (existingClient) {
        return existingClient;
      }
      
      // If not, fetch it from the API
      return await clientService.getClient(id);
    } catch (error) {
      console.error('Error getting client:', error);
      toast.error('Failed to get client details');
      return undefined;
    }
  };

  const refreshClients = async (): Promise<void> => {
    return fetchClients();
  };

  return (
    <ClientContext.Provider
      value={{
        clients,
        isLoading,
        addClient,
        updateClient,
        deleteClient,
        getClient,
        refreshClients
      }}
    >
      {children}
    </ClientContext.Provider>
  );
};

// This hook is no longer directly used
// It's replaced by useClients from ClientProvider.tsx
// But we keep it for backward compatibility
const _useClientsLegacy = () => {
  const context = useContext(ClientContext);
  if (context === undefined) {
    throw new Error('useClients must be used within a ClientProvider');
  }
  return context;
};
