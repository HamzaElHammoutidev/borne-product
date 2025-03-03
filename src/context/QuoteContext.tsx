
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from './AuthContext';
import { quoteAPI } from '@/services/api';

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
  const { user } = useAuth();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  
  // Load quotes from API when user is available
  useEffect(() => {
    const loadQuotes = async () => {
      if (!user) {
        setQuotes([]);
        return;
      }
      
      try {
        const response = await quoteAPI.getQuotes(user.id);
        
        // Transform the data to match our frontend model
        const transformedQuotes = response.data.map((quote: any) => ({
          id: quote.id,
          number: quote.number,
          date: quote.date,
          clientId: quote.client_id,
          notes: quote.notes || '',
          status: quote.status,
          totalHT: quote.total_ht,
          totalTTC: quote.total_ttc,
          createdAt: new Date(quote.created_at),
          validUntil: quote.valid_until || '',
          items: quote.items.map((item: any) => ({
            id: item.id,
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unit_price,
            taxRate: item.tax_rate
          }))
        }));
        
        setQuotes(transformedQuotes);
      } catch (error) {
        console.error('Error loading quotes:', error);
        toast({
          variant: "destructive",
          title: "Erreur",
          description: "Impossible de charger les devis. Veuillez réessayer.",
        });
      }
    };

    loadQuotes();
  }, [user, toast]);

  const addQuote = async (quoteData: Omit<Quote, 'id' | 'number' | 'createdAt'>): Promise<Quote> => {
    try {
      if (!user) {
        throw new Error('User not authenticated');
      }
      
      // Transform data to match API expectations
      const apiData = {
        user_id: user.id,
        client_id: quoteData.clientId,
        date: quoteData.date,
        valid_until: quoteData.validUntil,
        notes: quoteData.notes,
        status: quoteData.status,
        total_ht: quoteData.totalHT,
        total_ttc: quoteData.totalTTC,
        items: quoteData.items.map(item => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          taxRate: item.taxRate
        }))
      };
      
      const response = await quoteAPI.addQuote(apiData);
      
      // Transform response back to our frontend model
      const newQuote: Quote = {
        id: response.data.id,
        number: response.data.number,
        date: response.data.date,
        clientId: response.data.client_id,
        notes: response.data.notes || '',
        status: response.data.status,
        totalHT: response.data.total_ht,
        totalTTC: response.data.total_ttc,
        createdAt: new Date(response.data.created_at),
        validUntil: response.data.valid_until || '',
        items: response.data.items.map((item: any) => ({
          id: item.id,
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unit_price,
          taxRate: item.tax_rate
        }))
      };
      
      setQuotes(prev => [...prev, newQuote]);
      
      toast({
        title: "Devis créé",
        description: `Le devis ${newQuote.number} a été créé avec succès.`,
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
      // Get current quote data to merge with updates
      const currentQuote = quotes.find(q => q.id === id);
      
      if (!currentQuote) {
        throw new Error('Quote not found');
      }
      
      // Transform data to match API expectations
      const apiData = {
        client_id: quoteData.clientId || currentQuote.clientId,
        date: quoteData.date || currentQuote.date,
        valid_until: quoteData.validUntil || currentQuote.validUntil,
        notes: quoteData.notes !== undefined ? quoteData.notes : currentQuote.notes,
        status: quoteData.status || currentQuote.status,
        total_ht: quoteData.totalHT || currentQuote.totalHT,
        total_ttc: quoteData.totalTTC || currentQuote.totalTTC,
        items: (quoteData.items || currentQuote.items).map(item => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          taxRate: item.taxRate
        }))
      };
      
      const response = await quoteAPI.updateQuote(id, apiData);
      
      // Transform response back to our frontend model
      const updatedQuote: Quote = {
        id: response.data.id,
        number: response.data.number,
        date: response.data.date,
        clientId: response.data.client_id,
        notes: response.data.notes || '',
        status: response.data.status,
        totalHT: response.data.total_ht,
        totalTTC: response.data.total_ttc,
        createdAt: new Date(response.data.created_at),
        validUntil: response.data.valid_until || '',
        items: response.data.items.map((item: any) => ({
          id: item.id,
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unit_price,
          taxRate: item.tax_rate
        }))
      };
      
      setQuotes(prev => 
        prev.map(quote => quote.id === id ? updatedQuote : quote)
      );
      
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
      
      await quoteAPI.deleteQuote(id);
      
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
