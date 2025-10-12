import fetchApi from './api';
import { Enterprise, CreateEnterpriseInput, UpdateEnterpriseInput } from '@bizsecure/shared';

// Get enterprise details
const getEnterprise = async (id: string): Promise<Enterprise> => {
  return fetchApi(`/enterprises/${id}`);
};

// Get all enterprises (superadmin only)
const getAllEnterprises = async (): Promise<Enterprise[]> => {
  return fetchApi(`/enterprises`);
};

// Create a new enterprise (superadmin only)
const createEnterprise = async (data: CreateEnterpriseInput): Promise<Enterprise> => {
  return fetchApi(`/enterprises`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
};

// Update enterprise details
const updateEnterprise = async (id: string, data: UpdateEnterpriseInput): Promise<Enterprise> => {
  return fetchApi(`/enterprises/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
};

// Delete enterprise (superadmin only)
const deleteEnterprise = async (id: string): Promise<void> => {
  return fetchApi(`/enterprises/${id}`, {
    method: 'DELETE',
  });
};

// Assign user to enterprise (superadmin only)
const assignUserToEnterprise = async (userId: string, enterpriseId: string): Promise<void> => {
  return fetchApi(`/users/${userId}/enterprise`, {
    method: 'PUT',
    body: JSON.stringify({ enterpriseId }),
  });
};

export default {
  getEnterprise,
  getAllEnterprises,
  createEnterprise,
  updateEnterprise,
  deleteEnterprise,
  assignUserToEnterprise,
}; 