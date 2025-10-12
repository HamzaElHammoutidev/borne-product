import React, { createContext, useContext, ReactNode, useEffect } from 'react';
import { useQuotes as useQuotesHook } from '@/shared/hooks/useQuotes';
import { useAuth } from './AuthProvider';
import { useSuperAdmin } from './SuperAdminContext';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Quote, CreateQuoteInput, UpdateQuoteInput } from '@/shared/types/shared';

/**
 * Custom hook to use the quote context
 */
export const useQuotes = () => {
  const context = useContext(QuoteContext);
  
  if (!context) {
    throw new Error('useQuotes must be used within a QuoteProvider');
  }
  
  // Add compatibility layer for old API
  return {
    ...context,
    // Provide properties expected by components using the old API
    quotes: context.quotesQuery?.data || [],
    isLoading: context.quotesQuery?.isLoading || false,
    // Map functions to match old API expectations
    addQuote: async (quote: CreateQuoteInput): Promise<Quote> => {
      const result = await context.createQuote(quote);
      return result as unknown as Quote;
    },
    updateQuote: async (id: string, quote: UpdateQuoteInput): Promise<Quote> => {
      const result = await context.updateQuote({ id, quote });
      return result as unknown as Quote;
    },
    deleteQuote: async (id: string): Promise<void> => {
      await context.deleteQuote(id);
    },
    getQuote: async (id: string): Promise<Quote | undefined> => {
      try {
        const quoteQuery = context.useQuote(id);
        return quoteQuery.data;
      } catch (error) {
        console.error('Error getting quote:', error);
        return undefined;
      }
    },
    refreshQuotes: async (): Promise<void> => {
      await context.quotesQuery?.refetch();
    },
    // Additional methods for quote-specific functionality
    convertToInvoice: context.convertToInvoice,
    isConverting: context.isConverting,
    // Archive functionality (using updateQuote with archived status)
    archiveQuote: async (id: string): Promise<void> => {
      await context.updateQuote({ id, quote: { archived: true } });
    },
  };
};

// Create a context with a default value
const QuoteContext = createContext<ReturnType<typeof useQuotesHook> | null>(null);

/**
 * Quote provider component
 */
export const QuoteProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { selectedEnterprise } = useSuperAdmin();
  const queryClient = useQueryClient();
  
  // Determine enterpriseId based on user role
  const enterpriseId = user?.role === 'superadmin' && selectedEnterprise 
    ? selectedEnterprise.id 
    : user?.businessId;
  
  // Use the hook with enterprise context
  const quotes = useQuotesHook({ enterpriseId });
  
  // Setup WebSocket connection for real-time quote updates
  useEffect(() => {
    if (!enterpriseId) {
      console.warn('No enterpriseId available for WebSocket connection');
      return;
    }
    
    console.log('Setting up WebSocket for quotes - enterprise:', enterpriseId);
    
    // Import webSocketService dynamically to avoid circular dependencies
    import('@/shared/services/websocketService').then((module) => {
      const webSocketService = module.default;
      
      try {
        webSocketService.connect(enterpriseId, {
          onQuoteCreated: (quote: any) => {
            console.log('Quote created via WebSocket:', quote);
            
            // Invalidate queries to refetch
            queryClient.invalidateQueries({ queryKey: ['quotes'] });
            
            toast.success('Nouveau devis créé', {
              description: `Le devis ${quote.number || quote.quoteNumber} a été créé.`,
            });
          },
          
          onQuoteUpdated: (quote: any) => {
            console.log('Quote updated via WebSocket:', quote);
            
            // Invalidate queries to refetch
            queryClient.invalidateQueries({ queryKey: ['quotes'] });
            queryClient.invalidateQueries({ queryKey: ['quotes', 'detail', quote.id] });
            
            toast.info('Devis mis à jour', {
              description: `Le devis ${quote.number || quote.quoteNumber} a été mis à jour.`,
            });
          },
          
          onQuoteDeleted: (quoteId: string) => {
            console.log('Quote deleted via WebSocket:', quoteId);
            
            // Invalidate queries to refetch
            queryClient.invalidateQueries({ queryKey: ['quotes'] });
            
            toast.info('Devis supprimé', {
              description: 'Un devis a été supprimé.',
            });
          },
          
          onQuoteStatusChanged: (quote: any, oldStatus: string, newStatus: string) => {
            console.log('Quote status changed via WebSocket:', quote, oldStatus, newStatus);
            
            // Invalidate queries to refetch
            queryClient.invalidateQueries({ queryKey: ['quotes'] });
            queryClient.invalidateQueries({ queryKey: ['quotes', 'detail', quote.id] });
            
            toast.info('Statut du devis modifié', {
              description: `Le devis ${quote.number || quote.quoteNumber} est maintenant ${newStatus}.`,
            });
          },
          
          onQuoteConvertedToInvoice: (quote: any, invoice: any) => {
            console.log('Quote converted to invoice via WebSocket:', quote, invoice);
            
            // Invalidate both quotes and invoices queries
            queryClient.invalidateQueries({ queryKey: ['quotes'] });
            queryClient.invalidateQueries({ queryKey: ['invoices'] });
            
            toast.success('Devis converti en facture', {
              description: `Le devis ${quote.number || quote.quoteNumber} a été converti en facture.`,
            });
          },
        });
        
        console.log('WebSocket connected successfully for quotes');
      } catch (error) {
        console.error('Failed to connect WebSocket for quotes:', error);
      }
    }).catch(err => {
      console.error('Failed to load WebSocket service:', err);
    });
    
    // Cleanup on unmount
    return () => {
      console.log('Disconnecting WebSocket for quotes');
      import('@/shared/services/websocketService').then((module) => {
        module.default.disconnect();
      }).catch(err => {
        console.error('Failed to disconnect WebSocket:', err);
      });
    };
  }, [enterpriseId, queryClient]);
  
  return (
    <QuoteContext.Provider value={quotes}>
      {children}
    </QuoteContext.Provider>
  );
};

export default QuoteProvider;
