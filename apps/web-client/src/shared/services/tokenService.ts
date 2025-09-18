import { errorService } from './errorHandling/errorService';
import { ErrorCode } from './errorHandling/types';

/**
 * JWT Token Service
 * Provides secure token storage, validation, and refresh functionality
 */
class TokenService {
  private readonly TOKEN_KEY = 'auth_token';
  private readonly REFRESH_TOKEN_KEY = 'refresh_token';
  private readonly TOKEN_EXPIRY_KEY = 'token_expiry';
  private readonly USER_DATA_KEY = 'user_data';
  private readonly REMEMBER_ME_KEY = 'remember_me';

  // Token refresh configuration
  private readonly REFRESH_THRESHOLD = 5 * 60 * 1000; // 5 minutes before expiry
  private readonly MAX_REFRESH_ATTEMPTS = 3;
  private refreshAttempts = 0;
  private refreshPromise: Promise<string> | null = null;

  /**
   * Store authentication tokens and user data
   */
  storeTokens(
    accessToken: string,
    refreshToken: string | null = null,
    userData: any,
    rememberMe: boolean = false
  ): void {
    try {
      const storage = rememberMe ? localStorage : sessionStorage;
      
      // Store tokens
      storage.setItem(this.TOKEN_KEY, accessToken);
      if (refreshToken) {
        storage.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
      }
      
      // Store user data
      storage.setItem(this.USER_DATA_KEY, JSON.stringify(userData));
      storage.setItem(this.REMEMBER_ME_KEY, rememberMe.toString());
      
      // Calculate and store token expiry
      const expiry = this.getTokenExpiry(accessToken);
      if (expiry) {
        storage.setItem(this.TOKEN_EXPIRY_KEY, expiry.toString());
      }

      // Clear the other storage to prevent conflicts
      const otherStorage = rememberMe ? sessionStorage : localStorage;
      this.clearStorage(otherStorage);
      
    } catch (error) {
      console.error('Failed to store tokens:', error);
      const context = errorService.createErrorContext(
        '/token/storage',
        'POST'
      );
      errorService.handleError(error, context);
    }
  }

  /**
   * Retrieve access token
   */
  getAccessToken(): string | null {
    try {
      // Try localStorage first (remember me)
      let token = localStorage.getItem(this.TOKEN_KEY);
      if (token) {
        return token;
      }
      
      // Fallback to sessionStorage
      token = sessionStorage.getItem(this.TOKEN_KEY);
      return token;
    } catch (error) {
      console.error('Failed to retrieve access token:', error);
      return null;
    }
  }

  /**
   * Retrieve refresh token
   */
  getRefreshToken(): string | null {
    try {
      // Try localStorage first (remember me)
      let refreshToken = localStorage.getItem(this.REFRESH_TOKEN_KEY);
      if (refreshToken) {
        return refreshToken;
      }
      
      // Fallback to sessionStorage
      refreshToken = sessionStorage.getItem(this.REFRESH_TOKEN_KEY);
      return refreshToken;
    } catch (error) {
      console.error('Failed to retrieve refresh token:', error);
      return null;
    }
  }

  /**
   * Retrieve user data
   */
  getUserData(): any | null {
    try {
      // Try localStorage first (remember me)
      let userData = localStorage.getItem(this.USER_DATA_KEY);
      if (userData) {
        return JSON.parse(userData);
      }
      
      // Fallback to sessionStorage
      userData = sessionStorage.getItem(this.USER_DATA_KEY);
      if (userData) {
        return JSON.parse(userData);
      }
      
      return null;
    } catch (error) {
      console.error('Failed to retrieve user data:', error);
      return null;
    }
  }

  /**
   * Check if remember me is enabled
   */
  isRememberMe(): boolean {
    try {
      const rememberMe = localStorage.getItem(this.REMEMBER_ME_KEY) || 
                        sessionStorage.getItem(this.REMEMBER_ME_KEY);
      return rememberMe === 'true';
    } catch (error) {
      console.error('Failed to check remember me status:', error);
      return false;
    }
  }

  /**
   * Check if token is expired
   */
  isTokenExpired(token?: string): boolean {
    try {
      const tokenToCheck = token || this.getAccessToken();
      if (!tokenToCheck) {
        return true;
      }

      const expiry = this.getTokenExpiry(tokenToCheck);
      if (!expiry) {
        return true;
      }

      return Date.now() >= expiry;
    } catch (error) {
      console.error('Failed to check token expiry:', error);
      return true;
    }
  }

