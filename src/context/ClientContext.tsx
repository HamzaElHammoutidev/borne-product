import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from "sonner";
import fetchApi from '@/services/api';
import clientService, { Client } from '@/services/clientService';
import { useAuth } from './AuthContext';

// Define the Client type
export type Client = {
  id: string;
  name: string;
  createdAt: Date;
  ice?: string;
  rc?: string;
  address?: string;
  email?: string;
  phone?: string;
  enterpriseId?: string;
};

interface ClientContextType {
  clients: Client[];
  isLoading: boolean;
  addClient: (client: Partial<Client>) => Promise<Client>;
  updateClient: (id: string, client: Partial<Client>) => Promise<Client>;
  deleteClient: (id: string) => Promise<void>;
  getClient: (id: string) => Promise<Client | undefined>;
  refreshClients: () => Promise<void>;
}

const ClientContext = createContext<ClientContextType | undefined>(undefined);

export const ClientProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();

  const fetchClients = async () => {
    if (!user) {
      setClients([]);
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    try {
      const data = await clientService.getClients();
      
      // Filter clients by enterprise if not a super admin
      setClients(data);
    } catch (error) {
      console.error('Error fetching clients:', error);
      toast.error('Failed to load clients. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [user]);

  const addClient = async (client: Partial<Client>): Promise<Client> => {
    try {
      // If user is not a super admin, ensure client is associated with user's enterprise
      if (user && user.role !== 'superadmin' && user.enterpriseId) {
        client.enterpriseId = user.enterpriseId;
      }
      
      const newClient = await clientService.createClient(client);
      setClients(prevClients => [...prevClients, newClient]);
      return newClient;
    } catch (error) {
      console.error('Error adding client:', error);
      toast.error('Failed to add client. Please try again.');
      throw error;
    }
  };

  const updateClient = async (id: string, client: Partial<Client>): Promise<Client> => {
    try {
      const updatedClient = await clientService.updateClient(id, client);
      setClients(prevClients =>
        prevClients.map(c => (c.id === id ? updatedClient : c))
      );
      return updatedClient;
    } catch (error) {
      console.error('Error updating client:', error);
      toast.error('Failed to update client. Please try again.');
      throw error;
    }
  };

  const deleteClient = async (id: string): Promise<void> => {
    try {
      await clientService.deleteClient(id);
      setClients(prevClients => prevClients.filter(c => c.id !== id));
    } catch (error) {
      console.error('Error deleting client:', error);
      toast.error('Failed to delete client. Please try again.');
      throw error;
    }
  };

  const getClient = async (id: string): Promise<Client | undefined> => {
    try {
      const client = await clientService.getClient(id);
      // If user is not a super admin, ensure they can only access clients from their enterprise
      if (user && user.role !== 'superadmin' && user.enterpriseId !== client.enterpriseId) {
        toast.error('You do not have permission to access this client.');
        return undefined;
      }
      return client;
    } catch (error) {
      console.error('Error getting client:', error);
      toast.error('Failed to get client details. Please try again.');
      throw error;
    }
  };

  const refreshClients = async (): Promise<void> => {
    await fetchClients();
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

export const useClients = () => {
  const context = useContext(ClientContext);
  if (context === undefined) {
    throw new Error('useClients must be used within a ClientProvider');
  }
  return context;
};
