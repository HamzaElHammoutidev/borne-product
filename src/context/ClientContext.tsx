
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from "@/hooks/use-toast";
import { useAuth } from './AuthContext';
import { clientAPI } from '@/services/api';

// Define the Client type
export type Client = {
  id: string;
  name: string;
  created_at: Date; // Changed to match database field
  ice?: string;
  rc?: string;
  address?: string;
  email?: string;
  phone?: string;
};

interface ClientContextType {
  clients: Client[];
  addClient: (client: Omit<Client, 'id' | 'created_at'>) => Promise<Client>;
  updateClient: (id: string, client: Partial<Omit<Client, 'id' | 'created_at'>>) => Promise<Client>;
  getClient: (id: string) => Client | undefined;
  isLoading: boolean;
}

const ClientContext = createContext<ClientContextType | undefined>(undefined);

export const ClientProvider = ({ children }: { children: React.ReactNode }) => {
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const { user } = useAuth();

  // Load clients from API when user is available
  useEffect(() => {
    const loadClients = async () => {
      if (!user) {
        setClients([]);
        setIsLoading(false);
        return;
      }
      
      setIsLoading(true);
      
      try {
        console.log('Fetching clients for user ID:', user.id);
        const response = await clientAPI.getClients(user.id);
        console.log('Client API response:', response);
        
        // Convert created_at strings to Date objects
        const clientsWithDates = response.data.map((client: any) => ({
          ...client,
          created_at: new Date(client.created_at)
        }));
        
        setClients(clientsWithDates);
      } catch (error) {
        console.error('Error loading clients:', error);
        toast({
          variant: "destructive",
          title: "Erreur",
          description: "Impossible de charger les clients. Veuillez réessayer.",
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadClients();
  }, [user, toast]);

  const addClient = async (clientData: Omit<Client, 'id' | 'created_at'>): Promise<Client> => {
    setIsLoading(true);
    
    try {
      if (!user) {
        throw new Error('User not authenticated');
      }
      
      // Add user_id to client data
      const clientWithUser = {
        ...clientData,
        user_id: user.id
      };
      
      const response = await clientAPI.addClient(clientWithUser);
      
      const newClient = {
        ...response.data,
        created_at: new Date(response.data.created_at)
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
    clientData: Partial<Omit<Client, 'id' | 'created_at'>>
  ): Promise<Client> => {
    setIsLoading(true);
    
    try {
      const response = await clientAPI.updateClient(id, clientData);
      
      const updatedClient = {
        ...response.data,
        created_at: new Date(response.data.created_at)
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
