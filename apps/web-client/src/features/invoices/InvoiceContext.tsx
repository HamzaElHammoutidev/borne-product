import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from "sonner";
import { useNavigate } from 'react-router-dom';
import invoiceService from '@/services/invoiceService';
import { useNumbering } from '@/context/NumberingContext';
import { useQuotes } from '@/context/QuoteProvider';
import { useClients } from './ClientProvider';
import clientService from '@/services/clientService';
import userDataService from '@/services/userDataService';
import { Invoice, InvoiceItem, CreateInvoiceInput, UpdateInvoiceInput } from '@bizsecure/shared';
import quoteService from '@/services/quoteService';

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
  const { getQuote } = useQuotes();
  const { generateNumber } = useNumbering();
  const { clients } = useClients();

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
    try {
      console.log(`Creating invoice from quote ${quoteId} with due date ${dueDate}`);
      
      // First try to get the quote from the context
      let quote = await getQuote(quoteId);
      console.log("Quote from context:", quote);
      
      // If not found in context, try to fetch it directly
      if (!quote) {
        try {
          console.log("Quote not found in context, fetching directly...");
          quote = await quoteService.getQuote(quoteId);
          console.log("Directly fetched quote:", quote);
        } catch (error) {
          console.error("Error fetching quote:", error);
          toast.error("Impossible de trouver le devis demandé");
          throw new Error("Quote not found");
        }
      }
      
      // If still not found after direct fetch
      if (!quote) {
        console.error("Quote still not found after direct fetch");
        toast.error("Devis introuvable");
        throw new Error("Quote not found");
      }
      
      // Validate quote has required fields
      if (!quote.id) {
        console.error("Quote missing required field: id");
        throw new Error("Quote is missing required field: id");
      }
      
      // Ensure client exists and clientId is valid
      if (!quote.clientId) {
        console.error("Quote is missing clientId");
        throw new Error("Quote is missing required client information");
      }
      
      const client = clients.find(c => c.id === quote.clientId);
      if (!client) {
        console.warn(`Client with ID ${quote.clientId} not found for quote ${quote.id}`);
        // Continue anyway, we'll just note the missing client
      }
      
      // Generate a temporary invoice number, this will be replaced with a real one on save
      const tempNumber = `TEMP-${new Date().getTime()}`;
      
      // Ensure quote.items is an array and has valid items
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
      
      // Calculate totals if missing
      let totalHT = quote.totalHT;
      let totalTTC = quote.totalTTC;
      
      // If totals are missing, calculate them from items
      if (!totalHT || !totalTTC) {
        totalHT = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
        totalTTC = items.reduce((sum, item) => {
          const itemHT = item.quantity * item.unitPrice;
          const itemTax = itemHT * (item.taxRate / 100);
          return sum + itemHT + itemTax;
        }, 0);
      }
      
      const invoiceData: CreateInvoiceInput = {
        clientId: quote.clientId,
        date: new Date().toISOString().slice(0, 10),
        dueDate: dueDate || new Date().toISOString().slice(0, 10), // Fallback to today if no due date
        number: tempNumber,
        status: 'draft',
        items: items.length > 0 ? items : [{ 
          id: `item-${Math.random().toString(36).substr(2, 9)}`,
          description: 'Item from quote', 
          quantity: 1, 
          unitPrice: totalHT || 0, 
          taxRate: 20 
        }], // Ensure at least one item
        totalHT: totalHT || 0,
        totalTTC: totalTTC || 0,
        notes: quote.notes || '',
        quoteId: quote.id,
        quoteRef: quote.number || `Quote-${quote.id.substring(0, 8)}`,
      };
      
      console.log("Generated invoice data:", invoiceData);
      
      // Final validation - check that we have the minimum required fields
      if (!invoiceData.clientId || !invoiceData.number || !invoiceData.date) {
        console.error("Generated invoice data is missing required fields:", invoiceData);
        throw new Error("Generated invoice data is missing required fields");
      }
      
      return invoiceData;
    } catch (error) {
      console.error("Error in createInvoiceFromQuote:", error);
      // Re-throw the error so it's properly handled by the caller
      throw error;
    }
  };

  const createInvoice = async (invoice: CreateInvoiceInput): Promise<string> => {
    try {
      // Validate the invoice data
      if (!invoice.clientId) {
        throw new Error("Client ID is required");
      }
      
      // Client validation - don't use userDataService which doesn't have getClient
      // Instead use clientService directly
      try {
        await clientService.getClient(invoice.clientId);
      } catch (error) {
        console.error("Error verifying client:", error);
        // We continue anyway because the client might exist in the database but not be accessible
        // or we might be working offline
      }
      
      // Generate a real invoice number if needed
      if (!invoice.number || invoice.number.startsWith('TEMP-')) {
        try {
          // Try to get the next number from the numbering service
          invoice.number = await generateNumber('invoice');
        } catch (error) {
          console.error("Error generating invoice number:", error);
          // Fallback to a simple timestamp-based number
          invoice.number = `INV-${Date.now()}`;
        }
      }
      
      // Create the invoice in the data store
      const id = await invoiceService.createInvoice(invoice);
      
      // Update the local state
      setInvoices(prev => [...prev, { ...invoice, id }]);
      
      return id;
    } catch (error) {
      console.error("Error creating invoice:", error);
      toast.error("Error creating invoice");
      throw error;
    }
  };

  const addInvoice = async (invoice: CreateInvoiceInput): Promise<string> => {
    try {
      // Validate the invoice data first
      if (!invoice) {
        throw new Error("Invoice data is required");
      }
      
      if (!invoice.clientId) {
        throw new Error("Client ID is required");
      }
      
      if (!invoice.date) {
        throw new Error("Invoice date is required");
      }
      
      if (!invoice.number) {
        invoice.number = `INV-${Date.now()}`;
      }
      
      if (!Array.isArray(invoice.items) || invoice.items.length === 0) {
        throw new Error("Invoice must have at least one item");
      }
      
      // Log the validated invoice data
      console.log("Adding invoice with data:", invoice);
      
      // Create the invoice
      const id = await createInvoice(invoice);
      
      if (!id) {
        throw new Error("Failed to create invoice - no ID returned");
      }
      
      console.log("Successfully created invoice with ID:", id);
      return id;
    } catch (error) {
      console.error("Error in addInvoice:", error);
      toast.error(`Erreur: ${error instanceof Error ? error.message : "Échec de la création de la facture"}`);
      throw error;
    }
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
