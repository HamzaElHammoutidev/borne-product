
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
  updatedAt?: string | Date;
  enterpriseId?: string;
  businessId?: string;
}

export interface CreateClientInput {
  name: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  country?: string;
  ice?: string;
  rc?: string;
  enterpriseId?: string;
  businessId?: string;
}

export interface UpdateClientInput {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  country?: string;
  ice?: string;
  rc?: string;
}
