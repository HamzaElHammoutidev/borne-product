import { useMultipleLoadingStates } from '../hooks/useLoadingState';

/**
 * Global loading service for managing loading states across the application
 * Provides centralized loading state management for API operations
 */

class LoadingService {
  private loadingStates: Map<string, boolean> = new Map();
  private loadingCallbacks: Map<string, (isLoading: boolean) => void> = new Map();
  private globalLoadingCallbacks: Set<(isLoading: boolean) => void> = new Set();

  /**
   * Start loading for a specific operation
   */
  startLoading(operationId: string): void {
    this.loadingStates.set(operationId, true);
    this.notifyCallbacks(operationId, true);
    this.notifyGlobalCallbacks();
  }

  /**
   * Stop loading for a specific operation
   */
  stopLoading(operationId: string): void {
    this.loadingStates.set(operationId, false);
    this.notifyCallbacks(operationId, false);
    this.notifyGlobalCallbacks();
  }

  /**
   * Check if a specific operation is loading
   */
  isLoading(operationId: string): boolean {
    return this.loadingStates.get(operationId) || false;
  }

  /**
   * Check if any operation is loading
   */
  isAnyLoading(): boolean {
    return Array.from(this.loadingStates.values()).some(isLoading => isLoading);
  }

  /**
   * Get all loading states
   */
  getAllLoadingStates(): Record<string, boolean> {
    const states: Record<string, boolean> = {};
    this.loadingStates.forEach((isLoading, operationId) => {
      states[operationId] = isLoading;
    });
    return states;
  }

  /**
   * Subscribe to loading state changes for a specific operation
   */
  subscribe(operationId: string, callback: (isLoading: boolean) => void): () => void {
    this.loadingCallbacks.set(operationId, callback);
    
    // Return unsubscribe function
    return () => {
      this.loadingCallbacks.delete(operationId);
    };
  }

  /**
   * Subscribe to global loading state changes
   */
  subscribeGlobal(callback: (isLoading: boolean) => void): () => void {
    this.globalLoadingCallbacks.add(callback);
    
    // Return unsubscribe function
    return () => {
      this.globalLoadingCallbacks.delete(callback);
    };
  }

  /**
   * Clear all loading states
   */
  clearAll(): void {
    this.loadingStates.clear();
    this.notifyGlobalCallbacks();
  }

  /**
   * Notify callbacks for a specific operation
   */
  private notifyCallbacks(operationId: string, isLoading: boolean): void {
    const callback = this.loadingCallbacks.get(operationId);
    if (callback) {
      callback(isLoading);
    }
  }

  /**
   * Notify global callbacks
   */
  private notifyGlobalCallbacks(): void {
    const isAnyLoading = this.isAnyLoading();
    this.globalLoadingCallbacks.forEach(callback => {
      callback(isAnyLoading);
    });
  }
}

// Create singleton instance
export const loadingService = new LoadingService();

/**
 * Hook for using loading service in React components
 */
export function useLoadingService() {
  const { 
    loadingStates, 
    startLoading, 
    stopLoading, 
    setLoadingError, 
    setLoadingProgress, 
    resetLoading, 
    isLoading, 
    getLoadingState, 
    hasAnyLoading 
  } = useMultipleLoadingStates();

  return {
    // Local loading states
    loadingStates,
    startLoading,
    stopLoading,
    setLoadingError,
    setLoadingProgress,
    resetLoading,
    isLoading,
    getLoadingState,
    hasAnyLoading,
    
    // Global loading service
    globalLoadingService: loadingService
  };
}

/**
 * Higher-order function to wrap API calls with loading states
 */
export function withLoading<T extends any[], R>(
  operationId: string,
  apiCall: (...args: T) => Promise<R>,
  options: {
    onStart?: () => void;
    onSuccess?: (result: R) => void;
    onError?: (error: Error) => void;
    onFinally?: () => void;
  } = {}
) {
  return async (...args: T): Promise<R> => {
    try {
      loadingService.startLoading(operationId);
      options.onStart?.();
      
      const result = await apiCall(...args);
      
      options.onSuccess?.(result);
      return result;
    } catch (error) {
      options.onError?.(error instanceof Error ? error : new Error(String(error)));
      throw error;
    } finally {
      loadingService.stopLoading(operationId);
      options.onFinally?.();
    }
  };
}

/**
 * Loading state constants for common operations
 */
export const LOADING_OPERATIONS = {
  // Authentication
  LOGIN: 'auth.login',
  REGISTER: 'auth.register',
  LOGOUT: 'auth.logout',
  REFRESH_TOKEN: 'auth.refresh_token',
  FORGOT_PASSWORD: 'auth.forgot_password',
  RESET_PASSWORD: 'auth.reset_password',
  
  // User Profile
  GET_PROFILE: 'user.get_profile',
  UPDATE_PROFILE: 'user.update_profile',
  CHANGE_PASSWORD: 'user.change_password',
  UPLOAD_AVATAR: 'user.upload_avatar',
  
  // Clients
  GET_CLIENTS: 'clients.get_clients',
  GET_CLIENT: 'clients.get_client',
  CREATE_CLIENT: 'clients.create_client',
  UPDATE_CLIENT: 'clients.update_client',
  DELETE_CLIENT: 'clients.delete_client',
  
  // Products
  GET_PRODUCTS: 'products.get_products',
  GET_PRODUCT: 'products.get_product',
  CREATE_PRODUCT: 'products.create_product',
  UPDATE_PRODUCT: 'products.update_product',
  DELETE_PRODUCT: 'products.delete_product',
  
  // Quotes
  GET_QUOTES: 'quotes.get_quotes',
  GET_QUOTE: 'quotes.get_quote',
  CREATE_QUOTE: 'quotes.create_quote',
  UPDATE_QUOTE: 'quotes.update_quote',
  DELETE_QUOTE: 'quotes.delete_quote',
  CONVERT_QUOTE: 'quotes.convert_quote',
  
  // Invoices
  GET_INVOICES: 'invoices.get_invoices',
  GET_INVOICE: 'invoices.get_invoice',
  CREATE_INVOICE: 'invoices.create_invoice',
  UPDATE_INVOICE: 'invoices.update_invoice',
  DELETE_INVOICE: 'invoices.delete_invoice',
  SEND_INVOICE: 'invoices.send_invoice',
  MARK_PAID: 'invoices.mark_paid',
  
  // Business Settings
  GET_BUSINESS_SETTINGS: 'business.get_settings',
  UPDATE_BUSINESS_SETTINGS: 'business.update_settings',
  GET_NUMBERING_SETTINGS: 'business.get_numbering',
  UPDATE_NUMBERING_SETTINGS: 'business.update_numbering',
  
  // File Operations
  UPLOAD_FILE: 'files.upload_file',
  DELETE_FILE: 'files.delete_file',
  DOWNLOAD_FILE: 'files.download_file',
  
  // Data Export/Import
  EXPORT_DATA: 'data.export_data',
  IMPORT_DATA: 'data.import_data',
  
  // Search and Filter
  SEARCH: 'search.search',
  FILTER: 'filter.filter',
  
  // Dashboard
  GET_DASHBOARD_DATA: 'dashboard.get_data',
  GET_ANALYTICS: 'dashboard.get_analytics',
  GET_STATS: 'dashboard.get_stats'
} as const;

export type LoadingOperation = typeof LOADING_OPERATIONS[keyof typeof LOADING_OPERATIONS];

