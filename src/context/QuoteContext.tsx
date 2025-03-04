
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

// Sample quote data for seeding
const sampleQuotes: Quote[] = [
  {
    id: '1',
    number: 'DEV-2023-001',
    date: '2023-09-15',
    clientId: '1', // Will use the first client from ClientContext
    items: [
      {
        id: '1',
        description: 'Développement site web vitrine',
        quantity: 1,
        unitPrice: 5000,
        taxRate: 20
      },
      {
        id: '2',
        description: 'Configuration serveur et déploiement',
        quantity: 1,
        unitPrice: 1200,
        taxRate: 20
      }
    ],
    notes: 'Devis valable pour une durée de 30 jours.',
    status: 'sent',
    totalHT: 6200,
    totalTTC: 7440,
    createdAt: new Date('2023-09-15'),
    validUntil: '2023-10-15'
  },
  {
    id: '2',
    number: 'DEV-2023-002',
    date: '2023-10-05',
    clientId: '2', // Will use the second client from ClientContext
    items: [
      {
        id: '1',
        description: 'Application mobile iOS',
        quantity: 1,
        unitPrice: 8000,
        taxRate: 20
      },
      {
        id: '2',
        description: 'Application mobile Android',
        quantity: 1,
        unitPrice: 8000,
        taxRate: 20
      },
      {
        id: '3',
        description: 'API Backend',
        quantity: 1,
        unitPrice: 4500,
        taxRate: 20
      }
    ],
    notes: 'Prix préférentiel pour le développement des deux plateformes.',
    status: 'accepted',
    totalHT: 20500,
    totalTTC: 24600,
    createdAt: new Date('2023-10-05'),
    validUntil: '2023-11-05'
  },
  {
    id: '3',
    number: 'DEV-2023-003',
    date: '2023-11-20',
    clientId: '3', // Will use the third client from ClientContext if available, otherwise first client
    items: [
      {
        id: '1',
        description: 'Refonte graphique logo',
        quantity: 1,
        unitPrice: 1200,
        taxRate: 20
      },
      {
        id: '2',
        description: 'Charte graphique complète',
        quantity: 1,
        unitPrice: 1800,
        taxRate: 20
      }
    ],
    notes: 'Inclut 3 propositions et 2 séries de révisions.',
    status: 'draft',
    totalHT: 3000,
    totalTTC: 3600,
    createdAt: new Date('2023-11-20'),
    validUntil: '2023-12-20'
  }
];

export const QuoteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast();
  const { generateNumber } = useNumbering();
  const { clients } = useClient();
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
        // If there was an error parsing, use the sample quotes if no quotes in storage
        if (!storedQuotes || storedQuotes === '[]') {
          // Only set sample quotes if clients exist (to match clientIds)
          if (clients.length > 0) {
            const validSampleQuotes = sampleQuotes.map(quote => ({
              ...quote,
              // Ensure clientId exists by using the first client as fallback
              clientId: clients.find(c => c.id === quote.clientId) ? quote.clientId : clients[0].id
            }));
            setQuotes(validSampleQuotes);
          } else {
            setQuotes([]);
          }
        } else {
          setQuotes([]);
        }
      }
    } else if (clients.length > 0) {
      // No quotes in storage, set sample quotes if clients exist
      const validSampleQuotes = sampleQuotes.map(quote => ({
        ...quote,
        // Ensure clientId exists by using the first client as fallback
        clientId: clients.find(c => c.id === quote.clientId) ? quote.clientId : clients[0].id
      }));
      setQuotes(validSampleQuotes);
    }
  }, [clients]);
  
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
