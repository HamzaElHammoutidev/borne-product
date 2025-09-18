import React, { createContext, useContext, ReactNode } from 'react';
import { useQuotes as useQuotesHook } from '@/shared/hooks/useQuotes';
import { useAuth } from './AuthProvider';
import { useSuperAdmin } from './SuperAdminContext';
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
    quotes: context.quotesQuery.data || [],
    isLoading: context.quotesQuery.isLoading,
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
      await context.quotesQuery.refetch();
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
  
  // Determine enterpriseId based on user role
  const enterpriseId = user?.role === 'superadmin' && selectedEnterprise 
    ? selectedEnterprise.id 
    : undefined;
  
  // Use the hook with enterprise context
  const quotes = useQuotesHook({ enterpriseId });
  
  return (
    <QuoteContext.Provider value={quotes}>
      {children}
    </QuoteContext.Provider>
  );
};

export default QuoteProvider;
