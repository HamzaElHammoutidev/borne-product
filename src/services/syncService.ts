import storage from '@/lib/storage';
import { toast } from 'sonner';

// Keys for storage of pending operations
const STORAGE_KEYS = {
  pendingOperations: 'sync_pending_operations'
};

// Types for pending operations
interface PendingOperation {
  id: string;
  type: 'create' | 'update' | 'delete';
  entityType: 'invoice' | 'client' | 'quote' | 'user' | string;
  data: any;
  timestamp: number;
  endpoint: string;
  retryCount: number;
  lastError?: string;
}

/**
 * Service to handle offline/online synchronization of data
 */
const syncService = {
  /**
   * Initialize the sync service and set up listeners
   */
  initialize: () => {
    console.log('Initializing sync service...');
    
    // Add online/offline event listeners
    window.addEventListener('online', syncService.handleOnline);
    window.addEventListener('offline', syncService.handleOffline);
    
    // Check for pending operations if we're online
    if (navigator.onLine) {
      syncService.syncPendingOperations();
    }
  },
  
  /**
   * Clean up event listeners
   */
  cleanup: () => {
    window.removeEventListener('online', syncService.handleOnline);
    window.removeEventListener('offline', syncService.handleOffline);
  },
  
  /**
   * Handler for when the browser goes online
   */
  handleOnline: () => {
    console.log('Device is online, starting sync...');
    toast.info('Connexion rétablie', {
      description: 'Synchronisation des données en cours...'
    });
    
    syncService.syncPendingOperations();
  },
  
  /**
   * Handler for when the browser goes offline
   */
  handleOffline: () => {
    console.log('Device is offline, operations will be queued');
    toast.warning('Connexion perdue', {
      description: 'Les modifications seront synchronisées lorsque la connexion sera rétablie'
    });
  },
  
  /**
   * Add a pending operation to the queue
   */
  addPendingOperation: (operation: Omit<PendingOperation, 'id' | 'timestamp' | 'retryCount'>) => {
    // Get existing pending operations
    const pendingOperations = syncService.getPendingOperations();
    
    // Create a new operation with id, timestamp, and retry count
    const newOperation: PendingOperation = {
      ...operation,
      id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      retryCount: 0
    };
    
    // Add the new operation to the list
    pendingOperations.push(newOperation);
    
    // Save the updated list
    storage.setItem(STORAGE_KEYS.pendingOperations, pendingOperations, {
      encrypt: true,
      storageType: 'local'
    });
    
    console.log(`Added pending ${operation.type} operation for ${operation.entityType}`);
    
    return newOperation.id;
  },
  
  /**
   * Get all pending operations
   */
  getPendingOperations: (): PendingOperation[] => {
    return storage.getItem<PendingOperation[]>(STORAGE_KEYS.pendingOperations, {
      encrypt: true,
      storageType: 'local'
    }) || [];
  },
  
  /**
   * Remove a pending operation by id
   */
  removePendingOperation: (id: string) => {
    const pendingOperations = syncService.getPendingOperations();
    const filteredOperations = pendingOperations.filter(op => op.id !== id);
    
    storage.setItem(STORAGE_KEYS.pendingOperations, filteredOperations, {
      encrypt: true,
      storageType: 'local'
    });
    
    console.log(`Removed pending operation ${id}`);
  },
  
  /**
   * Update a pending operation
   */
  updatePendingOperation: (id: string, updates: Partial<PendingOperation>) => {
    const pendingOperations = syncService.getPendingOperations();
    const updatedOperations = pendingOperations.map(op => {
      if (op.id === id) {
        return { ...op, ...updates };
      }
      return op;
    });
    
    storage.setItem(STORAGE_KEYS.pendingOperations, updatedOperations, {
      encrypt: true,
      storageType: 'local'
    });
    
    console.log(`Updated pending operation ${id}`);
  },
  
  /**
   * Synchronize all pending operations with the server
   */
  syncPendingOperations: async () => {
    // If we're offline, don't try to sync
    if (!navigator.onLine) {
      console.log('Cannot sync: device is offline');
      return;
    }
    
    const pendingOperations = syncService.getPendingOperations();
    
    if (pendingOperations.length === 0) {
      console.log('No pending operations to sync');
      return;
    }
    
    console.log(`Syncing ${pendingOperations.length} pending operations...`);
    
    // Sort operations by timestamp (oldest first)
    const sortedOperations = [...pendingOperations].sort((a, b) => a.timestamp - b.timestamp);
    
    let successCount = 0;
    let failureCount = 0;
    
    // Process each operation sequentially
    for (const operation of sortedOperations) {
      try {
        await syncService.processOperation(operation);
        syncService.removePendingOperation(operation.id);
        successCount++;
      } catch (error) {
        console.error(`Error processing operation ${operation.id}:`, error);
        
        // Update the operation with the error and increment retry count
        syncService.updatePendingOperation(operation.id, {
          retryCount: operation.retryCount + 1,
          lastError: error instanceof Error ? error.message : String(error)
        });
        
        failureCount++;
      }
    }
    
    // Display a toast with the results
    if (successCount > 0) {
      toast.success('Synchronisation réussie', {
        description: `${successCount} opération${successCount > 1 ? 's' : ''} synchronisée${successCount > 1 ? 's' : ''} avec succès`
      });
    }
    
    if (failureCount > 0) {
      toast.error('Erreur de synchronisation', {
        description: `${failureCount} opération${failureCount > 1 ? 's' : ''} n'a pas pu être synchronisée${failureCount > 1 ? 's' : ''}`
      });
    }
  },
  
  /**
   * Process a single operation
   */
  processOperation: async (operation: PendingOperation): Promise<void> => {
    const token = localStorage.getItem('authToken');
    
    // Set up headers with authentication
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    let method: string;
    let body: string | null = null;
    let url = operation.endpoint;
    
    // Determine method and body based on operation type
    switch (operation.type) {
      case 'create':
        method = 'POST';
        body = JSON.stringify(operation.data);
        break;
      case 'update':
        method = 'PUT';
        body = JSON.stringify(operation.data);
        break;
      case 'delete':
        method = 'DELETE';
        break;
      default:
        throw new Error(`Unknown operation type: ${operation.type}`);
    }
    
    console.log(`Processing ${operation.type} operation for ${operation.entityType} to ${url}`);
    
    // Execute the request
    const response = await fetch(url, {
      method,
      headers,
      body,
    });
    
    if (!response.ok) {
      // If we get a 401, we need to refresh the token or redirect to login
      if (response.status === 401) {
        throw new Error('Unauthorized: Session expired');
      }
      
      // For other errors, throw with the error message
      let errorMessage: string;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || `Server error: ${response.status}`;
      } catch (e) {
        errorMessage = `Server error: ${response.status}`;
      }
      
      throw new Error(errorMessage);
    }
  },
  
  /**
   * Check for API availability by making a ping request
   */
  checkApiAvailability: async (): Promise<boolean> => {
    try {
      const response = await fetch('/api/ping', { 
        method: 'GET',
        headers: { 'Cache-Control': 'no-cache' }
      });
      return response.ok;
    } catch (error) {
      console.error('API availability check failed:', error);
      return false;
    }
  }
};

export default syncService; 