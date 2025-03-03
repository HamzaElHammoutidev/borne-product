
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from "@/hooks/use-toast";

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
  isLoading: boolean;
}

const ClientContext = createContext<ClientContextType | undefined>(undefined);

export const ClientProvider = ({ children }: { children: React.ReactNode }) => {
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  // Initialize with sample clients or from localStorage
  useEffect(() => {
    const loadClients = () => {
      setIsLoading(true);
      const storedClients = localStorage.getItem('clients');
      
      if (storedClients) {
        try {
          // Parse dates back to Date objects
          const parsed = JSON.parse(storedClients);
          const clientsWithDates = parsed.map((client: any) => ({
            ...client,
            createdAt: new Date(client.createdAt)
          }));
          setClients(clientsWithDates);
        } catch (error) {
          console.error('Error parsing clients:', error);
          // Initialize with sample data if parsing fails
          initializeSampleClients();
        }
      } else {
        // No stored clients, initialize with sample data
        initializeSampleClients();
      }
      
      setIsLoading(false);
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

    loadClients();
  }, []);

  // Save clients to localStorage whenever the state changes
  useEffect(() => {
    if (clients.length > 0) {
      localStorage.setItem('clients', JSON.stringify(clients));
    }
  }, [clients]);

  const addClient = async (clientData: Omit<Client, 'id' | 'createdAt'>): Promise<Client> => {
    setIsLoading(true);
    
    try {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const newClient: Client = {
        ...clientData,
        id: Date.now().toString(),
        createdAt: new Date()
      };
      
      setClients(prev => [...prev, newClient]);
      
      toast({
        title: "Client ajouté",
        description: `${newClient.name} a été ajouté avec succès.`,
      });
      
      return newClient;
    } catch (error) {
      console.error('Error adding client:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible d'ajouter le client. Veuillez réessayer.",
      });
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
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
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
      
      toast({
        title: "Client mis à jour",
        description: `${updatedClient.name} a été mis à jour avec succès.`,
      });
      
      return updatedClient;
    } catch (error) {
      console.error('Error updating client:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de mettre à jour le client. Veuillez réessayer.",
      });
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
