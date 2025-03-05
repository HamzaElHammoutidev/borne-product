import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from "sonner";
import invoiceService, { Invoice as InvoiceType, CreateInvoiceRequest, UpdateInvoiceRequest } from '@/services/invoiceService';
import numberingService from '@/services/numberingService';

export type Invoice = InvoiceType;

interface InvoiceContextType {
  invoices: Invoice[];
  isLoading: boolean;
  error: string | null;
  getInvoice: (id: string) => Promise<Invoice | undefined>;
  createInvoice: (invoice: Omit<Invoice, 'id' | 'createdAt' | 'number'>, quoteRef?: string) => Promise<Invoice>;
  updateInvoice: (id: string, invoice: Partial<Invoice>) => Promise<void>;
  deleteInvoice: (id: string) => Promise<void>;
  archiveInvoice: (id: string) => Promise<void>;
  createInvoiceFromQuote: (quoteId: string, dueDate: string) => Promise<Omit<Invoice, 'id' | 'createdAt' | 'number'>>;
  getInvoiceById: (id: string) => Invoice | undefined;
}

const InvoiceContext = createContext<InvoiceContextType | undefined>(undefined);

export const InvoiceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchInvoices = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const data = await invoiceService.getAllInvoices();
        setInvoices(data);
      } catch (err) {
        console.error("Error fetching invoices:", err);
        setError("Impossible de charger les factures");
        
        toast("Erreur", {
          description: "Impossible de charger les factures. Veuillez réessayer.",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchInvoices();
  }, []);

  const getInvoice = async (id: string): Promise<Invoice | undefined> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const invoice = await invoiceService.getInvoice(id);
      return invoice;
    } catch (err) {
      console.error("Error fetching invoice:", err);
      setError("Impossible de charger la facture");
      
      toast("Erreur", {
        description: "Impossible de charger la facture. Veuillez réessayer.",
      });
      
      return undefined;
    } finally {
      setIsLoading(false);
    }
  };

  const getInvoiceById = (id: string): Invoice | undefined => {
    return invoices.find(invoice => invoice.id === id);
  };

  const createInvoice = async (invoice: Omit<Invoice, 'id' | 'createdAt' | 'number'>, quoteRef?: string): Promise<Invoice> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await numberingService.generateNumber("Invoice");
      const invoiceNumber = response.number;
      console.log("Generated invoice number:", invoiceNumber);
      
      const newInvoice = await invoiceService.createInvoice({
        clientId: invoice.clientId,
        date: invoice.date,
        dueDate: invoice.dueDate,
        items: invoice.items,
        totalHT: invoice.totalHT,
        totalTTC: invoice.totalTTC,
        notes: invoice.notes || '',
        status: invoice.status || 'draft',
        quoteId: invoice.quoteId || '',
        quoteRef: quoteRef || '',
        number: invoiceNumber,
      });
      
      console.log("Created invoice:", newInvoice);
      
      setInvoices(prev => [...prev, newInvoice]);
      
      toast("Facture créée", {
        description: "La facture a été créée avec succès.",
      });
      
      return newInvoice;
    } catch (err) {
      console.error("Error creating invoice:", err);
      setError("Impossible de créer la facture");
      
      toast("Erreur", {
        description: "Impossible de créer la facture. Veuillez réessayer.",
      });
      
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const updateInvoice = async (id: string, invoice: Partial<Invoice>): Promise<void> => {
    setIsLoading(true);
    setError(null);
    
    try {
      await invoiceService.updateInvoice(id, invoice as UpdateInvoiceRequest);
      
      setInvoices(prev => 
        prev.map(item => 
          item.id === id 
            ? { ...item, ...invoice } 
            : item
        )
      );
      
      toast("Facture mise à jour", {
        description: "La facture a été mise à jour avec succès.",
      });
    } catch (err) {
      console.error("Error updating invoice:", err);
      setError("Impossible de mettre à jour la facture");
      
      toast("Erreur", {
        description: "Impossible de mettre à jour la facture. Veuillez réessayer.",
      });
      
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const deleteInvoice = async (id: string): Promise<void> => {
    setIsLoading(true);
    setError(null);
    
    try {
      await invoiceService.deleteInvoice(id);
      
      setInvoices(prev => prev.filter(item => item.id !== id));
      
      toast("Facture supprimée", {
        description: "La facture a été supprimée avec succès.",
      });
    } catch (err) {
      console.error("Error deleting invoice:", err);
      setError("Impossible de supprimer la facture");
      
      toast("Erreur", {
        description: "Impossible de supprimer la facture. Veuillez réessayer.",
      });
      
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const archiveInvoice = async (id: string): Promise<void> => {
    setIsLoading(true);
    setError(null);
    
    try {
      await invoiceService.archiveInvoice(id);
      
      setInvoices(prev => 
        prev.map(item => 
          item.id === id 
            ? { ...item, archived: true, status: 'archived' } 
            : item
        )
      );
      
      toast("Facture archivée", {
        description: "La facture a été archivée avec succès.",
      });
    } catch (err) {
      console.error("Error archiving invoice:", err);
      setError("Impossible d'archiver la facture");
      
      toast("Erreur", {
        description: "Impossible d'archiver la facture. Veuillez réessayer.",
      });
      
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const createInvoiceFromQuote = async (quoteId: string, dueDate: string): Promise<Omit<Invoice, 'id' | 'createdAt' | 'number'>> => {
    try {
      const response = await fetch(`/api/quotes/${quoteId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch quote');
      }
      
      const quote = await response.json();
      
      const invoiceData: Omit<Invoice, 'id' | 'createdAt' | 'number'> = {
        clientId: quote.clientId,
        date: new Date().toISOString().split('T')[0],
        dueDate: dueDate,
        items: quote.items,
        totalHT: quote.totalHT,
        totalTTC: quote.totalTTC,
        notes: `Facture créée à partir du devis ${quote.number}`,
        status: 'draft',
        quoteId: quoteId,
        quoteRef: quote.number,
      };
      
      return invoiceData;
    } catch (err) {
      console.error("Error creating invoice from quote:", err);
      throw err;
    }
  };

  return (
    <InvoiceContext.Provider 
      value={{ 
        invoices, 
        isLoading, 
        error, 
        getInvoice, 
        createInvoice, 
        updateInvoice, 
        deleteInvoice,
        archiveInvoice,
        createInvoiceFromQuote,
        getInvoiceById
      }}
    >
      {children}
    </InvoiceContext.Provider>
  );
};

export const useInvoices = () => {
  const context = useContext(InvoiceContext);
  
  if (context === undefined) {
    throw new Error('useInvoices must be used within an InvoiceProvider');
  }
  
  return context;
};

export const useInvoice = useInvoices;
