/**
 * Enterprise API Infrastructure - Central Export
 * 
 * This file exports all the enterprise API infrastructure components
 * for easy importing throughout the application.
 */

// Core API Client
export { enterpriseApiClient, default as apiClient } from './apiClient';

// Monitoring and Telemetry
export { apiMonitor, default as monitor } from './apiMonitor';

// Rate Limiting
export { rateLimiter, default as limiter } from './rateLimiter';

// Request Queue (Offline Support)
export { requestQueue, default as queue } from './requestQueue';

// Query Orchestration
export {
  useParallelQueries,
  useWaterfallQueries,
  useDashboardData,
  usePrefetching,
  useBackgroundSync,
  useOptimizedClientManagement,
  useOptimizedInvoiceManagement,
  useQueryInvalidation,
  default as queryOrchestrator,
} from './queryOrchestrator';

// Error Boundaries
export { 
  ApiErrorBoundary, 
  withApiErrorBoundary 
} from '../../components/errors/ApiErrorBoundary';

// Type exports
export type {
  // Add types here as needed
} from './types';

/**
 * Convenience object with all infrastructure services
 */
export const apiInfrastructure = {
  client: enterpriseApiClient,
  monitor: apiMonitor,
  rateLimiter,
  requestQueue,
};

/**
 * Initialize all infrastructure services
 */
export function initializeApiInfrastructure() {
  console.log('[API Infrastructure] Initializing enterprise API infrastructure...');
  
  // Services initialize themselves automatically, but we can add
  // any additional setup here if needed
  
  console.log('[API Infrastructure] Initialization complete');
  
  return apiInfrastructure;
}
