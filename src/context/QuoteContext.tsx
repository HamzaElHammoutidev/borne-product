import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useClient } from './ClientContext';
import { useNumbering } from './NumberingContext';
import { quoteDataService } from '@/services/dataService';
import { useInvalidateData } from '@/hooks/useOptimizedData';

export interface QuoteItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Quote {
  id: string;
  number: string;
  date: string;
  clientId: string;
  items: QuoteItem[];
  notes: string;
  description: string;
  status: 'draft' | 'accepted' | 'rejected' | 'expired';
  totalHT: number;
  totalTTC: number;
  createdAt: Date;
  validUntil: string;
  vatRate: number;
}

interface QuoteContextType {
  quotes: Quote[];
  addQuote: (quote: Omit<Quote, 'id' | 'number' | 'createdAt'>) => Promise<Quote>;
  updateQuote: (id: string, quote: Partial<Omit<Quote, 'id' | 'number' | 'createdAt'>>) => Promise<Quote>;
  deleteQuote: (id: string) => Promise<void>;
  getQuoteById: (id: string) => Quote | undefined;
  loadQuotes: () => void;
}

const QuoteContext = createContext<QuoteContextType | undefined>(undefined);

export const QuoteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast();
  const { generateNumber } = useNumbering();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const { invalidateQuotes } = useInvalidateData();
  
  // Lazy load quotes only when explicitly called
  const loadQuotes = useCallback(() => {
    if (isInitialized) {
      return;
    }
    
    try {
      const storedQuotes = quoteDataService.getAll();
      setQuotes(storedQuotes);
      setIsInitialized(true);
    } catch (error) {
      console.error('Error loading quotes:', error);
      setQuotes([]);
    }
  }, [isInitialized]);

  const addQuote = async (quoteData: Omit<Quote, 'id' | 'number' | 'createdAt'>): Promise<Quote> => {
    try {
      const quoteNumber = generateNumber('Quote');
      
      const newQuote: Quote = {
        id: Date.now().toString(),
        number: quoteNumber,
        createdAt: new Date(),
        ...quoteData,
        description: quoteData.description || "",
      };
      
      const updatedQuotes = [...quotes, newQuote];
      setQuotes(updatedQuotes);
      
      // Persist to storage
      quoteDataService.save(updatedQuotes);
      
      // Invalidate React Query cache
      invalidateQuotes();
      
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
      const currentQuotes = isInitialized ? quotes : quoteDataService.getAll();
      const existingQuote = currentQuotes.find(q => q.id === id);
      
      if (!existingQuote) {
        throw new Error('Quote not found');
      }
      
      const updatedQuote = { ...existingQuote, ...quoteData };
      const updatedQuotes = currentQuotes.map(quote => 
        quote.id === id ? updatedQuote : quote
      );
      
      setQuotes(updatedQuotes);
      
      // Persist to storage
      quoteDataService.save(updatedQuotes);
      
      // Invalidate React Query cache
      invalidateQuotes();
      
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
      const currentQuotes = isInitialized ? quotes : quoteDataService.getAll();
      const quoteToDelete = currentQuotes.find(quote => quote.id === id);
      
      if (!quoteToDelete) {
        throw new Error('Quote not found');
      }
      
      const updatedQuotes = currentQuotes.filter(quote => quote.id !== id);
      setQuotes(updatedQuotes);
      
      // Persist to storage
      quoteDataService.save(updatedQuotes);
      
      // Invalidate React Query cache
      invalidateQuotes();
      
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
    // Try memory first, then storage
    const fromMemory = quotes.find(quote => quote.id === id);
    if (fromMemory) return fromMemory;
    
    return quoteDataService.getById(id);
  };

  return (
    <QuoteContext.Provider 
      value={{ 
        quotes, 
        addQuote, 
        updateQuote, 
        deleteQuote,
        getQuoteById,
        loadQuotes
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
