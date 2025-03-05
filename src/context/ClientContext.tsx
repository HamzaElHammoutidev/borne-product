
import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from "sonner";
import clientService, { Client as ServiceClient } from '@/services/clientService';

// Define the Client type
export type Client = {
  id: string;
  name: string;
  createdAt: string; // Changed from Date to string to match the service type
  ice?: string;
  rc?: string;
  address?: string;
  email?: string;
  phone?: string;
  taxId?: string; // Added to match what's used in QuoteDetails
};

interface ClientContextType {
  clients: Client[];
  addClient: (client: Omit<Client, 'id' | 'createdAt'>) => Promise<Client>;
  updateClient: (id: string, client: Partial<Omit<Client, 'id' | 'createdAt'>>) => Promise<Client>;
  getClient: (id: string) => Client | undefined;
  isLoading: boolean;
}

const ClientContext = createContext<ClientContextType | undefined>(undefined);

export const ClientProvider = ({ children }: { children: React.ReactNode }) => {
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize with sample clients
  useEffect(() => {
    const initializeSampleClients = () => {
      const sampleClients: Client[] = [
        {
          id: '1',
          name: 'ABC Corporation',
          createdAt: new Date(2024, 0, 15).toISOString(),
          ice: '001122334455',
          rc: '12345',
          address: '123 Business Ave, Casablanca',
          email: 'contact@abc-corp.com',
          phone: '+212 522 123 456',
          taxId: '001122334455'
        },
        {
          id: '2',
          name: 'Maroc Digital',
          createdAt: new Date(2024, 1, 10).toISOString(),
          ice: '998877665544',
          rc: '54321',
          address: '456 Tech Street, Rabat',
          email: 'info@marocdigital.ma',
          phone: '+212 537 987 654',
          taxId: '998877665544'
        },
        {
          id: '3',
          name: 'Atlas Services',
          createdAt: new Date(2024, 2, 5).toISOString(),
          ice: '123456789012',
          rc: '67890',
          address: '789 Mountain Road, Marrakech',
          email: 'service@atlas-services.ma',
          phone: '+212 524 567 890',
          taxId: '123456789012'
        }
      ];
      
      setClients(sampleClients);
      localStorage.setItem('clients', JSON.stringify(sampleClients));
      setIsLoading(false);
    };

    // Load from localStorage if available
    const storedClients = localStorage.getItem('clients');
    if (storedClients) {
      try {
        const parsedClients = JSON.parse(storedClients);
        setClients(parsedClients);
      } catch (error) {
        console.error('Error parsing clients from localStorage:', error);
        initializeSampleClients();
      }
    } else {
      initializeSampleClients();
    }
  }, []);

  const addClient = async (clientData: Omit<Client, 'id' | 'createdAt'>): Promise<Client> => {
    setIsLoading(true);
    
    try {
      // Create a new client with ID and createdAt
      const newClient: Client = {
        ...clientData,
        id: `client-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      
      setClients(prev => [...prev, newClient]);
      
      // Update localStorage
      localStorage.setItem('clients', JSON.stringify([...clients, newClient]));
      
      toast("Client ajouté", {
        description: `${newClient.name} a été ajouté avec succès.`,
      });
      
      return newClient;
    } catch (error) {
      console.error('Error adding client:', error);
      toast.error("Impossible d'ajouter le client. Veuillez réessayer.");
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const updateClient = async (
    id: string, 
    clientData: Partial<Omit<Client, 'id' | 'createdAt'>>
  ): Promise<Client> => {
    setIsLoading(true);
    
    try {
      const existingClient = clients.find(client => client.id === id);
      
      if (!existingClient) {
        throw new Error('Client not found');
      }
      
      const updatedClient: Client = {
        ...existingClient,
        ...clientData,
      };
      
      setClients(prev => 
        prev.map(client => client.id === id ? updatedClient : client)
      );
      
      // Update localStorage
      localStorage.setItem('clients', JSON.stringify(
        clients.map(client => client.id === id ? updatedClient : client)
      ));
      
      toast("Client mis à jour", {
        description: `${updatedClient.name} a été mis à jour avec succès.`,
      });
      
      return updatedClient;
    } catch (error) {
      console.error('Error updating client:', error);
      toast.error("Impossible de mettre à jour le client. Veuillez réessayer.");
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const getClient = (id: string): Client | undefined => {
    return clients.find(client => client.id === id);
  };

  return (
    <ClientContext.Provider
      value={{
        clients,
        addClient,
        updateClient,
        getClient,
        isLoading
      }}
    >
      {children}
    </ClientContext.Provider>
  );
};

export const useClient = () => {
  const context = useContext(ClientContext);
  if (context === undefined) {
    throw new Error('useClient must be used within a ClientProvider');
  }
  return context;
};
