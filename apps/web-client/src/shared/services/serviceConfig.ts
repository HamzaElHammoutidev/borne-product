// Import real services
import authService from './authService';
import clientService from './clientService';
import invoiceService from './invoiceService';
import quoteService from './quoteService';
import numberingService from './numberingService';
import enterpriseService from './enterpriseService';
import userService from './userService';
import productService from './productService';

// Import mock services
import mockAuthService from './mockServices/mockAuthService';
import mockClientService from './mockServices/mockClientService';
import mockInvoiceService from './mockServices/mockInvoiceService';
import mockQuoteService from './mockServices/mockQuoteService';
import mockNumberingService from './mockServices/mockNumberingService';
import mockEnterpriseService from './mockServices/mockEnterpriseService';

// Configuration object
interface ServiceConfig {
  useMockServices: boolean;
}

// Default to real services to integrate with Java backend
const config: ServiceConfig = {
  useMockServices: import.meta.env.VITE_USE_MOCK_SERVICES === 'true',
};

// Service exports based on configuration
export const getAuthService = () => {
  return config.useMockServices ? mockAuthService : authService;
};

export const getClientService = () => {
  return config.useMockServices ? mockClientService : clientService;
};

export const getInvoiceService = () => {
  return config.useMockServices ? mockInvoiceService : invoiceService;
};

export const getQuoteService = () => {
  return config.useMockServices ? mockQuoteService : quoteService;
};

export const getNumberingService = () => {
  return config.useMockServices ? mockNumberingService : numberingService;
};

export const getEnterpriseService = () => {
  return config.useMockServices ? mockEnterpriseService : enterpriseService;
};

export const getUserService = () => {
  return config.useMockServices ? userService : userService; // No mock implementation for user service yet
};

// Toggle mock services on/off
export const setUseMockServices = (useMock: boolean) => {
  config.useMockServices = useMock;
  console.log(`Using ${useMock ? 'mock' : 'real'} services`);
};

// Get current configuration
export const getServiceConfig = (): ServiceConfig => {
  return { ...config };
};

// Export for direct usage
export default {
  getAuthService,
  getClientService,
  getInvoiceService,
  getQuoteService,
  getNumberingService,
  getEnterpriseService,
  getUserService,
  setUseMockServices,
  getServiceConfig,
}; 