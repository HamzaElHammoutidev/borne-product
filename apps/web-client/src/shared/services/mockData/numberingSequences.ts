import { NumberingSequence } from '../../types/shared';
import { ENTERPRISE_IDS } from './users';

// Mock numbering sequence data
export const mockNumberingSequences: NumberingSequence[] = [
  {
    id: 'seq-1234567890',
    enterpriseId: ENTERPRISE_IDS.main,
    type: 'invoice',
    prefix: 'INV',
    separator: '-',
    nextNumber: 6,
    digits: 3,
    isEnabled: true,
    createdAt: new Date(2022, 0, 1).toISOString(),
    updatedAt: new Date(2023, 2, 15).toISOString(),
  },
  {
    id: 'seq-2345678901',
    enterpriseId: ENTERPRISE_IDS.main,
    type: 'quote',
    prefix: 'QUO',
    separator: '-',
    nextNumber: 6,
    digits: 3,
    isEnabled: true,
    createdAt: new Date(2022, 0, 1).toISOString(),
    updatedAt: new Date(2023, 2, 15).toISOString(),
  },
  {
    id: 'seq-3456789012',
    enterpriseId: ENTERPRISE_IDS.secondary,
    type: 'invoice',
    prefix: 'CDA-INV',
    separator: '-',
    nextNumber: 5,
    digits: 3,
    isEnabled: true,
    createdAt: new Date(2022, 6, 1).toISOString(),
    updatedAt: new Date(2023, 3, 15).toISOString(),
  },
  {
    id: 'seq-4567890123',
    enterpriseId: ENTERPRISE_IDS.secondary,
    type: 'quote',
    prefix: 'CDA-QUO',
    separator: '-',
    nextNumber: 6,
    digits: 3,
    isEnabled: true,
    createdAt: new Date(2022, 6, 1).toISOString(),
    updatedAt: new Date(2023, 3, 15).toISOString(),
  },
]; 