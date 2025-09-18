import fetchApi from './api';
import { Enterprise, UpdateEnterpriseInput } from '@bizsecure/shared';

// Get enterprise details
const getEnterprise = async (id: string): Promise<Enterprise> => {
  return fetchApi(`/enterprises/${id}`);
};

// Get all enterprises (superadmin only)
const getAllEnterprises = async (): Promise<Enterprise[]> => {
  return fetchApi(`/enterprises`);
};

// Update enterprise details
const updateEnterprise = async (id: string, data: UpdateEnterpriseInput): Promise<Enterprise> => {
  return fetchApi(`/enterprises/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
};

export default {
  getEnterprise,
  getAllEnterprises,
  updateEnterprise,
}; 