import React, { createContext, useContext, useEffect, useState } from 'react';
import { loadingService, useLoadingService } from '../services/loadingService';
import { NotificationContainer, useToastNotification } from '../components/ui/feedback';
import { ProgressFeedback } from '../components/ui/feedback';
import { LoadingOverlay } from '../components/ui/loading';

/**
 * Loading context for managing global loading states
 */
interface LoadingContextType {
  // Global loading state
  isGlobalLoading: boolean;
  
  // Individual operation loading states
  isLoading: (operationId: string) => boolean;
  getLoadingState: (operationId: string) => any;
  
  // Loading actions
  startLoading: (operationId: string, message?: string) => void;
  stopLoading: (operationId: string, success?: boolean) => void;
  setLoadingError: (operationId: string, error: string | Error) => void;
  setLoadingProgress: (operationId: string, progress: number, message?: string) => void;
  
  // Notification system
  notifications: any[];
  success: (message: string, options?: any) => string;
  error: (message: string, options?: any) => string;
  warning: (message: string, options?: any) => string;
  info: (message: string, options?: any) => string;
  
  // Progress feedback
  showProgress: (isVisible: boolean, progress: number, message: string, onCancel?: () => void) => void;
}

const LoadingContext = createContext<LoadingContextType | undefined>(undefined);

/**
 * Loading provider component
 */
interface LoadingProviderProps {
  children: React.ReactNode;
  showGlobalLoadingOverlay?: boolean;
  showProgressFeedback?: boolean;
  showNotifications?: boolean;
}

export function LoadingProvider({ 
  children, 
  showGlobalLoadingOverlay = true,
  showProgressFeedback = true,
  showNotifications = true
}: LoadingProviderProps) {
  const [isGlobalLoading, setIsGlobalLoading] = useState(false);
  const [progressFeedback, setProgressFeedback] = useState({
    isVisible: false,
    progress: 0,
    message: '',
    onCancel: undefined as (() => void) | undefined
  });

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
  } = useLoadingService();

  const {
    notifications,
    success,
    error,
    warning,
    info,
    removeNotification,
    handleAction
  } = useToastNotification();

  // Subscribe to global loading state changes
  useEffect(() => {
    const unsubscribe = loadingService.subscribeGlobal((loading) => {
      setIsGlobalLoading(loading);
    });

    return unsubscribe;
  }, []);

  // Show progress feedback
  const showProgress = (
    isVisible: boolean, 
    progress: number, 
    message: string, 
    onCancel?: () => void
  ) => {
    setProgressFeedback({
      isVisible,
      progress,
      message,
      onCancel
    });
  };

  const contextValue: LoadingContextType = {
    // Global loading state
    isGlobalLoading,
    
    // Individual operation loading states
    isLoading,
    getLoadingState,
    
    // Loading actions
    startLoading,
    stopLoading,
    setLoadingError,
    setLoadingProgress,
    
    // Notification system
    notifications,
    success,
    error,
    warning,
    info,
    
    // Progress feedback
    showProgress
  };

  return (
    <LoadingContext.Provider value={contextValue}>
      {children}
      
      {/* Global loading overlay */}
      {showGlobalLoadingOverlay && isGlobalLoading && (
        <LoadingOverlay
          isLoading={true}
          message="Loading application..."
          className="fixed inset-0 z-50"
        />
      )}
      
      {/* Progress feedback modal */}
      {showProgressFeedback && (
        <ProgressFeedback
          isVisible={progressFeedback.isVisible}
          progress={progressFeedback.progress}
          message={progressFeedback.message}
          onCancel={progressFeedback.onCancel}
        />
      )}
      
      {/* Notification system */}
      {showNotifications && (
        <NotificationContainer
          notifications={notifications}
          onDismiss={removeNotification}
          onAction={handleAction}
          position="top-right"
          maxNotifications={5}
        />
      )}
    </LoadingContext.Provider>
  );
}

/**
 * Hook to use loading context
 */
export function useLoading() {
  const context = useContext(LoadingContext);
  if (context === undefined) {
    throw new Error('useLoading must be used within a LoadingProvider');
  }
  return context;
}

/**
 * Higher-order component to wrap components with loading states
 */
export function withLoadingState<P extends object>(
  Component: React.ComponentType<P>,
  operationId: string,
  options: {
    showSkeleton?: boolean;
    skeletonComponent?: React.ComponentType;
    loadingMessage?: string;
  } = {}
) {
  return function LoadingStateWrapper(props: P) {
    const { isLoading, getLoadingState } = useLoading();
    const loadingState = getLoadingState(operationId);
    
    if (loadingState.isLoading) {
      if (options.showSkeleton && options.skeletonComponent) {
        const SkeletonComponent = options.skeletonComponent;
        return <SkeletonComponent />;
      }
      
      return (
        <LoadingOverlay
          isLoading={true}
          message={options.loadingMessage || 'Loading...'}
        >
          <Component {...props} />
        </LoadingOverlay>
      );
    }
    
    return <Component {...props} />;
  };
}

/**
 * Hook for managing loading states in components
 */
export function useOperationLoading(operationId: string) {
  const { startLoading, stopLoading, setLoadingError, setLoadingProgress, isLoading, getLoadingState } = useLoading();
  
  const loadingState = getLoadingState(operationId);
  
  const executeWithLoading = async <T,>(
    operation: () => Promise<T>,
    options: {
      onStart?: () => void;
      onSuccess?: (result: T) => void;
      onError?: (error: Error) => void;
      onProgress?: (progress: number, message?: string) => void;
    } = {}
  ): Promise<T | undefined> => {
    try {
      startLoading(operationId);
      options.onStart?.();
      
      const result = await operation();
      
      options.onSuccess?.(result);
      stopLoading(operationId, true);
      
      return result;
    } catch (error) {
      const errorObj = error instanceof Error ? error : new Error(String(error));
      setLoadingError(operationId, errorObj);
      options.onError?.(errorObj);
      return undefined;
    }
  };
  
  return {
    isLoading: loadingState.isLoading,
    loadingState,
    executeWithLoading,
    startLoading: () => startLoading(operationId),
    stopLoading: (success = true) => stopLoading(operationId, success),
    setError: (error: string | Error) => setLoadingError(operationId, error),
    setProgress: (progress: number, message?: string) => setLoadingProgress(operationId, progress, message)
  };
}

