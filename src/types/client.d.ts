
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
  enterpriseId?: string;
}
