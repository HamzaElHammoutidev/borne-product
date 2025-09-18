import { User } from '../../types/shared';
import { v4 as uuidv4 } from 'uuid';

// Mock enterprise IDs for reference
export const ENTERPRISE_IDS = {
  main: 'ent-1234567890',
  secondary: 'ent-0987654321',
};

// Mock user data
export const mockUsers: User[] = [
  {
    id: 'usr-1234567890',
    email: 'admin@example.com',
    name: 'Admin User',
    role: 'admin',
    enterpriseId: ENTERPRISE_IDS.main,
    createdAt: new Date(2023, 0, 1).toISOString(),
    updatedAt: new Date(2023, 2, 15).toISOString(),
  },
  {
    id: 'usr-2345678901',
    email: 'user@example.com',
    name: 'Regular User',
    role: 'user',
    enterpriseId: ENTERPRISE_IDS.main,
    createdAt: new Date(2023, 1, 5).toISOString(),
    updatedAt: new Date(2023, 2, 20).toISOString(),
  },
  {
    id: 'usr-3456789012',
    email: 'superadmin@example.com',
    name: 'Super Admin',
    role: 'superadmin',
    createdAt: new Date(2022, 11, 1).toISOString(),
    updatedAt: new Date(2023, 3, 10).toISOString(),
  },
  {
    id: 'usr-4567890123',
    email: 'user2@example.com',
    name: 'Secondary User',
    role: 'user',
    enterpriseId: ENTERPRISE_IDS.secondary,
    createdAt: new Date(2023, 2, 10).toISOString(),
    updatedAt: new Date(2023, 3, 15).toISOString(),
  },
]; 