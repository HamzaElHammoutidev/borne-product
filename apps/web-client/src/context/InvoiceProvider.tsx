import React, { createContext, useContext, ReactNode } from 'react';
import { useInvoices as useInvoicesHook } from '@/hooks/useInvoices';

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

const InvoiceContext = createContext<ReturnType<typeof useInvoicesHook> | null>(null);

export const useInvoice = () => {
  const context = useContext(InvoiceContext);
  
  if (!context) {
    throw new Error('useInvoice must be used within an InvoiceProvider');
  }
  
  return {
    ...context,
    invoices: context.invoicesQuery?.data || [],
    isLoading: context.invoicesQuery?.isLoading || false,
    createInvoice: async (invoice: CreateInvoiceInput): Promise<string> => {
      try {
        const result = await context.createInvoice(invoice);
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
      const invoice = context.invoicesQuery?.data?.find(i => i.id === id);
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
      return context.invoicesQuery?.data?.find(i => i.id === id);
    },
    fetchInvoices: async (): Promise<void> => {
      await context.invoicesQuery?.refetch();
    },
    createInvoiceFromQuote: async (quoteId: string, dueDate: string): Promise<CreateInvoiceInput> => {
      console.log("InvoiceProvider: Creating invoice from quote", quoteId, dueDate);
      
      try {
        const quoteService = require('@/services/quoteService').default;
        const quote = await quoteService.getQuote(quoteId);
        
        if (!quote) {
          console.error("InvoiceProvider: Quote not found:", quoteId);
          throw new Error("Quote not found");
        }
        
        console.log("InvoiceProvider: Quote data retrieved:", quote);
        
        if (!quote.clientId) {
          console.error("InvoiceProvider: Quote is missing clientId, cannot create invoice");
          throw new Error("Quote is missing required client information");
        }
        
        const tempNumber = `TEMP-${new Date().getTime()}`;
        
        const items = Array.isArray(quote.items) ? 
          quote.items.map(item => ({
            ...item,
            id: item.id || `item-${Math.random().toString(36).substr(2, 9)}`,
            description: item.description || 'Item sans description',
            quantity: item.quantity || 1,
            unitPrice: item.unitPrice || 0,
            taxRate: item.taxRate !== undefined ? item.taxRate : 20,
          })) : 
          [];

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
        
        const invoiceData: CreateInvoiceInput = {
          clientId: quote.clientId,
          date: new Date().toISOString().split('T')[0],
          dueDate,
          number: tempNumber,
          status: 'draft',
          items,
          totalHT: quote.totalHT || 0,
          totalTTC: quote.totalTTC || 0,
          notes: quote.notes || '',
          quoteId: quote.id,
          quoteRef: quote.number || '',
        };
        
        console.log("InvoiceProvider: Generated invoice data:", invoiceData);
        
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
        if (!invoice.clientId) {
          throw new Error("Invoice must have a client ID");
        }
        
        await context.createInvoice(invoice);
        
        const dummyId = `inv-${Date.now()}`;
        console.log("InvoiceProvider: Invoice added successfully, returning ID:", dummyId);
        
        return dummyId;
      } catch (error) {
        console.error('Error adding invoice:', error);
        throw error;
      }
    }
  };
};

export const InvoiceProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const invoices = useInvoicesHook();
  
  return (
    <InvoiceContext.Provider value={invoices}>
      {children}
    </InvoiceContext.Provider>
  );
};

export default InvoiceProvider;
