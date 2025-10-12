/**
 * useProblemError Hook
 * Manages Problem+JSON error state and drawer visibility
 * 
 * Usage:
 * ```tsx
 * const { problem, showError, clearError, ErrorDrawer } = useProblemError();
 * 
 * try {
 *   await apiCall();
 * } catch (error) {
 *   showError(error);
 * }
 * 
 * return (
 *   <>
 *     <YourComponent />
 *     <ErrorDrawer onRetry={handleRetry} />
 *   </>
 * );
 * ```
 */

import { useState, useCallback } from 'react';
import { ProblemDetail, extractProblemDetail, createClientProblem } from '@/shared/types/problemDetails';
import { ProblemErrorDrawer } from '@/components/errors/ProblemErrorDrawer';

interface UseProblemErrorReturn {
  /** Current problem error (null if none) */
  problem: ProblemDetail | null;
  
  /** Whether error drawer is open */
  isOpen: boolean;
  
  /** Show error (extracts Problem+JSON from any error) */
  showError: (error: any) => void;
  
  /** Clear error and close drawer */
  clearError: () => void;
  
  /** Error drawer component (pre-wired) */
  ErrorDrawer: React.FC<{ onRetry?: () => void; supportUrl?: string }>;
}

export function useProblemError(): UseProblemErrorReturn {
  const [problem, setProblem] = useState<ProblemDetail | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  
  /**
   * Show error - extracts Problem+JSON or creates client-side problem
   */
  const showError = useCallback((error: any) => {
    
    // Try to extract Problem+JSON from error
    const problemDetail = extractProblemDetail(error);
    
    if (problemDetail) {
      // Backend returned Problem+JSON
      setProblem(problemDetail);
      setIsOpen(true);
    } else {
      // Create client-side problem from generic error
      const title = getErrorTitle(error);
      const detail = getErrorDetail(error);
      const status = getErrorStatus(error);
      
      const clientProblem = createClientProblem(title, detail, status);
      setProblem(clientProblem);
      setIsOpen(true);
    }
  }, []);
  
  /**
   * Clear error and close drawer
   */
  const clearError = useCallback(() => {
    setProblem(null);
    setIsOpen(false);
  }, []);
  
  /**
   * Pre-wired error drawer component
   */
  const ErrorDrawer: React.FC<{ onRetry?: () => void; supportUrl?: string }> = useCallback(
    ({ onRetry, supportUrl }) => (
      <ProblemErrorDrawer
        open={isOpen}
        onClose={clearError}
        problem={problem}
        onRetry={onRetry}
        supportUrl={supportUrl}
      />
    ),
    [isOpen, problem, clearError]
  );
  
  return {
    problem,
    isOpen,
    showError,
    clearError,
    ErrorDrawer,
  };
}

/**
 * Extract error title from generic error
 */
function getErrorTitle(error: any): string {
  // Axios error
  if (error?.response?.status) {
    return `HTTP ${error.response.status} Error`;
  }
  
  // Network error
  if (error?.message?.includes('Network')) {
    return 'Network Error';
  }
  
  // Generic
  return 'An Error Occurred';
}

/**
 * Extract error detail from generic error
 */
function getErrorDetail(error: any): string {
  // Axios error with data
  if (error?.response?.data) {
    const data = error.response.data;
    
    // Backend ApiResponse format
    if (data.message) return data.message;
    if (data.error) return data.error;
    
    // JSON object
    if (typeof data === 'object') {
      return JSON.stringify(data);
    }
    
    // String
    if (typeof data === 'string') return data;
  }
  
  // Error message
  if (error?.message) return error.message;
  
  // Network error
  if (error?.code === 'ERR_NETWORK') {
    return 'Unable to connect to the server. Please check your internet connection.';
  }
  
  // Timeout
  if (error?.code === 'ECONNABORTED') {
    return 'Request timed out. Please try again.';
  }
  
  // Generic
  return 'An unexpected error occurred. Please try again.';
}

/**
 * Extract HTTP status from generic error
 */
function getErrorStatus(error: any): number {
  // Axios error
  if (error?.response?.status) {
    return error.response.status;
  }
  
  // Network errors
  if (error?.code === 'ERR_NETWORK') return 503;
  if (error?.code === 'ECONNABORTED') return 504;
  
  // Generic server error
  return 500;
}

