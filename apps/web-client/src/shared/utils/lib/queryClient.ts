import { QueryClient } from '@tanstack/react-query';

// Create a client with enterprise-level settings
export const createQueryClient = () => {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Cache time - how long the data remains in the cache (10 minutes)
        gcTime: 1000 * 60 * 10,
        
        // Stale time - how long before data is considered stale (1 minute)
        staleTime: 1000 * 60,
        
        // Retry configuration
        retry: (failureCount, error) => {
          // Don't retry on 4xx errors as they are client errors
          if (error instanceof Error && 'status' in error && (error as any).status >= 400 && (error as any).status < 500) {
            return false;
          }
          
          // Retry up to 3 times for other errors
          return failureCount < 3;
        },
        
        // Retry delay (exponential backoff)
        retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
        
        // Refetch configurations
        refetchOnMount: true,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
      },
      mutations: {
        // Retry mutations up to 2 times
        retry: 2,
      }
    }
  });
};

// Default client instance for direct import
const queryClient = createQueryClient();

export default queryClient; 