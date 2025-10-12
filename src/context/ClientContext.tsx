
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useToast } from "@/hooks/use-toast";
import { clientDataService } from '@/services/dataService';
import { useInvalidateData } from '@/hooks/useOptimizedData';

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
  loadClients: () => void;
}

const ClientContext = createContext<ClientContextType | undefined>(undefined);

export const ClientProvider = ({ children }: { children: React.ReactNode }) => {
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const { toast } = useToast();
  const { invalidateClients } = useInvalidateData();

  // Initialize sample clients if none exist
  const initializeSampleClients = useCallback(() => {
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
    
    clientDataService.save(sampleClients);
    setClients(sampleClients);
  }, []);

  // Lazy load clients only when explicitly called
  const loadClients = useCallback(() => {
    if (isInitialized) {
      // Already loaded, just return current data
      return;
    }
    
    setIsLoading(true);
    try {
      const storedClients = clientDataService.getAll();
      
      if (storedClients.length === 0) {
        // Initialize with sample data if no clients exist
        initializeSampleClients();
      } else {
        setClients(storedClients);
      }
      
      setIsInitialized(true);
    } catch (error) {
      console.error('Error loading clients:', error);
      initializeSampleClients();
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized, initializeSampleClients]);

  // Light initialization - only check if data exists, don't load it
  useEffect(() => {
    const storedClients = clientDataService.getAll();
    if (storedClients.length === 0) {
      // Initialize with sample data only if none exists
      initializeSampleClients();
      setIsInitialized(true);
    }
  }, [initializeSampleClients]);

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
      
      // Update local state
      const updatedClients = [...clients, newClient];
      setClients(updatedClients);
      
      // Persist to storage
      clientDataService.save(updatedClients);
      
      // Invalidate React Query cache
      invalidateClients();
      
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
      
      // Load current clients if not initialized
      const currentClients = isInitialized ? clients : clientDataService.getAll();
      const existingClient = currentClients.find(client => client.id === id);
      
      if (!existingClient) {
        throw new Error('Client not found');
      }
      
      const updatedClient: Client = {
        ...existingClient,
        ...clientData,
      };
      
      const updatedClients = currentClients.map(client => 
        client.id === id ? updatedClient : client
      );
      
      // Update local state
      setClients(updatedClients);
      
      // Persist to storage
      clientDataService.save(updatedClients);
      
      // Invalidate React Query cache
      invalidateClients();
      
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
    // Try memory first, then storage
    const fromMemory = clients.find(client => client.id === id);
    if (fromMemory) return fromMemory;
    
    return clientDataService.getById(id);
  };

  return (
    <ClientContext.Provider
      value={{
        clients,
        addClient,
        updateClient,
        getClient,
        isLoading,
        loadClients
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
