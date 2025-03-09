import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from "sonner";
import { useNavigate } from 'react-router-dom';
import invoiceService from '@/services/invoiceService';
import { useNumbering } from '@/context/NumberingContext';
import { useQuote } from './QuoteContext';
import clientService from '@/services/clientService';
import userDataService from '@/services/userDataService';
import { Invoice, InvoiceItem, CreateInvoiceInput, UpdateInvoiceInput } from '@bizsecure/shared';

// Re-export useInvoice from InvoiceProvider to ensure compatibility
export { useInvoice } from './InvoiceProvider';

// Export these types so they can be used elsewhere
export type { Invoice, InvoiceItem, CreateInvoiceInput, UpdateInvoiceInput };

// The rest of this file is kept for backward compatibility
// but the useInvoice implementation is now delegated to InvoiceProvider

interface InvoiceContextType {
  invoices: Invoice[];
  isLoading: boolean;
  createInvoice: (invoice: CreateInvoiceInput) => Promise<string>;
  updateInvoice: (id: string, invoice: UpdateInvoiceInput) => Promise<void>;
  deleteInvoice: (id: string) => Promise<void>;
  archiveInvoice: (id: string) => Promise<void>;
  getInvoice: (id: string) => Promise<Invoice | undefined>;
  getInvoiceById: (id: string) => Invoice | undefined;
  fetchInvoices: () => Promise<void>;
  createInvoiceFromQuote: (quoteId: string, dueDate: string) => Promise<CreateInvoiceInput>;
  addInvoice: (invoice: CreateInvoiceInput) => Promise<string>;
}

// Note: This context is no longer directly used by components
// It's kept for backward compatibility only
const InvoiceContext = createContext<InvoiceContextType | undefined>(undefined);

// This provider is now replaced by InvoiceProvider from InvoiceProvider.tsx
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
      console.log("InvoiceContext: Fetching invoices...");
      // The service will automatically filter by the user's enterpriseId
      // using the userDataService instead of localStorage
      const fetchedInvoices = await invoiceService.getAllInvoices();
      console.log(`InvoiceContext: Fetched ${fetchedInvoices.length} invoices for enterprise`);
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

  const createInvoiceFromQuote = async (quoteId: string, dueDate: string): Promise<CreateInvoiceInput> => {
    const quote = getQuoteById(quoteId);
    
    if (!quote) {
      toast.error("Quote not found");
      throw new Error("Quote not found");
    }
    
    // Generate a temporary invoice number, this will be replaced with a real one on save
    const tempNumber = `TEMP-${new Date().getTime()}`;
    
    const invoiceData: CreateInvoiceInput = {
      clientId: quote.clientId,
      date: new Date().toISOString().slice(0, 10),
      dueDate, // use the provided due date
      number: tempNumber,
      status: 'draft',
      items: quote.items,
      totalHT: quote.totalHT || 0,
      totalTTC: quote.totalTTC || 0,
      notes: quote.notes,
      quoteId: quote.id,
      quoteRef: quote.number,
    };
    
    return invoiceData;
  };

  const createInvoice = async (invoice: CreateInvoiceInput): Promise<string> => {
    setIsLoading(true);
    
    try {
      // Validate that the client exists
      try {
        await clientService.getClient(invoice.clientId);
      } catch (error) {
        console.error("Error verifying client:", error);
        throw new Error("Client not found");
      }

      let documentNumber = '';
      try {
        console.log("Generating invoice number using numbering service");
        documentNumber = await generateNumber('Invoice');
        console.log("Generated invoice number:", documentNumber);
      } catch (error) {
        console.error("Error generating invoice number:", error);
        documentNumber = `FACT-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000)}`;
        console.log("Using fallback invoice number:", documentNumber);
      }
      
      const invoiceWithNumber = {
        ...invoice,
        number: documentNumber, // Ensure number is set
        createdAt: new Date().toISOString()
      };
      
      console.log("Creating invoice with data:", invoiceWithNumber);
      const newInvoice = await invoiceService.createInvoice(invoiceWithNumber);
      console.log("Received new invoice from server:", newInvoice);
      
      setInvoices(prev => [...prev, newInvoice]);
      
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

  const addInvoice = async (invoice: CreateInvoiceInput): Promise<string> => {
    return createInvoice(invoice);
  };

  const updateInvoice = async (id: string, invoice: UpdateInvoiceInput) => {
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

  const getInvoiceById = (id: string): Invoice | undefined => {
    // First try to find it in already loaded invoices
    const invoice = invoices.find(invoice => invoice.id === id);
    
    if (invoice) {
      return invoice;
    }
    
    // If not found and we're not already loading, trigger a fetch
    if (!isLoading) {
      // Set loading to true to prevent multiple simultaneous fetches
      setIsLoading(true);
      
      // Try to fetch it from the server
      invoiceService.getInvoice(id)
        .then(fetchedInvoice => {
          // Add the fetched invoice to our state
          setInvoices(prev => {
            // Check if it's already in the array (might have been added while we were fetching)
            const alreadyExists = prev.some(i => i.id === fetchedInvoice.id);
            if (alreadyExists) {
              return prev.map(i => i.id === fetchedInvoice.id ? fetchedInvoice : i);
            } else {
              return [...prev, fetchedInvoice];
            }
          });
        })
        .catch(error => {
          console.error("Error fetching invoice by ID:", error);
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
    
    // We return undefined here, but the UI should handle showing a loading state
    // until the data is fetched and the component re-renders
    return undefined;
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

// This hook is no longer directly used
// It's replaced by useInvoice from InvoiceProvider.tsx
// But we keep it for backward compatibility
const _useInvoiceLegacy = () => {
  const context = useContext(InvoiceContext);
  if (context === undefined) {
    throw new Error('useInvoice must be used within a InvoiceProvider');
  }
  return context;
};
