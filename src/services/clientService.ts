
import fetchApi from './api';
import { Client } from '@/context/ClientContext';

export const fetchClients = async (): Promise<Client[]> => {
  return fetchApi('/clients');
};

export const fetchClient = async (id: string): Promise<Client> => {
  return fetchApi(`/clients/${id}`);
};

export const createClient = async (clientData: Omit<Client, 'id' | 'createdAt'>): Promise<Client> => {
  return fetchApi('/clients', {
    method: 'POST',
    body: JSON.stringify(clientData),
  });
};

export const updateClientData = async (
  id: string,
  clientData: Partial<Omit<Client, 'id' | 'createdAt'>>
): Promise<Client> => {
  return fetchApi(`/clients/${id}`, {
    method: 'PUT',
    body: JSON.stringify(clientData),
  });
};
