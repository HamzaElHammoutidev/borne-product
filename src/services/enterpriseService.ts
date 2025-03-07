import fetchApi from './api';

export interface Enterprise {
  id: string;
  name: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  taxId?: string;
  logo?: string;
  ice?: string;
  rc?: string;
  createdAt: string;
}

export interface UpdateEnterpriseRequest {
  name?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  taxId?: string;
  logo?: string;
  ice?: string;
  rc?: string;
}

// Get enterprise details
const getEnterprise = async (id: string): Promise<Enterprise> => {
  return fetchApi(`/enterprises/${id}`);
};

// Update enterprise details
const updateEnterprise = async (id: string, data: UpdateEnterpriseRequest): Promise<Enterprise> => {
  return fetchApi(`/enterprises/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
};

export default {
  getEnterprise,
  updateEnterprise,
}; 