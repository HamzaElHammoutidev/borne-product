import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from "sonner";
import fetchApi from '@/services/api';
import clientService from '@/services/clientService';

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
};

interface ClientContextType {
  clients: Client[];
  addClient: (client: Omit<Client, 'id' | 'createdAt'>) => Promise<Client>;
  updateClient: (id: string, client: Partial<Omit<Client, 'id' | 'createdAt'>>) => Promise<Client>;
  getClient: (id: string) => Client | undefined;
  deleteClient: (id: string) => Promise<void>;
  isLoading: boolean;
}

const ClientContext = createContext<ClientContextType | undefined>(undefined);

export const ClientProvider = ({ children }: { children: React.ReactNode }) => {
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch clients from API
  useEffect(() => {
    const fetchClients = async () => {
      setIsLoading(true);
      try {
        const data = await clientService.getAllClients();
        // Convert createdAt strings to Date objects
        const clientsWithDates = data.map((client: any) => ({
          ...client,
          createdAt: new Date(client.createdAt)
        }));
        setClients(clientsWithDates);
      } catch (error) {
        console.error('Error fetching clients:', error);
        toast("Erreur", {
          description: "Impossible de charger les clients. Utilisation des données locales.",
        });
        // Fallback to localStorage if API fails
        loadFromLocalStorage();
      } finally {
        setIsLoading(false);
      }
    };

    const loadFromLocalStorage = () => {
      const storedClients = localStorage.getItem('clients');
      if (storedClients) {
        try {
          const parsed = JSON.parse(storedClients);
          const clientsWithDates = parsed.map((client: any) => ({
            ...client,
            createdAt: new Date(client.createdAt)
          }));
          setClients(clientsWithDates);
        } catch (error) {
          console.error('Error parsing clients from localStorage:', error);
          initializeSampleClients();
        }
      } else {
        initializeSampleClients();
      }
    };

    const initializeSampleClients = () => {
      const sampleClients: Client[] = [
        {
          id: '1',
          name: 'ABC Corporation',
          createdAt: new Date(2024, 0, 15),
          ice: '001122334455',
          rc: '12345',
          address: '123 Business Ave, Casablanca',
          email: 'contact@abc-corp.com',
          phone: '+212 522 123 456'
        },
        {
          id: '2',
          name: 'Maroc Digital',
          createdAt: new Date(2024, 1, 10),
          ice: '998877665544',
          rc: '54321',
          address: '456 Tech Street, Rabat',
          email: 'info@marocdigital.ma',
          phone: '+212 537 987 654'
        },
        {
          id: '3',
          name: 'Atlas Services',
          createdAt: new Date(2024, 2, 5),
          ice: '123456789012',
          rc: '67890',
          address: '789 Mountain Road, Marrakech',
          email: 'service@atlas-services.ma',
          phone: '+212 524 567 890'
        }
      ];
      
      setClients(sampleClients);
      localStorage.setItem('clients', JSON.stringify(sampleClients));
    };

    fetchClients();
  }, []);

  const addClient = async (clientData: Omit<Client, 'id' | 'createdAt'>): Promise<Client> => {
    setIsLoading(true);
    
    try {
      // Try API first
      const newClient = await clientService.createClient(clientData);

      // Convert createdAt to Date object
      const formattedClient = {
        ...newClient,
        createdAt: new Date(newClient.createdAt)
      };
      
      setClients(prev => [...prev, formattedClient]);
      
      // Update localStorage as backup
      localStorage.setItem('clients', JSON.stringify([...clients, formattedClient]));
      
      toast("Client ajouté", {
        description: `${formattedClient.name} a été ajouté avec succès.`,
      });
      
      return formattedClient;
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
      // Try API first
      const updatedClient = await clientService.updateClient(id, clientData);

      // Convert createdAt to Date object
      const formattedClient = {
        ...updatedClient,
        createdAt: new Date(updatedClient.createdAt)
      };
      
      setClients(prev => 
        prev.map(client => client.id === id ? formattedClient : client)
      );
      
      // Update localStorage as backup
      localStorage.setItem('clients', JSON.stringify(
        clients.map(client => client.id === id ? formattedClient : client)
      ));
      
      toast("Client mis à jour", {
        description: `${formattedClient.name} a été mis à jour avec succès.`,
      });
      
      return formattedClient;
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

  const deleteClient = async (id: string): Promise<void> => {
    try {
      // Call the API to delete the client
      await clientService.deleteClient(id);
      
      // Update the local state
      setClients(prevClients => prevClients.filter(client => client.id !== id));
      
      toast("Client supprimé", {
        description: "Le client a été supprimé avec succès.",
      });
    } catch (error) {
      console.error('Error deleting client:', error);
      toast("Erreur", {
        description: "Impossible de supprimer le client. Veuillez réessayer.",
        variant: "destructive",
      });
      throw error;
    }
  };

  return (
    <ClientContext.Provider
      value={{
        clients,
        addClient,
        updateClient,
        getClient,
        deleteClient,
        isLoading,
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
