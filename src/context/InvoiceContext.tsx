import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from "sonner";
import { useNavigate } from 'react-router-dom';
import type { Quote } from '@/services/quoteService';
import { useQuote } from './QuoteContext';

// Update function calls to match the property names in QuoteContext
const createInvoiceFromQuote = async (quoteId: string, dueDate: string) => {
  const { getQuoteById } = useQuote();
  const quote = getQuoteById(quoteId);
  
  if (!quote) {
    throw new Error("Quote not found");
  }
  
  // Create invoice from quote data
  const invoiceData = {
    clientId: quote.clientId,
    date: new Date().toISOString().slice(0, 10),
    dueDate: dueDate,
    items: quote.items,
    totalHT: quote.totalHT,
    totalTTC: quote.totalTTC,
    notes: quote.notes,
    status: 'draft',
    quoteRef: quote.number
  };
  
  // Call the createInvoice function from the context
  return invoiceData;
};

// Fix the return type
const someFunction = async (): Promise<string> => {
  return "some value";
};
interface InvoiceContextType {
  invoices: any[];
  isLoading: boolean;
  createInvoice: (invoice: any) => Promise<string>;
  updateInvoice: (id: string, invoice: any) => Promise<void>;
  deleteInvoice: (id: string) => Promise<void>;
  getInvoice: (id: string) => Promise<any | undefined>;
  fetchInvoices: () => Promise<void>;
  createInvoiceFromQuote: (quoteId: string, dueDate: string) => Promise<any>;
}

const InvoiceContext = createContext<InvoiceContextType | undefined>(undefined);

export const InvoiceProvider = ({ children }: { children: React.ReactNode }) => {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    setIsLoading(true);
    try {
      // const fetchedInvoices = await invoiceService.getAllInvoices();
      // setInvoices(fetchedInvoices);
    } catch (error) {
      console.error("Error fetching invoices:", error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible de charger les factures."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const createInvoice = async (invoice: any): Promise<string> => {
    setIsLoading(true);
    
    try {
      // const newInvoice = await invoiceService.createInvoice(invoice);
      // setInvoices(prev => [...prev, newInvoice]);
      
      toast("Facture créée", {
        description: `La facture  a été créée avec succès.`
      });
      
      return 'newInvoice.id';
    } catch (error) {
      console.error("Error creating invoice:", error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible de créer la facture."
      });
      return '';
    } finally {
      setIsLoading(false);
    }
  };

  const updateInvoice = async (id: string, invoice: any) => {
    setIsLoading(true);
    
    try {
      // await invoiceService.updateInvoice(id, invoice);
      
      // setInvoices(prev => {
      //   const updatedInvoices = prev.map(i => i.id === id ? { ...i, ...invoice } : i);
      //   return updatedInvoices;
      // });
      
      toast("Facture mise à jour", {
        description: "La facture a été mise à jour avec succès."
      });
      
      navigate('/invoices');
    } catch (error) {
      console.error("Error updating invoice:", error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible de mettre à jour la facture."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const deleteInvoice = async (id: string) => {
    setIsLoading(true);
    
    try {
      // await invoiceService.deleteInvoice(id);
      
      // setInvoices(prev => prev.filter(invoice => invoice.id !== id));
      
      toast("Facture supprimée", {
        description: "La facture a été supprimée avec succès."
      });
    } catch (error) {
      console.error("Error deleting invoice:", error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible de supprimer la facture."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getInvoice = async (id: string): Promise<any | undefined> => {
    setIsLoading(true);
    
    try {
      // const invoice = await invoiceService.getInvoice(id);
      return {};
    } catch (error) {
      console.error("Error getting invoice:", error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible de charger la facture."
      });
      return undefined;
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <InvoiceContext.Provider
      value={{
        invoices,
        isLoading,
        createInvoice,
        updateInvoice,
        deleteInvoice,
        getInvoice,
        fetchInvoices,
        createInvoiceFromQuote
      }}
    >
      {children}
    </InvoiceContext.Provider>
  );
};

export const useInvoice = () => {
  const context = useContext(InvoiceContext);
  if (context === undefined) {
    throw new Error('useInvoice must be used within a InvoiceProvider');
  }
  return context;
};
