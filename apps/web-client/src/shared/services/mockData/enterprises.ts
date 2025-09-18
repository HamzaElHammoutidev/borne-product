import { Enterprise } from '../../types/shared';
import { ENTERPRISE_IDS } from './users';

// Mock enterprise data
export const mockEnterprises: Enterprise[] = [
  {
    id: ENTERPRISE_IDS.main,
    name: 'DevTech Solutions',
    email: 'info@devtech.com',
    phone: '+1 555-789-0123',
    address: '123 Tech Park, Silicon Valley, CA 94025',
    logo: 'https://via.placeholder.com/150?text=DevTech',
    tax: {
      id: 'tax-1234567890',
      value: 20,
    },
    settings: {
      invoicePrefix: 'INV',
      quotePrefix: 'QUO',
      defaultPaymentTerms: 30,
      defaultQuoteValidity: 30,
    },
    createdAt: new Date(2022, 0, 1).toISOString(),
    updatedAt: new Date(2023, 0, 15).toISOString(),
  },
  {
    id: ENTERPRISE_IDS.secondary,
    name: 'Creative Digital Agency',
    email: 'hello@creative.agency',
    phone: '+1 555-456-7890',
    address: '456 Design District, New York, NY 10013',
    logo: 'https://via.placeholder.com/150?text=Creative',
    tax: {
      id: 'tax-2345678901',
      value: 20,
    },
    settings: {
      invoicePrefix: 'CDA-INV',
      quotePrefix: 'CDA-QUO',
      defaultPaymentTerms: 15,
      defaultQuoteValidity: 21,
    },
    createdAt: new Date(2022, 6, 1).toISOString(),
    updatedAt: new Date(2023, 2, 15).toISOString(),
  },
  {
    id: 'ent-1122334455',
    name: 'Global Marketing Group',
    email: 'contact@gmg.co',
    phone: '+1 555-111-2222',
    address: '789 Market Ave, Chicago, IL 60601',
    logo: 'https://via.placeholder.com/150?text=GMG',
    tax: {
      id: 'tax-3456789012',
      value: 20,
    },
    settings: {
      invoicePrefix: 'GMG',
      quotePrefix: 'GMG-Q',
      defaultPaymentTerms: 45,
      defaultQuoteValidity: 30,
    },
    createdAt: new Date(2022, 9, 1).toISOString(),
    updatedAt: new Date(2023, 3, 10).toISOString(),
  },
]; 