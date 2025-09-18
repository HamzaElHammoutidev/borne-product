import React, { createContext, useContext, ReactNode } from 'react';
import { useInvoices as useInvoicesHook } from '@/shared/hooks/useInvoices';
import { useInvoiceWebSocket } from '@/shared/hooks/useInvoiceWebSocket';
import userDataService from '@/shared/services/userDataService';
import { 
  Invoice, 
  InvoiceItem, 
  Payment, 
  CreateInvoiceInput, 
  CreateInvoiceItemInput, 
  UpdateInvoiceInput, 
  UpdateInvoiceItemInput 
} from '@/shared/types/shared';

// Re-export types for convenience
export type { 
  Invoice, 
  InvoiceItem, 
  Payment, 
  CreateInvoiceInput, 
  CreateInvoiceItemInput, 
  UpdateInvoiceInput, 
  UpdateInvoiceItemInput 
};

export interface CreatePaymentInput {
  amount: number;
  paymentDate: string;
  paymentMethod: 'BANK_TRANSFER' | 'CASH' | 'CHECK' | 'CREDIT_CARD' | 'PAYPAL' | 'OTHER';
  reference?: string;
  notes?: string;
  [key: string]: any;
}

export interface UpdatePaymentInput {
  amount?: number;
  paymentDate?: string;
  paymentMethod?: 'BANK_TRANSFER' | 'CASH' | 'CHECK' | 'CREDIT_CARD' | 'PAYPAL' | 'OTHER';
  reference?: string;
  notes?: string;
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
    createInvoice: async (invoice: CreateInvoiceInput): Promise<Invoice> => {
      try {
        await context.createInvoice(invoice);
        // Return a mock invoice for now - in a real app, the mutation would return the created invoice
        return {} as Invoice;
      } catch (error) {
        console.error('Error creating invoice:', error);
        throw error;
      }
    },
    updateInvoice: async (id: string, invoice: UpdateInvoiceInput): Promise<Invoice> => {
      await context.updateInvoice({ id, invoice });
      // Return a mock invoice for now - in a real app, the mutation would return the updated invoice
      return {} as Invoice;
    },
    deleteInvoice: async (id: string): Promise<void> => {
      await context.deleteInvoice(id);
    },
    markAsSent: async (id: string): Promise<Invoice> => {
      await context.markAsSent(id);
      // Return a mock invoice for now - in a real app, the mutation would return the updated invoice
      return {} as Invoice;
    },
    markAsPaid: async (id: string): Promise<Invoice> => {
      await context.markAsPaid(id);
      // Return a mock invoice for now - in a real app, the mutation would return the updated invoice
      return {} as Invoice;
    },
    markAsCancelled: async (id: string): Promise<Invoice> => {
      await context.markAsCancelled(id);
      // Return a mock invoice for now - in a real app, the mutation would return the updated invoice
      return {} as Invoice;
    },
    archiveInvoice: async (id: string): Promise<void> => {
      await context.archiveInvoice(id);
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
    // New methods for invoice items
    addInvoiceItem: async (invoiceId: string, item: CreateInvoiceItemInput): Promise<Invoice> => {
      await context.addInvoiceItem({ invoiceId, item });
      // Return a mock invoice for now - in a real app, the mutation would return the updated invoice
      return {} as Invoice;
    },
    updateInvoiceItem: async (invoiceId: string, itemId: string, item: UpdateInvoiceItemInput): Promise<Invoice> => {
      await context.updateInvoiceItem({ invoiceId, itemId, item });
      // Return a mock invoice for now - in a real app, the mutation would return the updated invoice
      return {} as Invoice;
    },
    removeInvoiceItem: async (invoiceId: string, itemId: string): Promise<Invoice> => {
      await context.removeInvoiceItem({ invoiceId, itemId });
      // Return a mock invoice for now - in a real app, the mutation would return the updated invoice
      return {} as Invoice;
    },
    // New methods for payments
    addPayment: async (invoiceId: string, payment: CreatePaymentInput): Promise<Invoice> => {
      await context.addPayment({ invoiceId, payment });
      // Return a mock invoice for now - in a real app, the mutation would return the updated invoice
      return {} as Invoice;
    },
    updatePayment: async (invoiceId: string, paymentId: string, payment: UpdatePaymentInput): Promise<Invoice> => {
      await context.updatePayment({ invoiceId, paymentId, payment });
      // Return a mock invoice for now - in a real app, the mutation would return the updated invoice
      return {} as Invoice;
    },
    removePayment: async (invoiceId: string, paymentId: string): Promise<Invoice> => {
      await context.removePayment({ invoiceId, paymentId });
      // Return a mock invoice for now - in a real app, the mutation would return the updated invoice
      return {} as Invoice;
    },
    getInvoicePayments: async (invoiceId: string): Promise<Payment[]> => {
      // This would need to be implemented in the useInvoices hook
      return [];
    },
    // Statistics methods
    getInvoiceStats: async (): Promise<any> => {
      // This would need to be implemented in the useInvoices hook
      return {};
    },
    getOverdueInvoices: async (): Promise<Invoice[]> => {
      // This would need to be implemented in the useInvoices hook
      return [];
    },
    getInvoicesDueSoon: async (daysAhead: number = 7): Promise<Invoice[]> => {
      // This would need to be implemented in the useInvoices hook
      return [];
    },
    createInvoiceFromQuote: async (quoteId: string, dueDate: string): Promise<CreateInvoiceInput> => {
      console.log("InvoiceProvider: Creating invoice from quote", quoteId, dueDate);
      
      // Since we can't directly call the context implementation, we need to reimplement the logic
      // Get the quote from the quote service
      try {
        // First try to get the quote from the quote context or service
        const quoteService = require('@/services/quoteService').default;
        const quote = await quoteService.getQuote(quoteId);
        
        if (!quote) {
          console.error("InvoiceProvider: Quote not found:", quoteId);
          throw new Error("Quote not found");
        }
        
        console.log("InvoiceProvider: Quote data retrieved:", quote);
        
        // Verify the quote has a clientId - this is critical
        if (!quote.clientId) {
          console.error("InvoiceProvider: Quote is missing clientId, cannot create invoice");
          throw new Error("Quote is missing required client information");
        }
        
        // Generate a temporary invoice number
        const tempNumber = `TEMP-${new Date().getTime()}`;
        
        // Ensure items is an array and has required properties
        const items = Array.isArray(quote.items) ? 
          quote.items.map(item => ({
            ...item,
            id: item.id || `item-${Math.random().toString(36).substr(2, 9)}`, // Ensure each item has an ID
            description: item.description || 'Item sans description',
            quantity: item.quantity || 1,
            unitPrice: item.unitPrice || 0,
            taxRate: item.taxRate !== undefined ? item.taxRate : 20, // Default to 20% tax if missing
          })) : 
          []; // Empty array as fallback

        if (items.length === 0) {
          console.warn("InvoiceProvider: Quote has no items, adding a default item");
          items.push({
            id: `item-${Date.now()}`,
            description: 'Item du devis', 
            quantity: 1, 
            unitPrice: quote.totalHT || 0, 
            taxRate: 20 
          });
        }
        
        // Create invoice data from the quote
        const invoiceData: CreateInvoiceInput = {
          clientId: quote.clientId, // Ensure this is always set
          issueDate: new Date().toISOString().split('T')[0],
          dueDate,
          invoiceNumber: tempNumber,
          items: items.map(item => ({
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            vatRate: item.vatRate || 20,
            sortOrder: item.sortOrder || 0
          })),
          notes: quote.notes || '',
          quoteId: quote.id,
        };
        
        console.log("InvoiceProvider: Generated invoice data:", invoiceData);
        
        // Final verification
        if (!invoiceData.clientId) {
          console.error("InvoiceProvider: Generated invoice missing clientId");
          throw new Error("Failed to create invoice: missing client ID");
        }
        
        return invoiceData;
      } catch (error) {
        console.error("InvoiceProvider: Error in createInvoiceFromQuote:", error);
        throw error;
      }
    },
    addInvoice: async (invoice: CreateInvoiceInput): Promise<string> => {
      try {
        console.log("InvoiceProvider: Adding invoice", invoice);
        // Validate required fields
        if (!invoice.clientId) {
          throw new Error("Invoice must have a client ID");
        }
        
        // Call the mutate function
        await context.createInvoice(invoice);
        
        // Since the mutation doesn't return the ID directly, we need to get it another way
        // We would normally fetch it or return it from the API
        // For now, we'll return a dummy ID since we need to fix the flow
        const dummyId = `inv-${Date.now()}`;
        console.log("InvoiceProvider: Invoice added successfully, returning ID:", dummyId);
        
        return dummyId;
      } catch (error) {
        console.error('Error adding invoice:', error);
        throw error; // Re-throw the error for proper handling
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
  
  // Initialize WebSocket connection for real-time updates
  const enterpriseId = userDataService.getEnterpriseId();
  useInvoiceWebSocket(enterpriseId);
  
  return (
    <InvoiceContext.Provider value={invoices}>
      {children}
    </InvoiceContext.Provider>
  );
};

export default InvoiceProvider; 