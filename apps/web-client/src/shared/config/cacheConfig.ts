/**
 * Comprehensive Cache Configuration for Client Data
 * 
 * This file centralizes all caching strategies, configurations, and utilities
 * for the client management system.
 */

import { QueryClient } from '@tanstack/react-query';

// Cache time configurations (in milliseconds)
export const CACHE_TIMES = {
  // Stale times - how long data is considered fresh
  STALE_TIMES: {
    CLIENT_LIST: 1000 * 60 * 5, // 5 minutes
    CLIENT_DETAIL: 1000 * 60 * 10, // 10 minutes
    CLIENT_STATS: 1000 * 60 * 5, // 5 minutes
    SEARCH_RESULTS: 1000 * 60 * 2, // 2 minutes
    EXPORT_METADATA: 1000 * 60 * 30, // 30 minutes
    INVOICE_LIST: 1000 * 60 * 5, // 5 minutes
    INVOICE_DETAIL: 1000 * 60 * 10, // 10 minutes
    INVOICE_STATS: 1000 * 60 * 5, // 5 minutes
  },
  
  // Garbage collection times - how long to keep data in memory
  GC_TIMES: {
    CLIENT_LIST: 1000 * 60 * 30, // 30 minutes
    CLIENT_DETAIL: 1000 * 60 * 60, // 1 hour
    CLIENT_STATS: 1000 * 60 * 15, // 15 minutes
    SEARCH_RESULTS: 1000 * 60 * 5, // 5 minutes
    EXPORT_METADATA: 1000 * 60 * 60, // 1 hour
    INVOICE_LIST: 1000 * 60 * 30, // 30 minutes
    INVOICE_DETAIL: 1000 * 60 * 60, // 1 hour
    INVOICE_STATS: 1000 * 60 * 15, // 15 minutes
  },
  
  // Local storage expiry times
  STORAGE_EXPIRY: {
    CLIENT_DATA: 1000 * 60 * 60 * 24, // 24 hours
    CLIENT_STATS: 1000 * 60 * 60 * 12, // 12 hours
    SEARCH_RESULTS: 1000 * 60 * 60 * 2, // 2 hours
    EXPORT_METADATA: 1000 * 60 * 60 * 24 * 7, // 7 days
    DRAFT_DATA: 1000 * 60 * 60 * 24 * 7, // 7 days
  },
};

// Retry configuration for failed requests
export const RETRY_CONFIG = {
  retry: 3,
  retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 30000),
  retryCondition: (error: any) => {
    // Don't retry on 4xx errors (client errors)
    if (error?.response?.status >= 400 && error?.response?.status < 500) {
      return false;
    }
    // Retry on network errors and 5xx errors
    return true;
  },
};

