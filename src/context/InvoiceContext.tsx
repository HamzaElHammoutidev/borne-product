
import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from "sonner";
import { useNavigate } from 'react-router-dom';
import invoiceService, { Invoice, InvoiceItem, CreateInvoiceRequest, UpdateInvoiceRequest } from '@/services/invoiceService';
import { useNumbering } from '@/context/NumberingContext';
import { useQuote } from './QuoteContext';

// Export the types so they can be imported by other components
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
  addInvoice: (invoice: CreateInvoiceRequest) => Promise<string>; // For backward compatibility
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
      const fetchedInvoices = await invoiceService.getAllInvoices();
      setInvoices(fetchedInvoices);
    } catch (error) {
      console.error("Error fetching invoices:", error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible de charger les factures."
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Function to create an invoice from a quote - moved inside the component
  const createInvoiceFromQuote = async (quoteId: string, dueDate: string): Promise<CreateInvoiceRequest> => {
    const quote = getQuoteById(quoteId);
    
    if (!quote) {
      throw new Error("Quote not found");
    }
    
    // Create invoice from quote data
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
      quoteRef: quote.number
    };
    
    // Return invoice data
    return invoiceData;
  };

  const createInvoice = async (invoice: CreateInvoiceRequest): Promise<string> => {
    setIsLoading(true);
    
    try {
      // Use the numbering service to generate a number
      let documentNumber = '';
      try {
        // docType should match what's configured in the numbering service
        documentNumber = await generateNumber('Invoice');
      } catch (error) {
        console.error("Error generating invoice number:", error);
        // Fallback in case numbering service fails
        documentNumber = `FACT-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000)}`;
      }
      
      const invoiceWithNumber = {
        ...invoice,
        number: documentNumber,
        createdAt: new Date().toISOString()
      };
      
      const newInvoice = await invoiceService.createInvoice(invoiceWithNumber);
      setInvoices(prev => [...prev, newInvoice]);
      
      toast("Facture créée", {
        description: `La facture ${newInvoice.number} a été créée avec succès.`
      });
      
      return newInvoice.id;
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

  // Legacy support for existing code
  const addInvoice = async (invoice: CreateInvoiceRequest): Promise<string> => {
    return createInvoice(invoice);
  };

  const updateInvoice = async (id: string, invoice: UpdateInvoiceRequest) => {
    setIsLoading(true);
    
    try {
      await invoiceService.updateInvoice(id, invoice);
      
      setInvoices(prev => {
        const updatedInvoices = prev.map(i => {
          if (i.id === id) {
            return { ...i, ...invoice } as Invoice;
          }
          return i;
        });
        return updatedInvoices;
      });
      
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

  const archiveInvoice = async (id: string) => {
    setIsLoading(true);
    
    try {
      await invoiceService.archiveInvoice(id);
      
      setInvoices(prev => {
        const updatedInvoices = prev.map(invoice => {
          if (invoice.id === id) {
            return { ...invoice, archived: true, status: 'archived' as const };
          }
          return invoice;
        });
        return updatedInvoices;
      });
      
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
      await invoiceService.deleteInvoice(id);
      
      setInvoices(prev => prev.filter(invoice => invoice.id !== id));
      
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
    setIsLoading(true);
    
    try {
      const invoice = await invoiceService.getInvoice(id);
      return invoice;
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

  // Synchronous method to get an invoice by id from the local state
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
