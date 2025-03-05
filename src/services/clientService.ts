
import fetchApi from './api';

export interface Client {
  id: string;
  name: string;
  createdAt: string;
  ice?: string;
  rc?: string;
  address?: string;
  email?: string;
  phone?: string;
}

export interface CreateClientRequest {
  name: string;
  ice?: string;
  rc?: string;
  address?: string;
  email?: string;
  phone?: string;
}

export interface UpdateClientRequest {
  name?: string;
  ice?: string;
  rc?: string;
  address?: string;
  email?: string;
  phone?: string;
}

// Client service functions
const getAllClients = async (): Promise<Client[]> => {
  return fetchApi('/clients');
};

const getClient = async (id: string): Promise<Client> => {
  return fetchApi(`/clients/${id}`);
};

const createClient = async (client: CreateClientRequest): Promise<Client> => {
  return fetchApi('/clients', {
    method: 'POST',
    body: JSON.stringify(client),
  });
};

const updateClient = async (id: string, client: UpdateClientRequest): Promise<Client> => {
  return fetchApi(`/clients/${id}`, {
    method: 'PUT',
    body: JSON.stringify(client),
  });
};

const deleteClient = async (id: string): Promise<void> => {
  return fetchApi(`/clients/${id}`, {
    method: 'DELETE',
  });
};

export default {
  getAllClients,
  getClient,
  createClient,
  updateClient,
  deleteClient,
};
