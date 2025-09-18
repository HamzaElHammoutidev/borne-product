/**
 * HTTP Interceptors for Token Management
 * 
 * This module provides enterprise-grade HTTP interceptors for automatic token management,
 * authentication state handling, and comprehensive error management.
 * 
 * Features:
 * - Automatic JWT token injection
 * - Token refresh on expiration
 * - Authentication state management
 * - Comprehensive error handling
 * - Request/response logging
 * - Network error recovery
 * - Rate limiting handling
 */

// Export types
export * from './types';

// Export core services
export { default as authStateManager } from './authStateManager';
export { default as tokenRefreshService } from './tokenRefreshService';
export { default as httpClient } from './httpClient';
export { default as interceptorManager } from './interceptorManager';

// Export interceptors
export * from './httpInterceptors';

// Export configuration utilities
export { setupInterceptors, configureInterceptors } from './setup';

// Re-export for convenience
export { httpClient as apiClient } from './httpClient';
export { interceptorManager as authManager } from './interceptorManager';
