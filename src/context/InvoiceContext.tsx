
import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from "sonner";
import { useNavigate } from 'react-router-dom';
import { Invoice, InvoiceItem, CreateInvoiceRequest, UpdateInvoiceRequest } from '@/services/invoiceService';
import { useNumbering } from '@/context/NumberingContext';
import { useQuote } from './QuoteContext';

// Export these types so they can be used elsewhere
export type { Invoice, InvoiceItem };

interface InvoiceContextType {
  invoices: Invoice[];
  isLoading: boolean;
  createInvoice: (invoice: CreateInvoiceRequest) => Promise<string>;
  updateInvoice: (id: string, invoice: UpdateInvoiceRequest) => Promise<void>;
  deleteInvoice: (id: string) => Promise<void>;
  archiveInvoice: (id: string) => Promise<void>;
  getInvoice: (id: string) => Promise<Invoice | undefined>;
  getInvoiceById: (id: string) => Invoice | undefined;
  fetchInvoices: () => Promise<void>;
  createInvoiceFromQuote: (quoteId: string, dueDate: string) => Promise<CreateInvoiceRequest>;
  addInvoice: (invoice: CreateInvoiceRequest) => Promise<string>;
}

const InvoiceContext = createContext<InvoiceContextType | undefined>(undefined);

export const InvoiceProvider = ({ children }: { children: React.ReactNode }) => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const { getQuoteById } = useQuote();
  const { generateNumber } = useNumbering();

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    setIsLoading(true);
    try {
      // Load from localStorage if available
      const storedInvoices = localStorage.getItem('invoices');
      if (storedInvoices) {
        setInvoices(JSON.parse(storedInvoices));
      } else {
        // Initialize with empty array
        localStorage.setItem('invoices', JSON.stringify([]));
        setInvoices([]);
      }
    } catch (error) {
      console.error("Error fetching invoices:", error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible de charger les factures."
      });
      setInvoices([]);
    } finally {
      setIsLoading(false);
    }
  };

  const createInvoiceFromQuote = async (quoteId: string, dueDate: string): Promise<CreateInvoiceRequest> => {
    const quote = getQuoteById(quoteId);
    
    if (!quote) {
      throw new Error("Quote not found");
    }
    
    // Generate a default number
    const invoiceNumber = `FACT-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000)}`;
    
    const invoiceData: CreateInvoiceRequest = {
      clientId: quote.clientId,
      date: new Date().toISOString().slice(0, 10),
      dueDate: dueDate,
      items: quote.items,
      totalHT: quote.totalHT,
      totalTTC: quote.totalTTC,
      notes: quote.notes,
      status: 'draft',
      quoteId: quote.id,
      quoteRef: quote.number,
      number: invoiceNumber
    };
    
    return invoiceData;
  };

  const createInvoice = async (invoice: CreateInvoiceRequest): Promise<string> => {
    setIsLoading(true);
    
    try {
      // Create a new invoice with ID and createdAt
      const newInvoice: Invoice = {
        ...invoice,
        id: `invoice-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      
      // Update state and localStorage
      const updatedInvoices = [...invoices, newInvoice];
      setInvoices(updatedInvoices);
      localStorage.setItem('invoices', JSON.stringify(updatedInvoices));
      
      toast("Facture créée", {
        description: `La facture ${newInvoice.number} a été créée avec succès.`,
      });
      
      return newInvoice.id;
    } catch (error) {
      console.error("Error creating invoice:", error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible de créer la facture.",
      });
      return '';
    } finally {
      setIsLoading(false);
    }
  };

  const addInvoice = async (invoice: CreateInvoiceRequest): Promise<string> => {
    return createInvoice(invoice);
  };

  const updateInvoice = async (id: string, invoice: UpdateInvoiceRequest) => {
    setIsLoading(true);
    
    try {
      const currentInvoice = invoices.find(i => i.id === id);
      if (!currentInvoice) {
        throw new Error("Invoice not found");
      }
      
      const updatedInvoice = {
        ...currentInvoice,
        ...invoice,
      };
      
      // Update state and localStorage
      const updatedInvoices = invoices.map(i => i.id === id ? updatedInvoice : i);
      setInvoices(updatedInvoices);
      localStorage.setItem('invoices', JSON.stringify(updatedInvoices));
      
      toast("Facture mise à jour", {
        description: "La facture a été mise à jour avec succès."
      });
    } catch (error) {
      console.error("Error updating invoice:", error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible de mettre à jour la facture."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const archiveInvoice = async (id: string) => {
    setIsLoading(true);
    
    try {
      const currentInvoice = invoices.find(i => i.id === id);
      if (!currentInvoice) {
        throw new Error("Invoice not found");
      }
      
      const archivedInvoice = {
        ...currentInvoice,
        status: 'archived' as const,
        archived: true
      };
      
      // Update state and localStorage
      const updatedInvoices = invoices.map(i => i.id === id ? archivedInvoice : i);
      setInvoices(updatedInvoices);
      localStorage.setItem('invoices', JSON.stringify(updatedInvoices));
      
      toast("Facture archivée", {
        description: "La facture a été archivée avec succès."
      });
    } catch (error) {
      console.error("Error archiving invoice:", error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible d'archiver la facture."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const deleteInvoice = async (id: string) => {
    setIsLoading(true);
    
    try {
      // Update state and localStorage
      const updatedInvoices = invoices.filter(i => i.id !== id);
      setInvoices(updatedInvoices);
      localStorage.setItem('invoices', JSON.stringify(updatedInvoices));
      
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

  const getInvoice = async (id: string): Promise<Invoice | undefined> => {
    return getInvoiceById(id);
  };

  const getInvoiceById = (id: string): Invoice | undefined => {
    return invoices.find(invoice => invoice.id === id);
  };

  return (
    <InvoiceContext.Provider
      value={{
        invoices,
        isLoading,
        createInvoice,
        updateInvoice,
        deleteInvoice,
        archiveInvoice,
        getInvoice,
        getInvoiceById,
        fetchInvoices,
        createInvoiceFromQuote,
        addInvoice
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
