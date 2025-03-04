
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from "sonner";
import quoteService, { Quote, QuoteItem, CreateQuoteRequest, UpdateQuoteRequest } from '@/services/quoteService';
import { useNumbering } from '@/context/NumberingContext';

// Export the types so they can be imported by other components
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

  useEffect(() => {
    fetchQuotes();
  }, []);

  const fetchQuotes = async () => {
    setIsLoading(true);
    try {
      const fetchedQuotes = await quoteService.getAllQuotes();
      setQuotes(fetchedQuotes);
    } catch (error) {
      console.error("Error fetching quotes:", error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible de charger les devis."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const createQuote = async (quote: CreateQuoteRequest): Promise<string> => {
    setIsLoading(true);
    
    try {
      let documentNumber = '';
      try {
        // Use the numbering service to generate a number (docType should match what's in the numbering config)
        documentNumber = await generateNumber('Quote');
      } catch (error) {
        console.error("Error generating quote number:", error);
        // Fallback in case numbering service fails
        documentNumber = `QT-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000)}`;
      }
      
      const data = {
        ...quote,
        number: documentNumber,
        status: 'draft' as 'draft',
        createdAt: new Date().toISOString()
      };
      
      const newQuote = await quoteService.createQuote(data);
      
      setQuotes(prev => [...prev, newQuote]);
      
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
      // Get the current quote to ensure we have all required fields
      const currentQuote = quotes.find(q => q.id === id);
      if (!currentQuote) {
        throw new Error("Quote not found");
      }
      
      // Merge the current quote with the updates to ensure all required fields are present
      const updatedQuote = {
        clientId: quote.clientId || currentQuote.clientId,
        date: quote.date || currentQuote.date,
        validUntil: quote.validUntil || currentQuote.validUntil,
        items: quote.items || currentQuote.items,
        totalHT: quote.totalHT !== undefined ? quote.totalHT : currentQuote.totalHT,
        totalTTC: quote.totalTTC !== undefined ? quote.totalTTC : currentQuote.totalTTC,
        notes: quote.notes !== undefined ? quote.notes : currentQuote.notes,
        status: quote.status || currentQuote.status,
        archived: quote.archived !== undefined ? quote.archived : currentQuote.archived
      };
      
      await quoteService.updateQuote(id, updatedQuote);
      
      setQuotes(prev => {
        const updatedQuotes = prev.map(q => {
          if (q.id === id) {
            return { 
              ...q, 
              ...quote,
              status: (quote.status as 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired' | 'archived') || q.status
            };
          }
          return q;
        });
        return updatedQuotes;
      });
      
      toast("Devis mis à jour", {
        description: "Le devis a été mis à jour avec succès."
      });
      
      navigate('/quotes');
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
      // Get the current quote to ensure we have all required fields
      const currentQuote = quotes.find(q => q.id === id);
      if (!currentQuote) {
        throw new Error("Quote not found");
      }
      
      // Create a complete update request with all required fields
      const updateData: UpdateQuoteRequest = {
        clientId: currentQuote.clientId,
        date: currentQuote.date,
        validUntil: currentQuote.validUntil,
        items: currentQuote.items,
        totalHT: currentQuote.totalHT,
        totalTTC: currentQuote.totalTTC,
        notes: currentQuote.notes,
        status: 'archived',
        archived: true
      };
      
      await quoteService.updateQuote(id, updateData);
      
      setQuotes(prev => {
        const updatedQuotes = prev.map(quote => {
          if (quote.id === id) {
            return { ...quote, archived: true, status: 'archived' as 'archived' };
          }
          return quote;
        });
        return updatedQuotes;
      });
      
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
      await quoteService.deleteQuote(id);
      
      setQuotes(prev => prev.filter(quote => quote.id !== id));
      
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
    setIsLoading(true);
    
    try {
      const quote = await quoteService.getQuote(id);
      return quote;
    } catch (error) {
      console.error("Error getting quote:", error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible de charger le devis."
      });
      return undefined;
    } finally {
      setIsLoading(false);
    }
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
