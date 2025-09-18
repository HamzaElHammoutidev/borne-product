import { AuthState, TokenInfo, RefreshTokenResponse } from './types';
import userDataService from '../userDataService';

/**
 * Authentication State Manager
 * Manages authentication state, token lifecycle, and refresh logic
 */
class AuthStateManager {
  private state: AuthState = {
    isAuthenticated: false,
    token: null,
    refreshToken: null,
    tokenExpiry: null,
    user: null,
    isRefreshing: false,
    refreshPromise: null
  };

  private listeners: Set<(state: AuthState) => void> = new Set();
  private refreshThreshold = 300; // 5 minutes before expiry
  private maxRefreshAttempts = 3;
  private refreshRetryDelay = 1000;

  constructor() {
    this.initializeFromStorage();
  }

  /**
   * Initialize authentication state from storage
   */
  private initializeFromStorage(): void {
    const token = userDataService.getToken();
    const user = userDataService.getUser();
    
    if (token && user) {
      this.state = {
        ...this.state,
        isAuthenticated: true,
        token,
        user,
        tokenExpiry: this.extractTokenExpiry(token)
      };
    }
  }

  /**
   * Extract token expiry from JWT token
   */
  private extractTokenExpiry(token: string): number | null {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp ? payload.exp * 1000 : null; // Convert to milliseconds
    } catch (error) {
      console.error('Error parsing token expiry:', error);
      return null;
    }
  }

  /**
   * Check if token is expired or will expire soon
   */
  private isTokenExpiredOrExpiringSoon(token: string, threshold: number = this.refreshThreshold): boolean {
    const expiry = this.extractTokenExpiry(token);
    if (!expiry) return true;
    
    const now = Date.now();
    const timeUntilExpiry = expiry - now;
    
    return timeUntilExpiry <= (threshold * 1000);
  }

  /**
   * Set authentication state
   */
  setAuthState(tokenInfo: TokenInfo, user: any): void {
    const tokenExpiry = this.extractTokenExpiry(tokenInfo.token);
    
    this.state = {
      isAuthenticated: true,
      token: tokenInfo.token,
      refreshToken: tokenInfo.refreshToken || null,
      tokenExpiry,
      user,
      isRefreshing: false,
      refreshPromise: null
    };

    // Update userDataService
    userDataService.setUser(user, tokenInfo.token);
    
    this.notifyListeners();
  }

  /**
   * Clear authentication state
   */
  clearAuthState(): void {
    this.state = {
      isAuthenticated: false,
      token: null,
      refreshToken: null,
      tokenExpiry: null,
      user: null,
      isRefreshing: false,
      refreshPromise: null
    };

    // Clear userDataService
    userDataService.setUser(null);
    
    this.notifyListeners();
  }

  /**
   * Update token information
   */
  updateToken(tokenInfo: TokenInfo): void {
    const tokenExpiry = this.extractTokenExpiry(tokenInfo.token);
    
    this.state = {
      ...this.state,
      token: tokenInfo.token,
      refreshToken: tokenInfo.refreshToken || this.state.refreshToken,
      tokenExpiry,
      isRefreshing: false,
      refreshPromise: null
    };

    // Update token in userDataService
    if (this.state.user) {
      userDataService.setUser(this.state.user, tokenInfo.token);
    }
    
    this.notifyListeners();
  }

  /**
   * Get current authentication state
   */
  getAuthState(): AuthState {
    return { ...this.state };
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return this.state.isAuthenticated && !!this.state.token;
  }

  /**
   * Get current token
   */
  getToken(): string | null {
    return this.state.token;
  }

  /**
   * Get current user
   */
  getUser(): any | null {
    return this.state.user;
  }

  /**
   * Check if token needs refresh
   */
  needsTokenRefresh(): boolean {
    if (!this.state.token) return false;
    return this.isTokenExpiredOrExpiringSoon(this.state.token);
  }

  /**
   * Set refresh state
   */
  setRefreshing(isRefreshing: boolean, refreshPromise?: Promise<string>): void {
    this.state = {
      ...this.state,
      isRefreshing,
      refreshPromise: isRefreshing ? refreshPromise || null : null
    };
    
    this.notifyListeners();
  }

  /**
   * Get refresh promise if currently refreshing
   */
  getRefreshPromise(): Promise<string> | null {
    return this.state.refreshPromise;
  }

  /**
   * Handle successful token refresh
   */
  handleTokenRefreshSuccess(refreshResponse: RefreshTokenResponse): void {
    const tokenInfo: TokenInfo = {
      token: refreshResponse.token,
      refreshToken: refreshResponse.refreshToken,
      expiresIn: refreshResponse.expiresIn
    };
    
    this.updateToken(tokenInfo);
  }

  /**
   * Handle token refresh failure
   */
  handleTokenRefreshFailure(): void {
    this.clearAuthState();
  }

  /**
   * Add state change listener
   */
  addListener(listener: (state: AuthState) => void): () => void {
    this.listeners.add(listener);
    
    // Return unsubscribe function
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Notify all listeners of state changes
   */
  private notifyListeners(): void {
    this.listeners.forEach(listener => {
      try {
        listener(this.getAuthState());
      } catch (error) {
        console.error('Error in auth state listener:', error);
      }
    });
  }

  /**
   * Update configuration
   */
  updateConfig(config: {
    refreshThreshold?: number;
    maxRefreshAttempts?: number;
    refreshRetryDelay?: number;
  }): void {
    if (config.refreshThreshold !== undefined) {
      this.refreshThreshold = config.refreshThreshold;
    }
    if (config.maxRefreshAttempts !== undefined) {
      this.maxRefreshAttempts = config.maxRefreshAttempts;
    }
    if (config.refreshRetryDelay !== undefined) {
      this.refreshRetryDelay = config.refreshRetryDelay;
    }
  }

  /**
   * Get configuration
   */
  getConfig() {
    return {
      refreshThreshold: this.refreshThreshold,
      maxRefreshAttempts: this.maxRefreshAttempts,
      refreshRetryDelay: this.refreshRetryDelay
    };
  }

  /**
   * Validate current token
   */
  validateToken(): boolean {
    if (!this.state.token) return false;
    
    const expiry = this.extractTokenExpiry(this.state.token);
    if (!expiry) return false;
    
    return Date.now() < expiry;
  }

  /**
   * Get time until token expires (in seconds)
   */
  getTimeUntilExpiry(): number | null {
    if (!this.state.tokenExpiry) return null;
    
    const timeUntilExpiry = this.state.tokenExpiry - Date.now();
    return Math.max(0, Math.floor(timeUntilExpiry / 1000));
  }

  /**
   * Force token refresh check
   */
  forceTokenRefreshCheck(): boolean {
    return this.needsTokenRefresh();
  }
}

// Export singleton instance
export const authStateManager = new AuthStateManager();
export default authStateManager;
