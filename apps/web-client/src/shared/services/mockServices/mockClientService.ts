import { v4 as uuidv4 } from 'uuid';
import { Client, CreateClientInput, UpdateClientInput } from '../../types/shared';
import { mockClients } from '../mockData/clients';
import userDataService from '../userDataService';

// Clone the clients array to avoid mutating the original
let clients = [...mockClients];

// Get all clients
const getClients = async (): Promise<Client[]> => {
  // Get the user role and enterprise ID
  const userRole = userDataService.getUserRole();
  const enterpriseId = userDataService.getEnterpriseId();
  
  console.log("Getting clients with mock data - Role:", userRole, "Enterprise:", enterpriseId);
  
  // Filter clients by enterprise ID if not a superadmin
  if (userRole === 'superadmin') {
    return [...clients];
  }
  
  if (!enterpriseId) {
    console.error("No enterpriseId available when fetching clients!");
    return [];
  }
  
  return clients.filter(client => client.enterpriseId === enterpriseId);
};

// Get a client by ID
const getClient = async (id: string): Promise<Client> => {
  const enterpriseId = userDataService.getEnterpriseId();
  const userRole = userDataService.getUserRole();
  
  const client = clients.find(c => c.id === id);
  
  if (!client) {
    throw new Error(`Client with ID ${id} not found`);
  }
  
  // Check enterprise ID for security if not superadmin
  if (userRole !== 'superadmin' && enterpriseId && client.enterpriseId !== enterpriseId) {
    throw new Error('You do not have permission to access this client');
  }
  
  return { ...client };
};

// Create a new client
const createClient = async (clientData: CreateClientInput): Promise<Client> => {
  const enterpriseId = userDataService.getEnterpriseId();
  
  if (!enterpriseId && !clientData.enterpriseId) {
    throw new Error("No enterprise ID available for the current user");
  }
  
  const newClient: Client = {
    id: `cli-${uuidv4().substring(0, 8)}`,
    ...clientData,
    enterpriseId: clientData.enterpriseId || enterpriseId || '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  clients.push(newClient);
  return { ...newClient };
};

// Update a client
const updateClient = async (id: string, clientData: UpdateClientInput): Promise<Client> => {
  const enterpriseId = userDataService.getEnterpriseId();
  const userRole = userDataService.getUserRole();
  
  const clientIndex = clients.findIndex(c => c.id === id);
  
  if (clientIndex === -1) {
    throw new Error(`Client with ID ${id} not found`);
  }
  
  const client = clients[clientIndex];
  
  // Check enterprise ID for security if not superadmin
  if (userRole !== 'superadmin' && enterpriseId && client.enterpriseId !== enterpriseId) {
    throw new Error('You do not have permission to update this client');
  }
  
  const updatedClient: Client = {
    ...client,
    ...clientData,
    updatedAt: new Date().toISOString(),
  };
  
  clients[clientIndex] = updatedClient;
  return { ...updatedClient };
};

// Delete a client
const deleteClient = async (id: string): Promise<void> => {
  const enterpriseId = userDataService.getEnterpriseId();
  const userRole = userDataService.getUserRole();
  
  const clientIndex = clients.findIndex(c => c.id === id);
  
  if (clientIndex === -1) {
    throw new Error(`Client with ID ${id} not found`);
  }
  
  const client = clients[clientIndex];
  
  // Check enterprise ID for security if not superadmin
  if (userRole !== 'superadmin' && enterpriseId && client.enterpriseId !== enterpriseId) {
    throw new Error('You do not have permission to delete this client');
  }
  
  clients.splice(clientIndex, 1);
};

export default {
  getClients,
  getClient,
  createClient,
  updateClient,
  deleteClient,
}; 