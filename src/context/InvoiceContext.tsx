import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useNumbering } from './NumberingContext';
import { Quote, useQuote } from './QuoteContext';
import { invoiceDataService } from '@/services/dataService';
// Removed useInvalidateData import - no API integrations

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Invoice {
  id: string;
  number: string;
  date: string;
  dueDate: string;
  clientId: string;
  items: InvoiceItem[];
  notes: string;
  description: string;
  status: 'draft' | 'paid' | 'overdue' | 'cancelled';
  totalHT: number;
  totalTTC: number;
  createdAt: Date;
  quoteId?: string;
  paymentMethod?: string;
  paymentDate?: string;
  advanceAmount?: number;
  advancePercent?: number;
  advanceDate?: string;
  vatRate: number;
}

interface InvoiceContextType {
  invoices: Invoice[];
  addInvoice: (invoice: Omit<Invoice, 'id' | 'number' | 'createdAt'>) => Promise<Invoice>;
  updateInvoice: (id: string, invoice: Partial<Omit<Invoice, 'id' | 'number' | 'createdAt'>>) => Promise<Invoice>;
  deleteInvoice: (id: string) => Promise<void>;
  getInvoiceById: (id: string) => Invoice | undefined;
  createInvoiceFromQuote: (quoteId: string, dueDate: string) => Promise<Invoice>;
  addAdvancePayment: (id: string, data: {amount?: number, percent?: number}) => Promise<Invoice>;
  loadInvoices: () => void;
}

const InvoiceContext = createContext<InvoiceContextType | undefined>(undefined);

