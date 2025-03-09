import React, { createContext, useContext, ReactNode } from 'react';
import { useInvoices as useInvoicesHook } from '@/hooks/useInvoices';

// Re-export types
export interface Invoice {
  id: string;
  number: string;
  date: string;
  dueDate?: string;
  clientId: string;
  items: InvoiceItem[];
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'archived' | string;
  totalHT?: number;
  totalTTC?: number;
  enterpriseId: string;
  [key: string]: any;
}

export interface InvoiceItem {
  id?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  tax?: number;
  discount?: number;
  total?: number;
  [key: string]: any;
}

export interface CreateInvoiceInput {
  number: string;
  date: string;
  dueDate?: string;
  clientId: string;
  items: InvoiceItem[];
  status: string;
  [key: string]: any;
}

export interface UpdateInvoiceInput {
  number?: string;
  date?: string;
  dueDate?: string;
  clientId?: string;
  items?: InvoiceItem[];
  status?: string;
  [key: string]: any;
}

// Create a context with a default value
const InvoiceContext = createContext<ReturnType<typeof useInvoicesHook> | null>(null);

/**
 * Custom hook to use the invoice context
 */
export const useInvoice = () => {
  const context = useContext(InvoiceContext);
  
  if (!context) {
    throw new Error('useInvoice must be used within an InvoiceProvider');
  }
  
  // Add compatibility layer for old API
  return {
    ...context,
    // Provide properties expected by components using the old API
    invoices: context.invoicesQuery.data || [],
    isLoading: context.invoicesQuery.isLoading,
    // Map functions to match old API expectations
    createInvoice: async (invoice: CreateInvoiceInput): Promise<string> => {
      try {
        const result = await context.createInvoice(invoice);
        // Return empty string as fallback
        return '';
      } catch (error) {
        console.error('Error creating invoice:', error);
        return '';
      }
    },
    updateInvoice: async (id: string, invoice: UpdateInvoiceInput): Promise<void> => {
      await context.updateInvoice({ id, invoice });
    },
    deleteInvoice: async (id: string): Promise<void> => {
      await context.deleteInvoice(id);
    },
    archiveInvoice: async (id: string): Promise<void> => {
      const invoice = context.invoicesQuery.data?.find(i => i.id === id);
      if (invoice) {
        await context.updateInvoice({ 
          id, 
          invoice: { 
            ...invoice,
            status: 'archived',
            archived: true
          } 
        });
      }
    },
    getInvoice: async (id: string): Promise<Invoice | undefined> => {
      const invoice = context.useInvoice(id);
      return invoice.data;
    },
    getInvoiceById: (id: string): Invoice | undefined => {
      return context.invoicesQuery.data?.find(i => i.id === id);
    },
    fetchInvoices: async (): Promise<void> => {
      await context.invoicesQuery.refetch();
    },
    createInvoiceFromQuote: async (quoteId: string, dueDate: string): Promise<CreateInvoiceInput> => {
      // This would need a more complex implementation based on your business logic
      // For now, we'll return a placeholder
      return {
        number: '',
        date: new Date().toISOString().split('T')[0],
        dueDate,
        clientId: '',
        items: [],
        status: 'draft',
        quoteId
      };
    },
    addInvoice: async (invoice: CreateInvoiceInput): Promise<string> => {
      try {
        const result = await context.createInvoice(invoice);
        // Return empty string as fallback
        return '';
      } catch (error) {
        console.error('Error adding invoice:', error);
        return '';
      }
    }
  };
};

/**
 * Invoice provider component
 */
export const InvoiceProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Use the hook directly
  const invoices = useInvoicesHook();
  
  return (
    <InvoiceContext.Provider value={invoices}>
      {children}
    </InvoiceContext.Provider>
  );
};

export default InvoiceProvider; 