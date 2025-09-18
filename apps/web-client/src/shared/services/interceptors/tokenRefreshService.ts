import { RefreshTokenResponse, TokenInfo } from './types';
import authStateManager from './authStateManager';
import { tokenService } from '../tokenService';
import { errorService } from '../errorHandling/errorService';

/**
 * Token Refresh Service
 * Handles automatic token refresh with retry logic and error handling
 */
class TokenRefreshService {
  private baseURL: string;
  private refreshEndpoint: string;
  private maxRetries: number;
  private retryDelay: number;
  private isRefreshing: boolean = false;
  private refreshPromise: Promise<string> | null = null;

  constructor(
    baseURL: string = this.getDefaultBaseURL(),
    refreshEndpoint: string = '/auth/refresh',
    maxRetries: number = 3,
    retryDelay: number = 1000
  ) {
    this.baseURL = baseURL;
    this.refreshEndpoint = refreshEndpoint;
    this.maxRetries = maxRetries;
    this.retryDelay = retryDelay;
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
   * Refresh authentication token
   */
  async refreshToken(): Promise<string> {
    // Use the token service for refresh logic
    try {
      return await tokenService.refreshAccessToken();
    } catch (error) {
      // Handle refresh failure
      authStateManager.setUnauthenticated();
      
      const context = errorService.createErrorContext(
        '/auth/refresh',
        'POST'
      );
      await errorService.handleError(error, context);
      
      throw error;
    }
  }

  /**
   * Legacy refresh method for backward compatibility
   */
  async refreshTokenLegacy(): Promise<string> {
    // If already refreshing, return the existing promise
    if (this.isRefreshing && this.refreshPromise) {
      return this.refreshPromise;
    }

    // Check if we have a refresh token
    const authState = authStateManager.getAuthState();
    if (!authState.refreshToken) {
      throw new Error('No refresh token available');
    }

    this.isRefreshing = true;
    this.refreshPromise = this.performTokenRefresh(authState.refreshToken);

    try {
      const newToken = await this.refreshPromise;
      return newToken;
    } finally {
      this.isRefreshing = false;
      this.refreshPromise = null;
    }
  }

  /**
   * Perform the actual token refresh request
   */
  private async performTokenRefresh(refreshToken: string): Promise<string> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        console.log(`Token refresh attempt ${attempt}/${this.maxRetries}`);
        
        const response = await fetch(`${this.baseURL}${this.refreshEndpoint}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${refreshToken}`
          },
          body: JSON.stringify({
            refreshToken
          })
        });

        if (!response.ok) {
          const errorData = await this.parseErrorResponse(response);
          throw new Error(errorData.message || `Token refresh failed: ${response.status}`);
        }

        const refreshResponse: RefreshTokenResponse = await this.parseSuccessResponse(response);
        
        // Update auth state with new token
        const tokenInfo: TokenInfo = {
          token: refreshResponse.token,
          refreshToken: refreshResponse.refreshToken,
          expiresIn: refreshResponse.expiresIn
        };

        authStateManager.handleTokenRefreshSuccess(refreshResponse);
        
        console.log('Token refresh successful');
        return refreshResponse.token;

      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        console.error(`Token refresh attempt ${attempt} failed:`, lastError.message);

        // If this is the last attempt, don't wait
        if (attempt === this.maxRetries) {
          break;
        }

        // Wait before retrying with exponential backoff
        const delay = this.retryDelay * Math.pow(2, attempt - 1);
        await this.delay(delay);
      }
    }

    // All attempts failed
    console.error('Token refresh failed after all attempts');
    authStateManager.handleTokenRefreshFailure();
    throw lastError || new Error('Token refresh failed');
  }

  /**
   * Parse successful response
   */
  private async parseSuccessResponse(response: Response): Promise<RefreshTokenResponse> {
    const contentType = response.headers.get('Content-Type') || '';
    
    if (!contentType.includes('application/json')) {
      throw new Error('Invalid response format: expected JSON');
    }

    const data = await response.json();
    
    // Handle Java backend response format
    if (data.success !== undefined) {
      if (!data.success) {
        throw new Error(data.message || 'Token refresh failed');
      }
      return data.data;
    }

    // Handle direct response format
    if (!data.token) {
      throw new Error('Invalid response: missing token');
    }

    return data;
  }

  /**
   * Parse error response
   */
  private async parseErrorResponse(response: Response): Promise<{ message: string; status: number }> {
    try {
      const contentType = response.headers.get('Content-Type') || '';
      
      if (contentType.includes('application/json')) {
        const errorData = await response.json();
        return {
          message: errorData.message || errorData.error || `HTTP ${response.status}`,
          status: response.status
        };
      }
      
      return {
        message: `HTTP ${response.status}: ${response.statusText}`,
        status: response.status
      };
    } catch {
      return {
        message: `HTTP ${response.status}: ${response.statusText}`,
        status: response.status
      };
    }
  }

  /**
   * Delay execution
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Check if currently refreshing
   */
  isCurrentlyRefreshing(): boolean {
    return this.isRefreshing;
  }

  /**
   * Get current refresh promise
   */
  getCurrentRefreshPromise(): Promise<string> | null {
    return this.refreshPromise;
  }

  /**
   * Update configuration
   */
  updateConfig(config: {
    baseURL?: string;
    refreshEndpoint?: string;
    maxRetries?: number;
    retryDelay?: number;
  }): void {
    if (config.baseURL !== undefined) {
      this.baseURL = config.baseURL;
    }
    if (config.refreshEndpoint !== undefined) {
      this.refreshEndpoint = config.refreshEndpoint;
    }
    if (config.maxRetries !== undefined) {
      this.maxRetries = config.maxRetries;
    }
    if (config.retryDelay !== undefined) {
      this.retryDelay = config.retryDelay;
    }
  }

  /**
   * Get current configuration
   */
  getConfig() {
    return {
      baseURL: this.baseURL,
      refreshEndpoint: this.refreshEndpoint,
      maxRetries: this.maxRetries,
      retryDelay: this.retryDelay
    };
  }

  /**
   * Force refresh token (for testing or manual refresh)
   */
  async forceRefresh(): Promise<string> {
    // Reset refreshing state to allow new refresh
    this.isRefreshing = false;
    this.refreshPromise = null;
    
    return this.refreshToken();
  }

  /**
   * Cancel current refresh operation
   */
  cancelRefresh(): void {
    this.isRefreshing = false;
    this.refreshPromise = null;
  }
}

// Export singleton instance
export const tokenRefreshService = new TokenRefreshService();
export default tokenRefreshService;
