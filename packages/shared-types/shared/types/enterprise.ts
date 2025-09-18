/**
 * Enterprise type definitions shared between frontend and backend
 */

/**
 * Enterprise structure
 */
export interface Enterprise {
  id: string;
  name: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  taxId?: string;
  logo?: string;
  ice?: string;       // Moroccan company identifier
  rc?: string;        // Commercial registry number
  createdAt: string | Date;
}

/**
 * Used for creating new enterprises
 */
export type CreateEnterpriseInput = Omit<Enterprise, 'id' | 'createdAt'>;

/**
 * Used for updating existing enterprises
 */
export type UpdateEnterpriseInput = Partial<Omit<Enterprise, 'id' | 'createdAt'>>; 