import { Client, CreateClientInput, UpdateClientInput } from '@bizsecure/shared';
import fetchApi from './api';

/**
 * Example client service using shared types
 */

// Get all clients
const getClients = async (): Promise<Client[]> => {
  return fetchApi('/clients');
};

// Get a client by ID
const getClient = async (id: string): Promise<Client> => {
  return fetchApi(`/clients/${id}`);
};

// Create a new client
const createClient = async (data: CreateClientInput): Promise<Client> => {
  return fetchApi('/clients', {
    method: 'POST',
    body: JSON.stringify(data),
  });
};

// Update a client
const updateClient = async (id: string, data: UpdateClientInput): Promise<Client> => {
  return fetchApi(`/clients/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
};

// Delete a client
const deleteClient = async (id: string): Promise<void> => {
  return fetchApi(`/clients/${id}`, {
    method: 'DELETE',
  });
};

export default {
  getClients,
  getClient,
  createClient,
  updateClient,
  deleteClient,
}; 