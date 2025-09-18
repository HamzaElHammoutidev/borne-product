import { useState, useCallback, useEffect } from 'react';
import storage from '@/lib/storage';

interface PersistOptions<T> {
  key: string;
  initialValue: T;
  encrypt?: boolean;
  storageType?: 'local' | 'session' | 'memory';
  expiry?: number;
  validate?: (value: T) => boolean;
  onError?: (error: Error) => void;
  version?: string;
}

interface StateData<T> {
  data: T;
  status: 'loading' | 'success' | 'error';
  isLoading: boolean;
  error: Error | null;
  timestamp?: number;
}

/**
 * A hook that provides persistent state management
 * 
 * @param options Configuration options for state persistence
 * @returns A tuple containing the state, setter, and status
 */
function usePersistentState<T>({
  key,
  initialValue,
  encrypt = false,
  storageType = 'local',
  expiry,
  validate,
  onError,
  version,
}: PersistOptions<T>): [
  T,
  (value: T | ((prev: T) => T)) => void,
  {
    reset: () => void;
    status: 'loading' | 'success' | 'error';
    isLoading: boolean;
    error: Error | null;
  }
] {
  // Initialize state data with loading status
  const [stateData, setStateData] = useState<StateData<T>>({
    data: initialValue,
    status: 'loading',
    isLoading: true,
    error: null
  });

  // Load data from storage on component mount
  useEffect(() => {
    try {
      // Attempt to get the data from storage
      const storedValue = storage.getItem<T>(key, { encrypt, storageType, expiry });
      
      if (storedValue !== null) {
        // If we have a validate function and the data is invalid, use initial value
        if (validate && !validate(storedValue)) {
          console.warn(`Invalid data for key "${key}" - using initial value`);
          setStateData({
            data: initialValue,
            status: 'success',
            isLoading: false,
            error: null
          });
          return;
        }
        
        // Set the state with the stored value
        setStateData({
          data: storedValue,
          status: 'success',
          isLoading: false,
          error: null,
          timestamp: Date.now()
        });
      } else {
        // No stored value, use the initial value
        setStateData({
          data: initialValue,
          status: 'success',
          isLoading: false,
          error: null
        });
      }
    } catch (error) {
      // Handle errors during data loading
      console.error(`Error loading persisted state for key "${key}":`, error);
      
      const err = error instanceof Error ? error : new Error(String(error));
      
      // Call error handler if provided
      if (onError) {
        onError(err);
      }
      
      // Set error state with initial value
      setStateData({
        data: initialValue, 
        status: 'error',
        isLoading: false,
        error: err
      });
    }
  }, [key, initialValue, encrypt, storageType, expiry, validate, onError]);

  // Update the state and persist it to storage
  const setValue = useCallback((value: T | ((prev: T) => T)) => {
    try {
      setStateData(prevState => {
        // Determine the new value
        const newValue = value instanceof Function ? value(prevState.data) : value;
        
        // Validate the new value if a validator is provided
        if (validate && !validate(newValue)) {
          console.warn(`Invalid data for key "${key}" - not persisting`);
          return prevState;
        }
        
        // Persist to storage
        storage.setItem(key, newValue, { encrypt, storageType, expiry });
        
        // Return the updated state
        return {
          data: newValue,
          status: 'success',
          isLoading: false,
          error: null,
          timestamp: Date.now()
        };
      });
    } catch (error) {
      console.error(`Error persisting state for key "${key}":`, error);
      
      const err = error instanceof Error ? error : new Error(String(error));
      
      // Call error handler if provided
      if (onError) {
        onError(err);
      }
      
      // Update state with error
      setStateData(prevState => ({
        ...prevState,
        status: 'error',
        error: err
      }));
    }
  }, [key, encrypt, storageType, expiry, validate, onError]);

  // Reset to initial value
  const reset = useCallback(() => {
    try {
      // Remove from storage
      storage.removeItem(key, { storageType });
      
      // Reset state to initial value
      setStateData({
        data: initialValue,
        status: 'success',
        isLoading: false,
        error: null,
        timestamp: Date.now()
      });
    } catch (error) {
      console.error(`Error resetting state for key "${key}":`, error);
      
      const err = error instanceof Error ? error : new Error(String(error));
      
      // Call error handler if provided
      if (onError) {
        onError(err);
      }
      
      // Update state with error
      setStateData(prevState => ({
        ...prevState,
        status: 'error',
        error: err
      }));
    }
  }, [key, initialValue, storageType, onError]);

  return [
    stateData.data,
    setValue,
    {
      reset,
      status: stateData.status,
      isLoading: stateData.isLoading,
      error: stateData.error
    }
  ];
}

export default usePersistentState; 