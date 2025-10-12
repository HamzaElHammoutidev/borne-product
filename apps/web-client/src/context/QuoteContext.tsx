import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from "sonner";
import quoteService from '@/services/quoteService';
import { useNumbering } from '@/context/NumberingContext';
import clientService from '@/services/clientService';
import userDataService from '@/services/userDataService';
import webSocketService from '@/services/websocketService';
import { Quote, QuoteItem, CreateQuoteInput, UpdateQuoteInput } from '@bizsecure/shared';

export type { Quote, QuoteItem, CreateQuoteInput, UpdateQuoteInput };

interface QuoteContextType {
  quotes: Quote[];
  isLoading: boolean;
  createQuote: (quote: CreateQuoteInput) => Promise<string>;
  updateQuote: (id: string, quote: UpdateQuoteInput) => Promise<void>;
  deleteQuote: (id: string) => Promise<void>;
  archiveQuote: (id: string) => Promise<void>;
  getQuote: (id: string) => Promise<Quote | undefined>;
  getQuoteById: (id: string) => Quote | undefined;
  fetchQuotes: () => Promise<void>;
  addQuote: (quote: CreateQuoteInput) => Promise<string>;
}

const QuoteContext = createContext<QuoteContextType | undefined>(undefined);

export const QuoteProvider = ({ children }: { children: React.ReactNode }) => {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { generateNumber } = useNumbering();

  useEffect(() => {
    fetchQuotes();
    
    // Setup WebSocket connection for real-time quote updates
    const enterpriseId = userDataService.getCurrentUser()?.enterpriseId;
    if (enterpriseId) {
      webSocketService.connect(enterpriseId, {
        onQuoteCreated: (quote: any) => {
          console.log('Quote created via WebSocket:', quote);
          setQuotes(prev => [...prev, quote]);
          // Skip toast - main creation handler already shows a toast to avoid duplicates
        },
        onQuoteUpdated: (quote: any) => {
          console.log('Quote updated via WebSocket:', quote);
          setQuotes(prev => prev.map(q => q.id === quote.id ? quote : q));
          // Skip toast - update handlers already show toasts to avoid duplicates
        },
        onQuoteDeleted: (quoteId: string) => {
          console.log('Quote deleted via WebSocket:', quoteId);
          setQuotes(prev => prev.filter(q => q.id !== quoteId));
          toast("Devis supprimé", {
            description: "Le devis a été supprimé."
          });
        },
        onQuoteStatusChanged: (quote: any, oldStatus: string, newStatus: string) => {
          console.log('Quote status changed via WebSocket:', quote, oldStatus, newStatus);
          setQuotes(prev => prev.map(q => q.id === quote.id ? quote : q));
          // Skip toast - status change handlers already show toasts
        },
        onQuoteConvertedToInvoice: (quote: any, invoice: any) => {
          console.log('Quote converted to invoice via WebSocket:', quote, invoice);
          setQuotes(prev => prev.map(q => q.id === quote.id ? quote : q));
          const quoteNum = quote.quoteNumber || quote.number || quote.id?.substring(0,8);
          const invoiceNum = invoice.invoiceNumber || invoice.number || invoice.id?.substring(0,8);
          toast("Devis converti", {
            description: `Le devis ${quoteNum} a été converti en facture ${invoiceNum}.`
          });
        }
      });
    }

    return () => {
      webSocketService.disconnect();
    };
  }, []);

  const fetchQuotes = async () => {
    setIsLoading(true);
    try {
      console.log("QuoteContext: Fetching quotes...");
      // The service will automatically filter by the user's enterpriseId
      // using the userDataService instead of localStorage
      const fetchedQuotes = await quoteService.getAllQuotes();
      console.log(`QuoteContext: Fetched ${fetchedQuotes.length} quotes for enterprise`);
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

  const createQuote = async (quote: CreateQuoteInput): Promise<string> => {
    setIsLoading(true);
    
    try {
      // Validate that the client exists
      try {
        await clientService.getClient(quote.clientId);
      } catch (error) {
        console.error("Error verifying client:", error);
        throw new Error("Client not found");
      }

      let documentNumber = '';
      try {
        // Generate the document number using the numbering service
        documentNumber = await generateNumber('Quote');
        console.log("Generated quote number:", documentNumber);
      } catch (error) {
        console.error("Error generating quote number:", error);
        // Fallback format if generation fails
        documentNumber = `QT-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000)}`;
        console.log("Using fallback quote number:", documentNumber);
      }
      
      const data = {
        ...quote,
        number: documentNumber,
        status: 'draft' as 'draft',
        createdAt: new Date().toISOString()
      };
      
      console.log("Creating quote with number:", documentNumber);
      const newQuote = await quoteService.createQuote(data);
      
      setQuotes(prev => [...prev, newQuote]);
      
      toast("Devis créé", {
        description: `Le devis ${newQuote.number || newQuote.quoteNumber || documentNumber} a été créé avec succès.`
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

  const addQuote = async (quote: CreateQuoteInput): Promise<string> => {
    return createQuote(quote);
  };

  const updateQuote = async (id: string, quote: UpdateQuoteInput) => {
    setIsLoading(true);
    
    try {
      // If clientId is changing, verify the new client exists
      if (quote.clientId) {
        try {
          await clientService.getClient(quote.clientId);
        } catch (error) {
          console.error("Error verifying client:", error);
          throw new Error("New client not found");
        }
      }

      const currentQuote = quotes.find(q => q.id === id);
      if (!currentQuote) {
        throw new Error("Quote not found");
      }
      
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
      await quoteService.archiveQuote(id);
      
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
    // First try to find it in already loaded quotes
    const quote = quotes.find(quote => quote.id === id);
    
    if (quote) {
      return quote;
    }
    
    // If not found and we're not already loading, trigger a fetch
    if (!isLoading) {
      // Set loading to true to prevent multiple simultaneous fetches
      setIsLoading(true);
      
      // Try to fetch it from the server
      quoteService.getQuote(id)
        .then(fetchedQuote => {
          // Add the fetched quote to our state
          setQuotes(prev => {
            // Check if it's already in the array (might have been added while we were fetching)
            const alreadyExists = prev.some(q => q.id === fetchedQuote.id);
            if (alreadyExists) {
              return prev.map(q => q.id === fetchedQuote.id ? fetchedQuote : q);
            } else {
              return [...prev, fetchedQuote];
            }
          });
        })
        .catch(error => {
          console.error("Error fetching quote by ID:", error);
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
