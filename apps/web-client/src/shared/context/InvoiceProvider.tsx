import React, { ReactNode, useContext, createContext, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthProvider';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { 
  useInvoices as useInvoicesHook, 
  useInvoice as useInvoiceHook 
} from '../hooks/useInvoices';
import { Invoice, CreateInvoiceInput, UpdateInvoiceInput } from '../types/invoice';
import { InvoiceQueryParams } from '../services/invoiceService';

/**
 * Invoice Context Type Definitions
 */
export interface CreateInvoiceInput {
  clientId: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  items: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    taxRate?: number;
    sortOrder?: number;
  }>;
  status?: string;
  notes?: string;
  paymentTerms?: string;
  currency?: string;
  priority?: string;
  quoteId?: string;
  enterpriseId?: string;
  [key: string]: any;
}

export interface UpdateInvoiceInput {
  clientId?: string;
  invoiceNumber?: string;
  issueDate?: string;
  dueDate?: string;
  items?: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    taxRate?: number;
    sortOrder?: number;
  }>;
  status?: string;
  notes?: string;
  paymentTerms?: string;
  currency?: string;
  priority?: string;
  [key: string]: any;
}

// Create a context with a default value
const InvoiceContext = createContext<ReturnType<typeof useInvoicesHook> | null>(null);

/**
 * Custom hook to use the invoice context
 */
export const useInvoices = () => {
  const context = useContext(InvoiceContext);
  
  if (!context) {
    throw new Error('useInvoices must be used within an InvoiceProvider');
  }
  
  // Add compatibility layer for old API
  return {
    ...context,
    // Provide properties expected by components using the old API
    invoices: context.invoicesQuery?.data?.data || [],
    isLoading: context.invoicesQuery?.isLoading || false,
    // Map functions to match old API expectations
    addInvoice: async (invoice: CreateInvoiceInput): Promise<Invoice> => {
      const result = await context.createInvoice(invoice);
      return result as unknown as Invoice;
    },
    updateInvoice: async (id: string, invoice: UpdateInvoiceInput): Promise<Invoice> => {
      const result = await context.updateInvoice({ id, invoice });
      return result as unknown as Invoice;
    },
    deleteInvoice: async (id: string): Promise<void> => {
      await context.deleteInvoice(id);
    },
    getInvoice: async (id: string): Promise<Invoice | undefined> => {
      try {
        const invoiceQuery = useInvoiceHook(id);
        return invoiceQuery.data;
      } catch (error) {
        console.error('Error getting invoice:', error);
        return undefined;
      }
    },
    refreshInvoices: async (): Promise<void> => {
      await context.invoicesQuery?.refetch();
    }
  };
};

/**
 * Real-time WebSocket connection for invoice updates
 */
const useInvoiceWebSocket = (enterpriseId?: string) => {
  const queryClient = useQueryClient();

  useEffect(() => {
    // Only connect if we have a valid enterprise context and WebSocket is enabled
    console.log('WebSocket connection attempt:', { 
      enterpriseId, 
      websocketEnabled: import.meta.env.VITE_ENABLE_WEBSOCKET 
    });
    
    if (!enterpriseId || import.meta.env.VITE_ENABLE_WEBSOCKET === 'false') {
      console.log('WebSocket disabled or no enterprise context');
      return;
    }

    const handleWebSocketMessage = (data: any) => {
      switch (data.type) {
        case 'INVOICE_CREATED':
          // Invalidate and refetch invoice lists
          queryClient.invalidateQueries({ queryKey: ['invoices', 'list'] });
          toast.success('New invoice added', {
            description: `Invoice "${data.invoiceNumber}" has been created.`,
          });
          break;

        case 'INVOICE_UPDATED':
          // Update specific invoice in cache
          queryClient.setQueryData(['invoices', 'detail', data.id], data);
          queryClient.invalidateQueries({ queryKey: ['invoices', 'list'] });
          toast.success('Invoice updated', {
            description: `Invoice "${data.invoiceNumber}" has been updated.`,
          });
          break;

        case 'INVOICE_DELETED':
          // Remove invoice from cache
          queryClient.removeQueries({ queryKey: ['invoices', 'detail', data.id] });
          queryClient.invalidateQueries({ queryKey: ['invoices', 'list'] });
          toast.success('Invoice deleted', {
            description: 'An invoice has been deleted.',
          });
          break;

        case 'INVOICE_BULK_UPDATED':
          // Invalidate all invoice queries for bulk operations
          queryClient.invalidateQueries({ queryKey: ['invoices'] });
          toast.success('Bulk operation completed', {
            description: `${data.count} invoices have been updated.`,
          });
          break;

        default:
          console.log('Unknown WebSocket message type:', data.type);
      }
    };

    // TODO: Implement WebSocket connection using websocketService
    // const ws = websocketService.connect(enterpriseId, handleWebSocketMessage);
    
    // Cleanup on unmount
    return () => {
      // TODO: Disconnect WebSocket
      // ws.disconnect();
    };
  }, [enterpriseId, queryClient]);
};

/**
 * Invoice provider component with real-time updates
 */
export const InvoiceProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { selectedEnterprise } = useSuperAdmin();
  
  // Determine enterpriseId based on user role
  const enterpriseId = user?.role === 'superadmin' && selectedEnterprise 
    ? selectedEnterprise.id 
    : undefined;
  
  // Default query params
  const defaultParams: InvoiceQueryParams = {
    page: 1,
    limit: 20,
    sortBy: 'createdAt',
    sortOrder: 'desc',
    enterpriseId,
  };
  
  // Use the hook with enterprise context
  const invoices = useInvoicesHook(defaultParams, { staleTime: 1000 * 60 * 5 });
  
  // Set up real-time WebSocket connection
  useInvoiceWebSocket(enterpriseId);
  
  return (
    <InvoiceContext.Provider value={invoices}>
      {children}
    </InvoiceContext.Provider>
  );
};

export default InvoiceProvider;
