
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useClient } from './ClientContext';
import { useNumbering } from './NumberingContext';

// Function to generate a UUID
const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

export interface QuoteItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
}

export interface Quote {
  id: string;
  number: string;
  date: string;
  clientId: string;
  items: QuoteItem[];
  notes: string;
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';
  totalHT: number;
  totalTTC: number;
  createdAt: Date;
  validUntil: string;
}

interface QuoteContextType {
  quotes: Quote[];
  addQuote: (quote: Omit<Quote, 'id' | 'number' | 'createdAt'>) => Promise<Quote>;
  updateQuote: (id: string, quote: Partial<Omit<Quote, 'id' | 'number' | 'createdAt'>>) => Promise<Quote>;
  deleteQuote: (id: string) => Promise<void>;
  getQuoteById: (id: string) => Quote | undefined;
}

const QuoteContext = createContext<QuoteContextType | undefined>(undefined);

export const QuoteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast();
  const { generateNumber } = useNumbering();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  
  // Load quotes from localStorage on initial render
  useEffect(() => {
    const storedQuotes = localStorage.getItem('quotes');
    if (storedQuotes) {
      try {
        // Parse dates properly
        const parsedQuotes = JSON.parse(storedQuotes, (key, value) => {
          if (key === 'createdAt') return new Date(value);
          return value;
        });
        setQuotes(parsedQuotes);
      } catch (error) {
        console.error('Error parsing quotes from localStorage:', error);
        setQuotes([]);
      }
    }
  }, []);
  
  // Save quotes to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('quotes', JSON.stringify(quotes));
  }, [quotes]);

  const addQuote = async (quoteData: Omit<Quote, 'id' | 'number' | 'createdAt'>): Promise<Quote> => {
    try {
      // Generate a unique quote number using the numbering system
      const quoteNumber = generateNumber('Quote');
      
      const newQuote: Quote = {
        id: generateUUID(), // Using our custom UUID generator instead of crypto.randomUUID()
        number: quoteNumber,
        createdAt: new Date(),
        ...quoteData,
      };
      
      setQuotes(prev => [...prev, newQuote]);
      
      toast({
        title: "Devis créé",
        description: `Le devis ${quoteNumber} a été créé avec succès.`,
      });
      
      return newQuote;
    } catch (error) {
      console.error('Error adding quote:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de créer le devis.",
      });
      throw error;
    }
  };

  const updateQuote = async (
    id: string, 
    quoteData: Partial<Omit<Quote, 'id' | 'number' | 'createdAt'>>
  ): Promise<Quote> => {
    try {
      let updatedQuote: Quote | undefined;
      
      setQuotes(prev => 
        prev.map(quote => {
          if (quote.id === id) {
            updatedQuote = { ...quote, ...quoteData };
            return updatedQuote;
          }
          return quote;
        })
      );
      
      if (!updatedQuote) {
        throw new Error('Quote not found');
      }
      
      toast({
        title: "Devis mis à jour",
        description: `Le devis ${updatedQuote.number} a été mis à jour avec succès.`,
      });
      
      return updatedQuote;
    } catch (error) {
      console.error('Error updating quote:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de mettre à jour le devis.",
      });
      throw error;
    }
  };

  const deleteQuote = async (id: string): Promise<void> => {
    try {
      const quoteToDelete = quotes.find(quote => quote.id === id);
      
      if (!quoteToDelete) {
        throw new Error('Quote not found');
      }
      
      setQuotes(prev => prev.filter(quote => quote.id !== id));
      
      toast({
        title: "Devis supprimé",
        description: `Le devis ${quoteToDelete.number} a été supprimé avec succès.`,
      });
    } catch (error) {
      console.error('Error deleting quote:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de supprimer le devis.",
      });
      throw error;
    }
  };

  const getQuoteById = (id: string): Quote | undefined => {
    return quotes.find(quote => quote.id === id);
  };

  return (
    <QuoteContext.Provider 
      value={{ 
        quotes, 
        addQuote, 
        updateQuote, 
        deleteQuote,
        getQuoteById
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
