import { useState, useCallback, useRef, useEffect } from 'react';

/**
 * Loading state management hook with advanced features
 * Provides comprehensive loading state management with progress tracking,
 * timeout handling, and user feedback integration
 */

export interface LoadingState {
  isLoading: boolean;
  progress?: number;
  message?: string;
  error?: string | null;
  startTime?: number;
  estimatedDuration?: number;
}

export interface LoadingOptions {
  timeout?: number;
  showProgress?: boolean;
  onTimeout?: () => void;
  onError?: (error: Error) => void;
  onSuccess?: () => void;
  estimatedDuration?: number;
  progressSteps?: string[];
}

export interface LoadingActions {
  start: (message?: string) => void;
  stop: (success?: boolean) => void;
  setProgress: (progress: number, message?: string) => void;
  setError: (error: string | Error) => void;
  reset: () => void;
  updateMessage: (message: string) => void;
}

export function useLoadingState(options: LoadingOptions = {}): [LoadingState, LoadingActions] {
  const {
    timeout = 30000, // 30 seconds default timeout
    showProgress = false,
    onTimeout,
    onError,
    onSuccess,
    estimatedDuration,
    progressSteps = []
  } = options;

  const [state, setState] = useState<LoadingState>({
    isLoading: false,
    progress: 0,
    message: undefined,
    error: null,
    startTime: undefined,
    estimatedDuration
  });

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number | null>(null);

  // Clear timeouts on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, []);

  const start = useCallback((message?: string) => {
    const now = Date.now();
    startTimeRef.current = now;
    
    setState(prev => ({
      ...prev,
      isLoading: true,
      progress: 0,
      message: message || prev.message,
      error: null,
      startTime: now,
      estimatedDuration
    }));

    // Set timeout
    if (timeout > 0) {
      timeoutRef.current = setTimeout(() => {
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: 'Operation timed out'
        }));
        onTimeout?.();
      }, timeout);
    }

    // Start progress simulation if enabled
    if (showProgress && estimatedDuration) {
      const progressInterval = Math.min(100, estimatedDuration / 100);
      progressIntervalRef.current = setInterval(() => {
        setState(prev => {
          if (!prev.isLoading || !startTimeRef.current) return prev;
          
          const elapsed = Date.now() - startTimeRef.current;
          const progress = Math.min(95, (elapsed / estimatedDuration) * 100);
          
          return {
            ...prev,
            progress
          };
        });
      }, progressInterval);
    }
  }, [timeout, showProgress, estimatedDuration, onTimeout]);

  const stop = useCallback((success: boolean = true) => {
    // Clear timeouts
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }

    setState(prev => ({
      ...prev,
      isLoading: false,
      progress: success ? 100 : prev.progress,
      error: success ? null : prev.error
    }));

    if (success) {
      onSuccess?.();
    }
  }, [onSuccess]);

  const setProgress = useCallback((progress: number, message?: string) => {
    setState(prev => ({
      ...prev,
      progress: Math.max(0, Math.min(100, progress)),
      message: message || prev.message
    }));
  }, []);

  const setError = useCallback((error: string | Error) => {
    const errorMessage = error instanceof Error ? error.message : error;
    
    // Clear timeouts
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }

    setState(prev => ({
      ...prev,
      isLoading: false,
      error: errorMessage
    }));

    onError?.(error instanceof Error ? error : new Error(error));
  }, [onError]);

  const reset = useCallback(() => {
    // Clear timeouts
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }

    setState({
      isLoading: false,
      progress: 0,
      message: undefined,
      error: null,
      startTime: undefined,
      estimatedDuration
    });
  }, [estimatedDuration]);

  const updateMessage = useCallback((message: string) => {
    setState(prev => ({
      ...prev,
      message
    }));
  }, []);

  const actions: LoadingActions = {
    start,
    stop,
    setProgress,
    setError,
    reset,
    updateMessage
  };

  return [state, actions];
}

/**
 * Hook for managing multiple loading states
 */
export function useMultipleLoadingStates() {
  const [loadingStates, setLoadingStates] = useState<Record<string, LoadingState>>({});

  const startLoading = useCallback((key: string, message?: string) => {
    setLoadingStates(prev => ({
      ...prev,
      [key]: {
        isLoading: true,
        progress: 0,
        message,
        error: null,
        startTime: Date.now()
      }
    }));
  }, []);

  const stopLoading = useCallback((key: string, success: boolean = true) => {
    setLoadingStates(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        isLoading: false,
        progress: success ? 100 : prev[key]?.progress || 0,
        error: success ? null : prev[key]?.error
      }
    }));
  }, []);

  const setLoadingError = useCallback((key: string, error: string | Error) => {
    const errorMessage = error instanceof Error ? error.message : error;
    setLoadingStates(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        isLoading: false,
        error: errorMessage
      }
    }));
  }, []);

  const setLoadingProgress = useCallback((key: string, progress: number, message?: string) => {
    setLoadingStates(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        progress: Math.max(0, Math.min(100, progress)),
        message: message || prev[key]?.message
      }
    }));
  }, []);

  const resetLoading = useCallback((key: string) => {
    setLoadingStates(prev => ({
      ...prev,
      [key]: {
        isLoading: false,
        progress: 0,
        message: undefined,
        error: null,
        startTime: undefined
      }
    }));
  }, []);

  const isLoading = useCallback((key: string) => {
    return loadingStates[key]?.isLoading || false;
  }, [loadingStates]);

  const getLoadingState = useCallback((key: string) => {
    return loadingStates[key] || {
      isLoading: false,
      progress: 0,
      message: undefined,
      error: null,
      startTime: undefined
    };
  }, [loadingStates]);

  const hasAnyLoading = Object.values(loadingStates).some(state => state.isLoading);

  return {
    loadingStates,
    startLoading,
    stopLoading,
    setLoadingError,
    setLoadingProgress,
    resetLoading,
    isLoading,
    getLoadingState,
    hasAnyLoading
  };
}

/**
 * Hook for async operations with loading states
 */
export function useAsyncOperation<T = any>(
  operation: (...args: any[]) => Promise<T>,
  options: LoadingOptions = {}
): [LoadingState, (...args: any[]) => Promise<T | undefined>] {
  const [loadingState, loadingActions] = useLoadingState(options);

  const execute = useCallback(async (...args: any[]): Promise<T | undefined> => {
    try {
      loadingActions.start();
      const result = await operation(...args);
      loadingActions.stop(true);
      return result;
    } catch (error) {
      loadingActions.setError(error instanceof Error ? error : new Error(String(error)));
      return undefined;
    }
  }, [operation, loadingActions]);

  return [loadingState, execute];
}

