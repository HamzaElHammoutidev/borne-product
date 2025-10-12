/**
 * Request Queue Manager for Offline Support
 * 
 * Features:
 * - Queue mutations when offline
 * - Auto-retry when connection restored
 * - Conflict resolution
 * - Priority-based processing
 */

import { AxiosRequestConfig } from 'axios';
import { toast } from 'sonner';

interface QueuedRequest {
  id: string;
  config: AxiosRequestConfig;
  priority: 'high' | 'medium' | 'low';
  timestamp: number;
  retryCount: number;
  maxRetries: number;
  status: 'pending' | 'processing' | 'failed' | 'completed';
  error?: string;
}

interface QueueStats {
  totalQueued: number;
  pending: number;
  processing: number;
  failed: number;
  completed: number;
}

class RequestQueueService {
  private queue: QueuedRequest[] = [];
  private isProcessing = false;
  private isOnline = navigator.onLine;
  private readonly STORAGE_KEY = 'request_queue';
  private readonly MAX_QUEUE_SIZE = 100;
  private readonly MAX_RETRIES = 3;
  
  constructor() {
    this.loadQueue();
    this.setupOnlineListener();
    
    // Start processing if online
    if (this.isOnline) {
      this.processQueue();
    }
  }
  
  /**
   * Enqueue a request
   */
  public async enqueue(
    config: AxiosRequestConfig,
    priority: 'high' | 'medium' | 'low' = 'medium'
  ): Promise<string> {
    // Check queue size limit
    if (this.queue.length >= this.MAX_QUEUE_SIZE) {
      throw new Error('Request queue is full. Please try again later.');
    }
    
    const reqId = this.generateId();
    const queuedRequest: QueuedRequest = {
      id: reqId,
      config,
      priority,
      timestamp: Date.now(),
      retryCount: 0,
      maxRetries: this.MAX_RETRIES,
      status: 'pending',
    };
    
    this.queue.push(queuedRequest);
    this.sortQueue();
    this.saveQueue();
    
    console.log(`[QUEUE] Request ${reqId} enqueued (${priority} priority)`);
    
    // Try to process if online
    if (this.isOnline && !this.isProcessing) {
      this.processQueue();
    }
    
    return reqId;
  }
  
  /**
   * Process queued requests
   */
  public async processQueue(): Promise<void> {
    if (this.isProcessing || !this.isOnline) {
      return;
    }
    
    this.isProcessing = true;
    
    const pendingRequests = this.queue.filter(req => req.status === 'pending');
    
    if (pendingRequests.length === 0) {
      this.isProcessing = false;
      return;
    }
    
    console.log(`[QUEUE] Processing ${pendingRequests.length} queued requests`);
    
    for (const request of pendingRequests) {
      if (!this.isOnline) {
        console.log('[QUEUE] Connection lost, pausing queue processing');
        break;
      }
      
      await this.processRequest(request);
    }
    
    this.isProcessing = false;
    this.saveQueue();
    
    // Clean up completed/failed requests older than 24 hours
    this.cleanup();
  }
  
  /**
   * Process single request
   */
  private async processRequest(request: QueuedRequest): Promise<void> {
    request.status = 'processing';
    this.saveQueue();
    
    try {
      // Import axios dynamically to avoid circular dependency
      const { default: axios } = await import('axios');
      
      const response = await axios.request(request.config);
      
      request.status = 'completed';
      console.log(`[QUEUE] Request ${request.id} completed successfully`);
      
      toast.success('Queued Request Completed', {
        description: `${request.config.method?.toUpperCase()} ${request.config.url}`,
      });
    } catch (err: any) {
      request.retryCount++;
      
      if (request.retryCount >= request.maxRetries) {
        request.status = 'failed';
        request.error = err.message || 'Unknown error';
        
        console.error(`[QUEUE] Request ${request.id} failed after ${request.maxRetries} retries`);
        
        toast.error('Queued Request Failed', {
          description: `${request.config.method?.toUpperCase()} ${request.config.url}`,
        });
      } else {
        request.status = 'pending';
        
        console.log(`[QUEUE] Request ${request.id} failed, will retry (${request.retryCount}/${request.maxRetries})`);
        
        // Exponential backoff
        const backoffDelay = Math.min(1000 * Math.pow(2, request.retryCount), 30000);
        await this.delay(backoffDelay);
      }
    }
    
    this.saveQueue();
  }
  