// Cache key patterns for consistent naming
export const CACHE_KEYS = {
  // Cache times for easy access
  STALE_TIMES: CACHE_TIMES.STALE_TIMES,
  GC_TIMES: CACHE_TIMES.GC_TIMES,
  
  // React Query keys
  QUERY_KEYS: {
    // Client keys
    all: ['clients'] as const,
    lists: () => [...CACHE_KEYS.QUERY_KEYS.all, 'list'] as const,
    list: (filters: any) => [...CACHE_KEYS.QUERY_KEYS.lists(), { filters }] as const,
    details: () => [...CACHE_KEYS.QUERY_KEYS.all, 'detail'] as const,
    detail: (id: string) => [...CACHE_KEYS.QUERY_KEYS.details(), id] as const,
    stats: (enterpriseId?: string) => [...CACHE_KEYS.QUERY_KEYS.all, 'stats', enterpriseId] as const,
    search: (query: string, params: any) => [...CACHE_KEYS.QUERY_KEYS.all, 'search', query, params] as const,
    enterprise: (enterpriseId: string, params: any) => [...CACHE_KEYS.QUERY_KEYS.all, 'enterprise', enterpriseId, params] as const,
    
    // Invoice keys
    invoices: {
      all: ['invoices'] as const,
      lists: () => [...CACHE_KEYS.QUERY_KEYS.invoices.all, 'list'] as const,
      list: (params: any) => [...CACHE_KEYS.QUERY_KEYS.invoices.lists(), params] as const,
      details: () => [...CACHE_KEYS.QUERY_KEYS.invoices.all, 'detail'] as const,
      detail: (id: string) => [...CACHE_KEYS.QUERY_KEYS.invoices.details(), id] as const,
      stats: (enterpriseId?: string) => [...CACHE_KEYS.QUERY_KEYS.invoices.all, 'stats', enterpriseId] as const,
      search: (query: string, params: any) => [...CACHE_KEYS.QUERY_KEYS.invoices.all, 'search', query, params] as const,
      enterprise: (enterpriseId: string, params: any) => [...CACHE_KEYS.QUERY_KEYS.invoices.all, 'enterprise', enterpriseId, params] as const,
      payments: (invoiceId: string) => [...CACHE_KEYS.QUERY_KEYS.invoices.all, 'payments', invoiceId] as const,
    },
  },
  
  // Local storage keys
  STORAGE_KEYS: {
    // Client data
    clientList: (enterpriseId?: string) => enterpriseId ? `cached_clients_${enterpriseId}` : 'cached_clients',
    enterpriseClientList: (enterpriseId: string, params?: any) => 
      `enterprise_clients_${enterpriseId}_${params ? JSON.stringify(params) : 'default'}`,
    clientDetail: (id: string) => `client_${id}`,
    clientStats: (enterpriseId?: string) => enterpriseId ? `client_stats_${enterpriseId}` : 'client_stats',
    
    // Search results
    searchResults: (query: string, params: any) => `search_${query}_${JSON.stringify(params)}`,
    
    // Export metadata
    exportMetadata: (timestamp: number, params: any) => `export_${timestamp}_${JSON.stringify(params)}`,
    
    // Draft data
    draftClient: 'draft_client',
    editClient: (id: string) => `edit_client_${id}`,
    
    // Cache management
    cacheStats: 'cache_stats',
    lastCleanup: 'last_cache_cleanup',
  },
};

// Cache invalidation patterns
export const INVALIDATION_PATTERNS = {
  // When a client is created, invalidate these queries
  ON_CLIENT_CREATE: [
    CACHE_KEYS.QUERY_KEYS.lists(),
    CACHE_KEYS.QUERY_KEYS.stats(),
  ],
  
  // When a client is updated, invalidate these queries
  ON_CLIENT_UPDATE: (clientId: string) => [
    CACHE_KEYS.QUERY_KEYS.detail(clientId),
    CACHE_KEYS.QUERY_KEYS.lists(),
    CACHE_KEYS.QUERY_KEYS.stats(),
  ],
  
  // When a client is deleted, invalidate these queries
  ON_CLIENT_DELETE: (clientId: string) => [
    CACHE_KEYS.QUERY_KEYS.detail(clientId),
    CACHE_KEYS.QUERY_KEYS.lists(),
    CACHE_KEYS.QUERY_KEYS.stats(),
  ],
  
  // When bulk operations are performed, invalidate these queries
  ON_BULK_OPERATION: [
    CACHE_KEYS.QUERY_KEYS.lists(),
    CACHE_KEYS.QUERY_KEYS.stats(),
  ],
};

// Cache optimization settings
export const CACHE_OPTIMIZATION = {
  // Maximum number of items to keep in memory
  MAX_MEMORY_ITEMS: {
    CLIENT_LIST: 1000,
    SEARCH_RESULTS: 100,
    EXPORT_METADATA: 50,
  },
  
  // Background refetch intervals
  BACKGROUND_REFETCH: {
    CLIENT_LIST: 1000 * 60 * 10, // 10 minutes
    CLIENT_STATS: 1000 * 60 * 5, // 5 minutes
  },
  
  // Prefetch settings
  PREFETCH: {
    ENABLED: true,
    CLIENT_DETAIL_ON_HOVER: true,
    NEXT_PAGE_ON_SCROLL: true,
  },
};

