import { v4 as uuidv4 } from 'uuid';
import { Enterprise, CreateEnterpriseInput, UpdateEnterpriseInput } from '../../types/shared';
import { mockEnterprises } from '../mockData/enterprises';
import userDataService from '../userDataService';

// Clone the enterprises array to avoid mutating the original
let enterprises = [...mockEnterprises];

// Get all enterprises
const getEnterprises = async (): Promise<Enterprise[]> => {
  const userRole = userDataService.getUserRole();
  
  // Only superadmin can see all enterprises
  if (userRole !== 'superadmin') {
    console.warn('Attempted to fetch all enterprises without superadmin role');
    return [];
  }
  
  return [...enterprises];
};

// Get an enterprise by ID
const getEnterprise = async (id: string): Promise<Enterprise> => {
  const userRole = userDataService.getUserRole();
  const userEnterpriseId = userDataService.getEnterpriseId();
  
  // For security, regular users and admins can only access their own enterprise
  if (userRole !== 'superadmin' && userEnterpriseId !== id) {
    throw new Error('You do not have permission to access this enterprise');
  }
  
  const enterprise = enterprises.find(e => e.id === id);
  
  if (!enterprise) {
    throw new Error(`Enterprise with ID ${id} not found`);
  }
  
  return { ...enterprise };
};

// Get the current user's enterprise
const getCurrentEnterprise = async (): Promise<Enterprise> => {
  const enterpriseId = userDataService.getEnterpriseId();
  
  if (!enterpriseId) {
    throw new Error('No enterprise associated with the current user');
  }
  
  const enterprise = enterprises.find(e => e.id === enterpriseId);
  
  if (!enterprise) {
    throw new Error(`Enterprise with ID ${enterpriseId} not found`);
  }
  
  return { ...enterprise };
};

// Create a new enterprise
const createEnterprise = async (data: CreateEnterpriseInput): Promise<Enterprise> => {
  const userRole = userDataService.getUserRole();
  
  // Only superadmin can create enterprises
  if (userRole !== 'superadmin') {
    throw new Error('You do not have permission to create enterprises');
  }
  
  const newEnterprise: Enterprise = {
    id: `ent-${uuidv4().substring(0, 8)}`,
    ...data,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  enterprises.push(newEnterprise);
  return { ...newEnterprise };
};

// Update an enterprise
const updateEnterprise = async (id: string, data: UpdateEnterpriseInput): Promise<void> => {
  const userRole = userDataService.getUserRole();
  const userEnterpriseId = userDataService.getEnterpriseId();
  
  // For security, regular users can't update enterprises, admins can only update their own
  if (userRole !== 'superadmin' && (userRole !== 'admin' || userEnterpriseId !== id)) {
    throw new Error('You do not have permission to update this enterprise');
  }
  
  const enterpriseIndex = enterprises.findIndex(e => e.id === id);
  
  if (enterpriseIndex === -1) {
    throw new Error(`Enterprise with ID ${id} not found`);
  }
  
  const enterprise = enterprises[enterpriseIndex];
  
  enterprises[enterpriseIndex] = {
    ...enterprise,
    ...data,
    updatedAt: new Date().toISOString(),
  };
};

// Delete an enterprise
const deleteEnterprise = async (id: string): Promise<void> => {
  const userRole = userDataService.getUserRole();
  
  // Only superadmin can delete enterprises
  if (userRole !== 'superadmin') {
    throw new Error('You do not have permission to delete enterprises');
  }
  
  const enterpriseIndex = enterprises.findIndex(e => e.id === id);
  
  if (enterpriseIndex === -1) {
    throw new Error(`Enterprise with ID ${id} not found`);
  }
  
  enterprises.splice(enterpriseIndex, 1);
};

export default {
  getEnterprises,
  getEnterprise,
  getCurrentEnterprise,
  createEnterprise,
  updateEnterprise,
  deleteEnterprise,
}; 