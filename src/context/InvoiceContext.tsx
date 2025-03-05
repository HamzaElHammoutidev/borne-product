import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
}

interface Invoice {
  id: string;
  number: string;
  clientId: string;
  date: string;
  dueDate: string;
  notes: string;
  items: InvoiceItem[];
  totalHT: number;
  totalTTC: number;
  quoteId: string;
  status: "draft" | "sent" | "paid" | "overdue" | "cancelled" | "archived";
  createdAt: string;
  updatedAt: string;
}

interface InvoiceContextType {
  invoices: Invoice[];
  isLoading: boolean;
  addInvoice: (invoiceData: Omit<CreateInvoiceRequest, 'number'>) => Promise<Invoice | null>;
  updateInvoice: (id: string, invoiceData: Omit<Invoice, 'id' | 'createdAt' | 'updatedAt' | 'number'>) => Promise<Invoice | null>;
  deleteInvoice: (id: string) => Promise<void>;
  getInvoiceById: (id: string) => Invoice | undefined;
}

interface CreateInvoiceRequest {
  clientId: string;
  date: string;
  dueDate: string;
  notes: string;
  items: InvoiceItem[];
  totalHT: number;
  totalTTC: number;
  quoteId: string;
  status: "draft" | "sent" | "paid" | "overdue" | "cancelled" | "archived";
  number: string;
}

const InvoiceContext = createContext<InvoiceContextType | undefined>(undefined);

interface InvoiceProviderProps {
  children: React.ReactNode;
}

export const InvoiceProvider: React.FC<InvoiceProviderProps> = ({ children }) => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadInvoices = async () => {
      setIsLoading(true);
      try {
        // Simulate fetching invoices from an API
        const storedInvoices = localStorage.getItem('invoices');
        const initialInvoices = storedInvoices ? JSON.parse(storedInvoices) : [];
        setInvoices(initialInvoices);
      } catch (error) {
        console.error("Error loading invoices:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadInvoices();
  }, []);

  const saveInvoicesToLocalStorage = useCallback((newInvoices: Invoice[]) => {
    localStorage.setItem('invoices', JSON.stringify(newInvoices));
  }, []);

  const addInvoice = async (invoiceData: Omit<CreateInvoiceRequest, 'number'>) => {
    try {
      // Generate a number for the invoice if not provided
      const number = `INV-${Date.now().toString().slice(-6)}`;
      const newInvoice: Invoice = {
        id: Date.now().toString(),
        number: number,
        clientId: invoiceData.clientId,
        date: invoiceData.date,
        dueDate: invoiceData.dueDate,
        items: invoiceData.items,
        totalHT: invoiceData.totalHT,
        totalTTC: invoiceData.totalTTC,
        notes: invoiceData.notes,
        status: invoiceData.status || "draft",
        quoteId: invoiceData.quoteId || "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
  
      // Simulate API call
      setInvoices(prevInvoices => {
        const updatedInvoices = [...prevInvoices, newInvoice];
        saveInvoicesToLocalStorage(updatedInvoices);
        return updatedInvoices;
      });
  
      return newInvoice;
    } catch (error) {
      console.error("Error adding invoice:", error);
      return null;
    }
  };

  const updateInvoice = async (id: string, invoiceData: Omit<Invoice, 'id' | 'createdAt' | 'updatedAt' | 'number'>) => {
    try {
      setInvoices(prevInvoices => {
        const updatedInvoices = prevInvoices.map(invoice => {
          if (invoice.id === id) {
            return {
              ...invoice,
              ...invoiceData,
              updatedAt: new Date().toISOString(),
            };
          }
          return invoice;
        });
        saveInvoicesToLocalStorage(updatedInvoices);
        return updatedInvoices;
      });
      
      const updatedInvoice = invoices.find(invoice => invoice.id === id);
      return updatedInvoice || null;
    } catch (error) {
      console.error("Error updating invoice:", error);
      return null;
    }
  };

  const deleteInvoice = async (id: string) => {
    try {
      setInvoices(prevInvoices => {
        const updatedInvoices = prevInvoices.filter(invoice => invoice.id !== id);
        saveInvoicesToLocalStorage(updatedInvoices);
        return updatedInvoices;
      });
    } catch (error) {
      console.error("Error deleting invoice:", error);
    }
  };

  const getInvoiceById = (id: string): Invoice | undefined => {
    return invoices.find(invoice => invoice.id === id);
  };

  const value: InvoiceContextType = {
    invoices,
    isLoading,
    addInvoice,
    updateInvoice,
    deleteInvoice,
    getInvoiceById,
  };

  return (
    <InvoiceContext.Provider value={value}>
      {children}
    </InvoiceContext.Provider>
  );
};

export const useInvoice = () => {
  const context = useContext(InvoiceContext);
  if (!context) {
    throw new Error("useInvoice must be used within an InvoiceProvider");
  }
  return context;
};
