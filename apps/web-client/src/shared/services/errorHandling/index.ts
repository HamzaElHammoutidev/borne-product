/**
 * Error Handling Module
 * 
 * This module provides comprehensive error handling for API responses and service operations.
 * It includes error types, utilities, handlers, and a centralized error service.
 * 
 * Features:
 * - Comprehensive error types and codes
 * - Error handling utilities
 * - Specialized error handlers
 * - Centralized error service
 * - Retry logic and recovery strategies
 * - Error metrics and monitoring
 * - User-friendly error messages
 */

// Export types
export * from './types';

// Export utilities
export { ErrorUtils } from './errorUtils';

// Export handlers
export * from './errorHandlers';

// Export service
export { errorService } from './errorService';

// Re-export for convenience
export { errorService as errorHandler } from './errorService';
export { ErrorUtils as errorUtils } from './errorUtils';
