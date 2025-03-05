
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from "sonner";
import { Quote, QuoteItem, CreateQuoteRequest, UpdateQuoteRequest } from '@/services/quoteService';
import { useNumbering } from '@/context/NumberingContext';

export type { Quote, QuoteItem };

interface QuoteContextType {
  quotes: Quote[];
  isLoading: boolean;
  createQuote: (quote: CreateQuoteRequest) => Promise<string>;
  updateQuote: (id: string, quote: UpdateQuoteRequest) => Promise<void>;
  deleteQuote: (id: string) => Promise<void>;
  archiveQuote: (id: string) => Promise<void>;
  getQuote: (id: string) => Promise<Quote | undefined>;
  getQuoteById: (id: string) => Quote | undefined;
  fetchQuotes: () => Promise<void>;
  addQuote: (quote: CreateQuoteRequest) => Promise<string>;
}

const QuoteContext = createContext<QuoteContextType | undefined>(undefined);

export const QuoteProvider = ({ children }: { children: React.ReactNode }) => {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const { generateNumber } = useNumbering();

  // Initialize with sample quotes or from localStorage
  useEffect(() => {
    fetchQuotes();
  }, []);

  const fetchQuotes = async () => {
    setIsLoading(true);
    try {
      // Load from localStorage if available
      const storedQuotes = localStorage.getItem('quotes');
      if (storedQuotes) {
        setQuotes(JSON.parse(storedQuotes));
      } else {
        // Initialize with empty array
        localStorage.setItem('quotes', JSON.stringify([]));
        setQuotes([]);
      }
    } catch (error) {
      console.error("Error fetching quotes:", error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible de charger les devis."
      });
      setQuotes([]);
    } finally {
      setIsLoading(false);
    }
  };

  const createQuote = async (quote: CreateQuoteRequest): Promise<string> => {
    setIsLoading(true);
    
    try {
      // Generate a document number
      const documentNumber = `QT-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000)}`;
      
      const newQuote: Quote = {
        ...quote,
        id: `quote-${Date.now()}`,
        number: documentNumber,
        status: 'draft',
        createdAt: new Date().toISOString(),
      };
      
      // Update state and localStorage
      const updatedQuotes = [...quotes, newQuote];
      setQuotes(updatedQuotes);
      localStorage.setItem('quotes', JSON.stringify(updatedQuotes));
      
      toast("Devis créé", {
        description: `Le devis ${newQuote.number} a été créé avec succès.`
      });
      
      return newQuote.id;
    } catch (error) {
      console.error("Error creating quote:", error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible de créer le devis."
      });
      return '';
    } finally {
      setIsLoading(false);
    }
  };

  const addQuote = async (quote: CreateQuoteRequest): Promise<string> => {
    return createQuote(quote);
  };

  const updateQuote = async (id: string, quote: UpdateQuoteRequest) => {
    setIsLoading(true);
    
    try {
      const currentQuote = quotes.find(q => q.id === id);
      if (!currentQuote) {
        throw new Error("Quote not found");
      }
      
      const updatedQuote = {
        ...currentQuote,
        ...quote,
        status: quote.status || currentQuote.status,
      };
      
      // Update state and localStorage
      const updatedQuotes = quotes.map(q => q.id === id ? updatedQuote : q);
      setQuotes(updatedQuotes);
      localStorage.setItem('quotes', JSON.stringify(updatedQuotes));
      
      toast("Devis mis à jour", {
        description: "Le devis a été mis à jour avec succès."
      });
    } catch (error) {
      console.error("Error updating quote:", error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible de mettre à jour le devis."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const archiveQuote = async (id: string) => {
    setIsLoading(true);
    
    try {
      const currentQuote = quotes.find(q => q.id === id);
      if (!currentQuote) {
        throw new Error("Quote not found");
      }
      
      const archivedQuote = {
        ...currentQuote,
        status: 'archived' as 'archived',
        archived: true
      };
      
      // Update state and localStorage
      const updatedQuotes = quotes.map(q => q.id === id ? archivedQuote : q);
      setQuotes(updatedQuotes);
      localStorage.setItem('quotes', JSON.stringify(updatedQuotes));
      
      toast("Devis archivé", {
        description: "Le devis a été archivé avec succès."
      });
    } catch (error) {
      console.error("Error archiving quote:", error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible d'archiver le devis."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const deleteQuote = async (id: string) => {
    setIsLoading(true);
    
    try {
      // Update state and localStorage
      const updatedQuotes = quotes.filter(q => q.id !== id);
      setQuotes(updatedQuotes);
      localStorage.setItem('quotes', JSON.stringify(updatedQuotes));
      
      toast("Devis supprimé", {
        description: "Le devis a été supprimé avec succès."
      });
    } catch (error) {
      console.error("Error deleting quote:", error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible de supprimer le devis."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getQuote = async (id: string): Promise<Quote | undefined> => {
    return getQuoteById(id);
  };

  const getQuoteById = (id: string): Quote | undefined => {
    return quotes.find(quote => quote.id === id);
  };

  return (
    <QuoteContext.Provider
      value={{
        quotes,
        isLoading,
        createQuote,
        updateQuote,
        deleteQuote,
        archiveQuote,
        getQuote,
        getQuoteById,
        fetchQuotes,
        addQuote
      }}
    >
      {children}
    </QuoteContext.Provider>
  );
};

export const useQuote = () => {
  const context = useContext(QuoteContext);
  if (context === undefined) {
    throw new Error('useQuote must be used within a QuoteProvider');
  }
  return context;
};