  /**
   * Check if token needs refresh (within threshold)
   */
  needsRefresh(token?: string): boolean {
    try {
      const tokenToCheck = token || this.getAccessToken();
      if (!tokenToCheck) {
        return false;
      }

      const expiry = this.getTokenExpiry(tokenToCheck);
      if (!expiry) {
        return false;
      }

      const timeUntilExpiry = expiry - Date.now();
      return timeUntilExpiry <= this.REFRESH_THRESHOLD;
    } catch (error) {
      console.error('Failed to check if token needs refresh:', error);
      return false;
    }
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshAccessToken(): Promise<string> {
    // Prevent multiple simultaneous refresh attempts
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = this.performTokenRefresh();
    
    try {
      const newToken = await this.refreshPromise;
      return newToken;
    } finally {
      this.refreshPromise = null;
    }
  }

  /**
   * Perform the actual token refresh
   */
  private async performTokenRefresh(): Promise<string> {
    try {
      const refreshToken = this.getRefreshToken();
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      // Check if we've exceeded max refresh attempts
      if (this.refreshAttempts >= this.MAX_REFRESH_ATTEMPTS) {
        throw new Error('Maximum refresh attempts exceeded');
      }

      this.refreshAttempts++;

      // Make refresh request
      const response = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken })
      });

      if (!response.ok) {
        throw new Error(`Token refresh failed: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.success || !data.data?.accessToken) {
        throw new Error('Invalid refresh response');
      }

      // Store new tokens
      const userData = this.getUserData();
      const rememberMe = this.isRememberMe();
      
      this.storeTokens(
        data.data.accessToken,
        data.data.refreshToken,
        userData,
        rememberMe
      );

      // Reset refresh attempts on success
      this.refreshAttempts = 0;

      return data.data.accessToken;

    } catch (error) {
      console.error('Token refresh failed:', error);
      
      // Clear tokens on refresh failure
      this.clearAllTokens();
      
      // Dispatch token refresh failed event
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('auth:refresh-failed', {
          detail: { error }
        }));
      }

      throw error;
    }
  }

  /**
   * Clear all stored tokens and user data
   */
  clearAllTokens(): void {
    try {
      this.clearStorage(localStorage);
      this.clearStorage(sessionStorage);
      this.refreshAttempts = 0;
    } catch (error) {
      console.error('Failed to clear tokens:', error);
    }
  }

  /**
   * Clear storage for a specific storage object
   */
  private clearStorage(storage: Storage): void {
    try {
      storage.removeItem(this.TOKEN_KEY);
      storage.removeItem(this.REFRESH_TOKEN_KEY);
      storage.removeItem(this.TOKEN_EXPIRY_KEY);
      storage.removeItem(this.USER_DATA_KEY);
      storage.removeItem(this.REMEMBER_ME_KEY);
    } catch (error) {
      console.error('Failed to clear storage:', error);
    }
  }

  /**
   * Extract token expiry from JWT
   */
  private getTokenExpiry(token: string): number | null {
    try {
      const payload = this.decodeJWTPayload(token);
      if (payload && payload.exp) {
        return payload.exp * 1000; // Convert to milliseconds
      }
      return null;
    } catch (error) {
      console.error('Failed to extract token expiry:', error);
      return null;
    }
  }

  /**
   * Decode JWT payload
   */
  private decodeJWTPayload(token: string): any | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        throw new Error('Invalid JWT format');
      }

      const payload = parts[1];
      const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
      return JSON.parse(decoded);
    } catch (error) {
      console.error('Failed to decode JWT payload:', error);
      return null;
    }
  }

  /**
   * Get token information
   */
  getTokenInfo(): {
    isValid: boolean;
    isExpired: boolean;
    needsRefresh: boolean;
    expiresAt: Date | null;
    timeUntilExpiry: number | null;
    userId?: string;
    userRole?: string;
    businessId?: string;
  } {
    try {
      const token = this.getAccessToken();
      if (!token) {
        return {
          isValid: false,
          isExpired: true,
          needsRefresh: false,
          expiresAt: null,
          timeUntilExpiry: null
        };
      }

      const payload = this.decodeJWTPayload(token);
      const expiry = this.getTokenExpiry(token);
      
      const isExpired = this.isTokenExpired(token);
      const needsRefresh = this.needsRefresh(token);

      return {
        isValid: !!payload,
        isExpired,
        needsRefresh,
        expiresAt: expiry ? new Date(expiry) : null,
        timeUntilExpiry: expiry ? expiry - Date.now() : null,
        userId: payload?.sub || payload?.userId,
        userRole: payload?.role,
        businessId: payload?.businessId
      };
    } catch (error) {
      console.error('Failed to get token info:', error);
      return {
        isValid: false,
        isExpired: true,
        needsRefresh: false,
        expiresAt: null,
        timeUntilExpiry: null
      };
    }
  }

  /**
   * Validate token format and structure
   */
  validateTokenFormat(token: string): boolean {
    try {
      if (!token || typeof token !== 'string') {
        return false;
      }

      const parts = token.split('.');
      if (parts.length !== 3) {
        return false;
      }

      // Try to decode the payload
      const payload = this.decodeJWTPayload(token);
      return !!payload;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get storage type being used
   */
  getStorageType(): 'localStorage' | 'sessionStorage' | null {
    try {
      if (localStorage.getItem(this.TOKEN_KEY)) {
        return 'localStorage';
      }
      if (sessionStorage.getItem(this.TOKEN_KEY)) {
        return 'sessionStorage';
      }
      return null;
    } catch (error) {
      console.error('Failed to get storage type:', error);
      return null;
    }
  }

  /**
   * Migrate tokens between storage types
   */
  migrateStorage(fromStorage: Storage, toStorage: Storage): void {
    try {
      const token = fromStorage.getItem(this.TOKEN_KEY);
      const refreshToken = fromStorage.getItem(this.REFRESH_TOKEN_KEY);
      const userData = fromStorage.getItem(this.USER_DATA_KEY);
      const rememberMe = fromStorage.getItem(this.REMEMBER_ME_KEY);
      const expiry = fromStorage.getItem(this.TOKEN_EXPIRY_KEY);

      if (token) {
        toStorage.setItem(this.TOKEN_KEY, token);
        if (refreshToken) toStorage.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
        if (userData) toStorage.setItem(this.USER_DATA_KEY, userData);
        if (rememberMe) toStorage.setItem(this.REMEMBER_ME_KEY, rememberMe);
        if (expiry) toStorage.setItem(this.TOKEN_EXPIRY_KEY, expiry);

        // Clear from source storage
        this.clearStorage(fromStorage);
      }
    } catch (error) {
      console.error('Failed to migrate storage:', error);
    }
  }
}

// Export singleton instance
export const tokenService = new TokenService();
export default tokenService;