  /**
   * Setup online/offline listener
   */
  private setupOnlineListener(): void {
    window.addEventListener('online', () => {
      console.log('[QUEUE] Connection restored, processing queue');
      this.isOnline = true;
      
      toast.success('Connection Restored', {
        description: 'Processing queued requests...',
      });
      
      this.processQueue();
    });
    
    window.addEventListener('offline', () => {
      console.log('[QUEUE] Connection lost');
      this.isOnline = false;
      
      toast.warning('Connection Lost', {
        description: 'Requests will be queued until connection is restored.',
      });
    });
  }
  
  /**
   * Sort queue by priority and timestamp
   */
  private sortQueue(): void {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    
    this.queue.sort((a, b) => {
      // First sort by priority
      const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
      if (priorityDiff !== 0) return priorityDiff;
      
      // Then by timestamp (older first)
      return a.timestamp - b.timestamp;
    });
  }
  
  /**
   * Generate unique ID for request
   */
  private generateId(): string {
    return `queue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  
  /**
   * Delay helper
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  /**
   * Save queue to localStorage
   */
  private saveQueue(): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.queue));
    } catch (err) {
      console.error('[QUEUE] Failed to save queue:', err);
    }
  }
  
  /**
   * Load queue from localStorage
   */
  private loadQueue(): void {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        this.queue = JSON.parse(stored);
        console.log(`[QUEUE] Loaded ${this.queue.length} requests from storage`);
      }
    } catch (err) {
      console.error('[QUEUE] Failed to load queue:', err);
      this.queue = [];
    }
  }
  
  /**
   * Clean up old completed/failed requests
   */
  private cleanup(): void {
    const now = Date.now();
    const maxAge = 24 * 60 * 60 * 1000; // 24 hours
    
    const before = this.queue.length;
    
    this.queue = this.queue.filter(req => {
      if (req.status === 'pending' || req.status === 'processing') {
        return true;
      }
      
      const age = now - req.timestamp;
      return age < maxAge;
    });
    
    const removed = before - this.queue.length;
    if (removed > 0) {
      console.log(`[QUEUE] Cleaned up ${removed} old requests`);
      this.saveQueue();
    }
  }
  
  /**
   * Get queue statistics
   */
  public getStats(): QueueStats {
    const stats: QueueStats = {
      totalQueued: this.queue.length,
      pending: 0,
      processing: 0,
      failed: 0,
      completed: 0,
    };
    
    this.queue.forEach(req => {
      switch (req.status) {
        case 'pending':
          stats.pending++;
          break;
        case 'processing':
          stats.processing++;
          break;
        case 'failed':
          stats.failed++;
          break;
        case 'completed':
          stats.completed++;
          break;
      }
    });
    
    return stats;
  }
  
  /**
   * Get all queued requests
   */
  public getQueue(): QueuedRequest[] {
    return [...this.queue];
  }
  
  /**
   * Remove request from queue
   */
  public remove(id: string): boolean {
    const index = this.queue.findIndex(req => req.id === id);
    
    if (index !== -1) {
      this.queue.splice(index, 1);
      this.saveQueue();
      return true;
    }
    
    return false;
  }
  
  /**
   * Clear all queued requests
   */
  public clearQueue(): void {
    this.queue = [];
    this.saveQueue();
    console.log('[QUEUE] Queue cleared');
  }
  
  /**
   * Retry failed requests
   */
  public retryFailed(): void {
    const failedRequests = this.queue.filter(req => req.status === 'failed');
    
    failedRequests.forEach(req => {
      req.status = 'pending';
      req.retryCount = 0;
      req.error = undefined;
    });
    
    this.saveQueue();
    
    if (failedRequests.length > 0) {
      console.log(`[QUEUE] Retrying ${failedRequests.length} failed requests`);
      this.processQueue();
    }
  }
  
  /**
   * Get online status
   */
  public isConnectionOnline(): boolean {
    return this.isOnline;
  }
}

// Export singleton instance
export const requestQueue = new RequestQueueService();
export default requestQueue;
