import fetchApi from './api';

export interface Client {
  id: string;
  name: string;
  ice?: string;
  rc?: string;
  address?: string;
  email?: string;
  phone?: string;
  enterpriseId: string;
  createdAt: string;
}

export interface CreateClientRequest {
  name: string;
  ice?: string;
  rc?: string;
  address?: string;
  email?: string;
  phone?: string;
  enterpriseId?: string;
}

export interface UpdateClientRequest {
  name?: string;
  ice?: string;
  rc?: string;
  address?: string;
  email?: string;
  phone?: string;
  enterpriseId?: string;
}

// Get all clients (filtered by enterprise for non-superadmins)
const getClients = async (): Promise<Client[]> => {
  return fetchApi('/clients');
};

// Get a specific client
const getClient = async (id: string): Promise<Client> => {
  return fetchApi(`/clients/${id}`);
};

// Create a new client
const createClient = async (client: CreateClientRequest): Promise<Client> => {
  return fetchApi('/clients', {
    method: 'POST',
    body: JSON.stringify(client)
  });
};

// Update a client
const updateClient = async (id: string, client: UpdateClientRequest): Promise<Client> => {
  return fetchApi(`/clients/${id}`, {
    method: 'PUT',
    body: JSON.stringify(client)
  });
};

// Delete a client
const deleteClient = async (id: string): Promise<void> => {
  return fetchApi(`/clients/${id}`, {
    method: 'DELETE'
  });
};

export default {
  getClients,
  getClient,
  createClient,
  updateClient,
  deleteClient
};