// Cache cleanup configuration
export const CACHE_CLEANUP = {
  // How often to run cleanup (in milliseconds)
  INTERVAL: 1000 * 60 * 60, // 1 hour
  
  // Maximum age for cache entries before cleanup
  MAX_AGE: {
    CLIENT_DATA: 1000 * 60 * 60 * 24 * 7, // 7 days
    SEARCH_RESULTS: 1000 * 60 * 60 * 24, // 1 day
    EXPORT_METADATA: 1000 * 60 * 60 * 24 * 30, // 30 days
  },
  
  // Maximum storage size before cleanup (in bytes)
  MAX_STORAGE_SIZE: 50 * 1024 * 1024, // 50MB
};

// React Query client configuration
export const createQueryClientConfig = (): Partial<QueryClient> => ({
  defaultOptions: {
    queries: {
      // Default stale time
      staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_LIST,
      
      // Default garbage collection time
      gcTime: CACHE_TIMES.GC_TIMES.CLIENT_LIST,
      
      // Retry configuration
      ...RETRY_CONFIG,
      
      // Refetch settings
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      refetchOnMount: true,
      
      // Network mode
      networkMode: 'online',
    },
    mutations: {
      // Retry configuration for mutations
      ...RETRY_CONFIG,
      
      // Network mode
      networkMode: 'online',
    },
  },
});

// Cache performance monitoring
export const CACHE_METRICS = {
  // Track cache hit rates
  trackCacheHit: (key: string, source: 'memory' | 'storage' | 'network') => {
    const metrics = JSON.parse(localStorage.getItem('cache_metrics') || '{}');
    if (!metrics[key]) {
      metrics[key] = { hits: 0, misses: 0, sources: { memory: 0, storage: 0, network: 0 } };
    }
    
    if (source === 'network') {
      metrics[key].misses++;
    } else {
      metrics[key].hits++;
    }
    
    metrics[key].sources[source]++;
    localStorage.setItem('cache_metrics', JSON.stringify(metrics));
  },
  
  // Get cache performance stats
  getCacheStats: () => {
    const metrics = JSON.parse(localStorage.getItem('cache_metrics') || '{}');
    const stats = {
      totalHits: 0,
      totalMisses: 0,
      hitRate: 0,
      bySource: { memory: 0, storage: 0, network: 0 },
    };
    
    Object.values(metrics).forEach((metric: any) => {
      stats.totalHits += metric.hits;
      stats.totalMisses += metric.misses;
      stats.bySource.memory += metric.sources.memory;
      stats.bySource.storage += metric.sources.storage;
      stats.bySource.network += metric.sources.network;
    });
    
    const total = stats.totalHits + stats.totalMisses;
    stats.hitRate = total > 0 ? (stats.totalHits / total) * 100 : 0;
    
    return stats;
  },
  
  // Clear metrics
  clearMetrics: () => {
    localStorage.removeItem('cache_metrics');
  },
};

// Cache debugging utilities
export const CACHE_DEBUG = {
  // Enable debug logging
  enabled: process.env.NODE_ENV === 'development',
  
  // Log cache operations
  log: (operation: string, key: string, data?: any) => {
    if (CACHE_DEBUG.enabled) {
      console.log(`[CACHE] ${operation}:`, key, data);
    }
  },
  
  // Log cache performance
  logPerformance: (operation: string, duration: number, key: string) => {
    if (CACHE_DEBUG.enabled) {
      console.log(`[CACHE] ${operation} took ${duration}ms for key:`, key);
    }
  },
  
  // Get cache state for debugging
  getCacheState: () => {
    if (!CACHE_DEBUG.enabled) return null;
    
    return {
      localStorage: Object.keys(localStorage).filter(key => 
        key.startsWith('client_') || 
        key.startsWith('cached_clients') || 
        key.startsWith('client_stats') ||
        key.startsWith('search_') ||
        key.startsWith('export_') ||
        key.startsWith('draft_client') ||
        key.startsWith('edit_client_')
      ),
      metrics: CACHE_METRICS.getCacheStats(),
    };
  },
};

export default {
  CACHE_TIMES,
  RETRY_CONFIG,
  CACHE_KEYS,
  INVALIDATION_PATTERNS,
  CACHE_OPTIMIZATION,
  CACHE_CLEANUP,
  CACHE_METRICS,
  CACHE_DEBUG,
  createQueryClientConfig,
};

