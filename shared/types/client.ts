/**
 * Client type definitions shared between frontend and backend
 */

/**
 * Base Client interface
 */
export interface Client {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  country?: string;
  ice?: string;
  rc?: string;
  createdAt: string | Date;
  enterpriseId: string;  // Required to match backend
}

/**
 * Used for creating new clients
 */
export type CreateClientInput = Omit<Client, 'id' | 'createdAt'>;

/**
 * Used for updating existing clients
 */
export type UpdateClientInput = Partial<Omit<Client, 'id' | 'createdAt'>>; 