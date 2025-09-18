import { InterceptorManager, InterceptorConfig } from './types';
import { httpClient } from './httpClient';
import authStateManager from './authStateManager';
import tokenRefreshService from './tokenRefreshService';

/**
 * Interceptor Manager
 * Centralized management of HTTP interceptors and authentication state
 */
class InterceptorManagerClass implements InterceptorManager {
  private isInitialized = false;
  private config: InterceptorConfig;

  constructor() {
    this.config = {
      baseURL: this.getDefaultBaseURL(),
      timeout: 10000,
      retries: 3,
      retryDelay: 1000,
      enableTokenRefresh: true,
      enableRequestLogging: process.env.NODE_ENV === 'development',
      enableResponseLogging: process.env.NODE_ENV === 'development'
    };
  }

  /**
   * Get default base URL
   */
  private getDefaultBaseURL(): string {
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname;
      if (hostname === 'localhost' || hostname === '127.0.0.1') {
        return 'http://localhost:3001/api';
      }
    }
    return 'https://portal.bizsecure.com/api';
  }

  /**
   * Initialize the interceptor manager
   */
  initialize(config: Partial<InterceptorConfig> = {}): void {
    if (this.isInitialized) {
      console.warn('InterceptorManager already initialized');
      return;
    }

    console.log('Initializing InterceptorManager...');

    // Update configuration
    this.config = { ...this.config, ...config };

    // Update HTTP client configuration
    httpClient.updateConfig(this.config);

    // Update token refresh service configuration
    tokenRefreshService.updateConfig({
      baseURL: this.config.baseURL,
      refreshEndpoint: '/auth/refresh',
      maxRetries: this.config.retries,
      retryDelay: this.config.retryDelay
    });

    // Update auth state manager configuration
    authStateManager.updateConfig({
      refreshThreshold: 300, // 5 minutes
      maxRefreshAttempts: this.config.retries,
      refreshRetryDelay: this.config.retryDelay
    });

    // Setup event listeners
    this.setupEventListeners();

    this.isInitialized = true;
    console.log('InterceptorManager initialized successfully');
  }

  /**
   * Setup event listeners for authentication events
   */
  private setupEventListeners(): void {
    if (typeof window === 'undefined') return;

    // Listen for token expiration events
    window.addEventListener('auth:token-expired', (event: CustomEvent) => {
      console.log('Token expired event received:', event.detail);
      this.handleTokenExpiration(event.detail.error);
    });

    // Listen for access denied events
    window.addEventListener('auth:access-denied', (event: CustomEvent) => {
      console.log('Access denied event received:', event.detail);
      this.handleAccessDenied(event.detail.error);
    });

    // Listen for network error events
    window.addEventListener('auth:network-error', (event: CustomEvent) => {
      console.log('Network error event received:', event.detail);
      this.handleNetworkError(event.detail.error);
    });

    // Listen for rate limiting events
    window.addEventListener('auth:rate-limited', (event: CustomEvent) => {
      console.log('Rate limited event received:', event.detail);
      this.handleRateLimit(event.detail.error);
    });

    // Listen for timeout events
    window.addEventListener('auth:timeout-error', (event: CustomEvent) => {
      console.log('Timeout error event received:', event.detail);
      this.handleTimeoutError(event.detail.error);
    });
  }

  /**
   * Handle token expiration
   */
  private handleTokenExpiration(error: any): void {
    console.log('Handling token expiration...');
    
    // Clear authentication state
    authStateManager.clearAuthState();
    
    // Redirect to login page
    this.redirectToLogin('Your session has expired. Please log in again.');
  }

  /**
   * Handle access denied
   */
  private handleAccessDenied(error: any): void {
    console.log('Handling access denied...');
    
    // Show user-friendly message
    this.showNotification('Access denied. You do not have permission to perform this action.', 'error');
  }

  /**
   * Handle network errors
   */
  private handleNetworkError(error: any): void {
    console.log('Handling network error...');
    
    // Show user-friendly message
    this.showNotification('Network error. Please check your connection and try again.', 'error');
  }

  /**
   * Handle rate limiting
   */
  private handleRateLimit(error: any): void {
    console.log('Handling rate limit...');
    
    // Show user-friendly message
    this.showNotification('Too many requests. Please wait a moment and try again.', 'warning');
  }

  /**
   * Handle timeout errors
   */
  private handleTimeoutError(error: any): void {
    console.log('Handling timeout error...');
    
    // Show user-friendly message
    this.showNotification('Request timeout. Please try again.', 'error');
  }

  /**
   * Redirect to login page
   */
  private redirectToLogin(message?: string): void {
    if (typeof window === 'undefined') return;

    // Store the message in session storage for display on login page
    if (message) {
      sessionStorage.setItem('auth:redirect-message', message);
    }

    // Redirect to login page
    window.location.href = '/login';
  }

  /**
   * Show notification to user
   */
  private showNotification(message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info'): void {
    if (typeof window === 'undefined') return;

    // Dispatch custom event for notification system
    window.dispatchEvent(new CustomEvent('notification:show', {
      detail: { message, type }
    }));
  }

  /**
   * Add request interceptor
   */
  addRequestInterceptor(interceptor: any): number {
    return httpClient.addRequestInterceptor(interceptor);
  }

  /**
   * Add response interceptor
   */
  addResponseInterceptor(interceptor: any): number {
    return httpClient.addResponseInterceptor(interceptor);
  }

  /**
   * Add error interceptor
   */
  addErrorInterceptor(interceptor: any): number {
    return httpClient.addErrorInterceptor(interceptor);
  }

  /**
   * Remove request interceptor
   */
  removeRequestInterceptor(id: number): void {
    httpClient.removeRequestInterceptor(id);
  }

  /**
   * Remove response interceptor
   */
  removeResponseInterceptor(id: number): void {
    httpClient.removeResponseInterceptor(id);
  }

  /**
   * Remove error interceptor
   */
  removeErrorInterceptor(id: number): void {
    httpClient.removeErrorInterceptor(id);
  }

  /**
   * Clear all interceptors
   */
  clearInterceptors(): void {
    httpClient.clearInterceptors();
  }

  /**
   * Get current configuration
   */
  getConfig(): InterceptorConfig {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<InterceptorConfig>): void {
    this.config = { ...this.config, ...newConfig };
    
    // Update HTTP client configuration
    httpClient.updateConfig(this.config);
    
    // Update token refresh service configuration
    tokenRefreshService.updateConfig({
      baseURL: this.config.baseURL,
      refreshEndpoint: '/auth/refresh',
      maxRetries: this.config.retries,
      retryDelay: this.config.retryDelay
    });
    
    // Update auth state manager configuration
    authStateManager.updateConfig({
      refreshThreshold: 300,
      maxRefreshAttempts: this.config.retries,
      refreshRetryDelay: this.config.retryDelay
    });
  }

  /**
   * Get authentication state
   */
  getAuthState() {
    return authStateManager.getAuthState();
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return authStateManager.isAuthenticated();
  }

  /**
   * Get current token
   */
  getToken(): string | null {
    return authStateManager.getToken();
  }

  /**
   * Get current user
   */
  getUser(): any | null {
    return authStateManager.getUser();
  }

  /**
   * Set authentication state
   */
  setAuthState(tokenInfo: any, user: any): void {
    authStateManager.setAuthState(tokenInfo, user);
  }

  /**
   * Clear authentication state
   */
  clearAuthState(): void {
    authStateManager.clearAuthState();
  }

  /**
   * Add authentication state listener
   */
  addAuthStateListener(listener: (state: any) => void): () => void {
    return authStateManager.addListener(listener);
  }

  /**
   * Get HTTP client instance
   */
  getHttpClient() {
    return httpClient;
  }

  /**
   * Get interceptor statistics
   */
  getStats() {
    return {
      isInitialized: this.isInitialized,
      config: this.getConfig(),
      interceptorCounts: httpClient.getInterceptorCounts(),
      authState: this.getAuthState()
    };
  }

  /**
   * Reset interceptor manager
   */
  reset(): void {
    this.isInitialized = false;
    this.clearInterceptors();
    this.clearAuthState();
    console.log('InterceptorManager reset');
  }
}

// Export singleton instance
export const interceptorManager = new InterceptorManagerClass();
export default interceptorManager;
