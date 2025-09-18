import { Client } from '../../types/shared';
import { v4 as uuidv4 } from 'uuid';
import { ENTERPRISE_IDS } from './users';

// Mock client data
export const mockClients: Client[] = [
  {
    id: 'cli-1234567890',
    name: 'Acme Corporation',
    email: 'contact@acme.com',
    phone: '+1 555-123-4567',
    address: '123 Main St, New York, NY 10001',
    enterpriseId: ENTERPRISE_IDS.main,
    createdAt: new Date(2023, 0, 15).toISOString(),
    updatedAt: new Date(2023, 2, 20).toISOString(),
  },
  {
    id: 'cli-2345678901',
    name: 'Globex Industries',
    email: 'info@globex.com',
    phone: '+1 555-234-5678',
    address: '456 Market St, San Francisco, CA 94103',
    enterpriseId: ENTERPRISE_IDS.main,
    createdAt: new Date(2023, 1, 10).toISOString(),
    updatedAt: new Date(2023, 3, 5).toISOString(),
  },
  {
    id: 'cli-3456789012',
    name: 'Wayne Enterprises',
    email: 'business@wayne.com',
    phone: '+1 555-345-6789',
    address: '789 Gotham Ave, Gotham City, GC 43210',
    enterpriseId: ENTERPRISE_IDS.main,
    createdAt: new Date(2023, 2, 5).toISOString(),
    updatedAt: new Date(2023, 3, 15).toISOString(),
  },
  {
    id: 'cli-4567890123',
    name: 'Stark Industries',
    email: 'support@stark.com',
    phone: '+1 555-456-7890',
    address: '10880 Malibu Point, Malibu, CA 90265',
    enterpriseId: ENTERPRISE_IDS.secondary,
    createdAt: new Date(2023, 2, 15).toISOString(),
    updatedAt: new Date(2023, 3, 25).toISOString(),
  },
  {
    id: 'cli-5678901234',
    name: 'LexCorp',
    email: 'info@lexcorp.com',
    phone: '+1 555-567-8901',
    address: '1000 Metropolis Square, Metropolis, MP 54321',
    enterpriseId: ENTERPRISE_IDS.secondary,
    createdAt: new Date(2023, 3, 1).toISOString(),
    updatedAt: new Date(2023, 4, 10).toISOString(),
  },
]; 