import { InterceptorConfig } from './types';
import interceptorManager from './interceptorManager';
import authStateManager from './authStateManager';
import tokenRefreshService from './tokenRefreshService';

/**
 * Setup HTTP interceptors with default configuration
 */
export function setupInterceptors(config: Partial<InterceptorConfig> = {}): void {
  const defaultConfig: Partial<InterceptorConfig> = {
    baseURL: getDefaultBaseURL(),
    timeout: 10000,
    retries: 3,
    retryDelay: 1000,
    enableTokenRefresh: true,
    enableRequestLogging: process.env.NODE_ENV === 'development',
    enableResponseLogging: process.env.NODE_ENV === 'development',
    ...config
  };

  console.log('Setting up HTTP interceptors with config:', defaultConfig);
  
  interceptorManager.initialize(defaultConfig);
  
  console.log('HTTP interceptors setup complete');
}

/**
 * Configure interceptors with custom settings
 */
export function configureInterceptors(config: Partial<InterceptorConfig>): void {
  console.log('Configuring HTTP interceptors:', config);
  
  interceptorManager.updateConfig(config);
  
  console.log('HTTP interceptors configuration updated');
}

/**
 * Get default base URL based on environment
 */
function getDefaultBaseURL(): string {
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'http://localhost:3001/api';
    }
  }
  return 'https://portal.bizsecure.com/api';
}

/**
 * Setup interceptors for development environment
 */
export function setupDevelopmentInterceptors(): void {
  setupInterceptors({
    enableRequestLogging: true,
    enableResponseLogging: true,
    timeout: 15000, // Longer timeout for development
    retries: 5 // More retries for development
  });
}

/**
 * Setup interceptors for production environment
 */
export function setupProductionInterceptors(): void {
  setupInterceptors({
    enableRequestLogging: false,
    enableResponseLogging: false,
    timeout: 10000,
    retries: 3
  });
}

/**
 * Setup interceptors for testing environment
 */
export function setupTestingInterceptors(): void {
  setupInterceptors({
    baseURL: 'http://localhost:3001/api',
    enableRequestLogging: false,
    enableResponseLogging: false,
    timeout: 5000, // Shorter timeout for tests
    retries: 1, // Fewer retries for tests
    retryDelay: 100 // Faster retry delay for tests
  });
}

/**
 * Get current interceptor configuration
 */
export function getInterceptorConfig(): InterceptorConfig {
  return interceptorManager.getConfig();
}

/**
 * Get authentication state
 */
export function getAuthState() {
  return authStateManager.getAuthState();
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(): boolean {
  return authStateManager.isAuthenticated();
}

/**
 * Get current authentication token
 */
export function getAuthToken(): string | null {
  return authStateManager.getToken();
}

/**
 * Get current user
 */
export function getCurrentUser(): any | null {
  return authStateManager.getUser();
}

/**
 * Set authentication state
 */
export function setAuthState(tokenInfo: any, user: any): void {
  authStateManager.setAuthState(tokenInfo, user);
}

/**
 * Clear authentication state
 */
export function clearAuthState(): void {
  authStateManager.clearAuthState();
}

/**
 * Add authentication state listener
 */
export function addAuthStateListener(listener: (state: any) => void): () => void {
  return authStateManager.addListener(listener);
}

/**
 * Force token refresh
 */
export async function forceTokenRefresh(): Promise<string> {
  return tokenRefreshService.forceRefresh();
}

/**
 * Check if token needs refresh
 */
export function needsTokenRefresh(): boolean {
  return authStateManager.needsTokenRefresh();
}

/**
 * Get interceptor statistics
 */
export function getInterceptorStats() {
  return interceptorManager.getStats();
}

/**
 * Reset all interceptors
 */
export function resetInterceptors(): void {
  interceptorManager.reset();
}

/**
 * Auto-setup interceptors based on environment
 */
export function autoSetupInterceptors(): void {
  const env = process.env.NODE_ENV;
  
  switch (env) {
    case 'development':
      setupDevelopmentInterceptors();
      break;
    case 'production':
      setupProductionInterceptors();
      break;
    case 'test':
      setupTestingInterceptors();
      break;
    default:
      setupInterceptors();
  }
}

/**
 * Initialize interceptors with environment detection
 */
export function initializeInterceptors(): void {
  console.log('Initializing HTTP interceptors...');
  
  // Auto-setup based on environment
  autoSetupInterceptors();
  
  // Add global error handler
  if (typeof window !== 'undefined') {
    window.addEventListener('unhandledrejection', (event) => {
      if (event.reason?.config) {
        console.error('Unhandled promise rejection in HTTP request:', event.reason);
      }
    });
  }
  
  console.log('HTTP interceptors initialization complete');
}