export const InvoiceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast();
  const { generateNumber } = useNumbering();
  const { getQuoteById, updateQuote } = useQuote();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  
  // Lazy load invoices only when explicitly called
  const loadInvoices = useCallback(() => {
    if (isInitialized) {
      return;
    }
    
    try {
      const storedInvoices = invoiceDataService.getAll();
      setInvoices(storedInvoices);
      setIsInitialized(true);
    } catch (error) {
      console.error('Error loading invoices:', error);
      setInvoices([]);
    }
  }, [isInitialized]);

  const addInvoice = async (invoiceData: Omit<Invoice, 'id' | 'number' | 'createdAt'>): Promise<Invoice> => {
    try {
      // Generate a unique invoice number using the numbering system
      const invoiceNumber = generateNumber('Invoice');
      
      const newInvoice: Invoice = {
        id: Date.now().toString(),
        number: invoiceNumber,
        createdAt: new Date(),
        ...invoiceData,
        description: invoiceData.description || "",
      };
      
      const updatedInvoices = [...invoices, newInvoice];
      setInvoices(updatedInvoices);
      
      // Persist to storage
      invoiceDataService.save(updatedInvoices);
      
      // No API cache invalidation needed
      
      toast({
        title: "Facture créée",
        description: `La facture ${invoiceNumber} a été créée avec succès.`,
      });
      
      return newInvoice;
    } catch (error) {
      console.error('Error adding invoice:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de créer la facture.",
      });
      throw error;
    }
  };

  const updateInvoice = async (
    id: string, 
    invoiceData: Partial<Omit<Invoice, 'id' | 'number' | 'createdAt'>>
  ): Promise<Invoice> => {
    try {
      const currentInvoices = isInitialized ? invoices : invoiceDataService.getAll();
      const existingInvoice = currentInvoices.find(inv => inv.id === id);
      
      if (!existingInvoice) {
        throw new Error('Invoice not found');
      }
      
      const updatedInvoice = { ...existingInvoice, ...invoiceData };
      const updatedInvoices = currentInvoices.map(invoice => 
        invoice.id === id ? updatedInvoice : invoice
      );
      
      setInvoices(updatedInvoices);
      
      // Persist to storage
      invoiceDataService.save(updatedInvoices);
      
      // No API cache invalidation needed
      
      toast({
        title: "Facture mise à jour",
        description: `La facture ${updatedInvoice.number} a été mise à jour avec succès.`,
      });
      
      return updatedInvoice;
    } catch (error) {
      console.error('Error updating invoice:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de mettre à jour la facture.",
      });
      throw error;
    }
  };

  const addAdvancePayment = async (
    id: string,
    data: {amount?: number, percent?: number}
  ): Promise<Invoice> => {
    try {
      const invoice = invoices.find(invoice => invoice.id === id);
      
      if (!invoice) {
        throw new Error('Invoice not found');
      }
      
      // Can't add advance to paid invoices
      if (invoice.status === 'paid') {
        throw new Error('Cannot add advance to paid invoice');
      }
      
      const updatedInvoice = await updateInvoice(id, {
        advanceAmount: data.amount,
        advancePercent: data.percent,
        advanceDate: new Date().toISOString().split('T')[0],
        // If advance is 100% of the invoice, mark as paid
        status: data.percent === 100 || data.amount === invoice.totalTTC ? 'paid' : invoice.status,
      });
      
      toast({
        title: "Avance enregistrée",
        description: `L'avance a été enregistrée avec succès sur la facture ${invoice.number}.`,
      });
      
      return updatedInvoice;
    } catch (error) {
      console.error('Error adding advance payment:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible d'enregistrer l'avance sur la facture.",
      });
      throw error;
    }
  };

  const deleteInvoice = async (id: string): Promise<void> => {
    try {
      const currentInvoices = isInitialized ? invoices : invoiceDataService.getAll();
      const invoiceToDelete = currentInvoices.find(invoice => invoice.id === id);
      
      if (!invoiceToDelete) {
        throw new Error('Invoice not found');
      }
      
      const updatedInvoices = currentInvoices.filter(invoice => invoice.id !== id);
      setInvoices(updatedInvoices);
      
      // Persist to storage
      invoiceDataService.save(updatedInvoices);
      
      // No API cache invalidation needed
      
      toast({
        title: "Facture supprimée",
        description: `La facture ${invoiceToDelete.number} a été supprimée avec succès.`,
      });
    } catch (error) {
      console.error('Error deleting invoice:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de supprimer la facture.",
      });
      throw error;
    }
  };

  const getInvoiceById = (id: string): Invoice | undefined => {
    // Try memory first, then storage
    const fromMemory = invoices.find(invoice => invoice.id === id);
    if (fromMemory) return fromMemory;
    
    return invoiceDataService.getById(id);
  };

  const createInvoiceFromQuote = async (quoteId: string, dueDate: string): Promise<Invoice> => {
    try {
      const quote = getQuoteById(quoteId);
      
      if (!quote) {
        throw new Error('Quote not found');
      }
      
      // Create new invoice from quote data with proper date formatting
      const newInvoice = await addInvoice({
        clientId: quote.clientId,
        date: new Date().toISOString().split('T')[0], // Ensures YYYY-MM-DD format
        dueDate,
        items: quote.items,
        notes: quote.notes,
        description: quote.description || "",
        status: 'draft',
        totalHT: quote.totalHT,
        totalTTC: quote.totalTTC,
        quoteId: quote.id,
        vatRate: quote.vatRate
      });
      
      // Update quote status to accepted
      await updateQuote(quoteId, { status: 'accepted' });
      
      toast({
        title: "Facture créée depuis devis",
        description: `La facture ${newInvoice.number} a été créée avec succès à partir du devis ${quote.number}.`,
      });
      
      return newInvoice;
    } catch (error) {
      console.error('Error creating invoice from quote:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de créer la facture à partir du devis.",
      });
      throw error;
    }
  };

  return (
    <InvoiceContext.Provider 
      value={{ 
        invoices, 
        addInvoice, 
        updateInvoice, 
        deleteInvoice,
        getInvoiceById,
        createInvoiceFromQuote,
        addAdvancePayment,
        loadInvoices
      }}
    >
      {children}
    </InvoiceContext.Provider>
  );
};

export const useInvoice = () => {
  const context = useContext(InvoiceContext);
  
  if (context === undefined) {
    throw new Error('useInvoice must be used within an InvoiceProvider');
  }
  
  return context;
};
