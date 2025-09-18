import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { 
  authRequestInterceptor,
  authResponseInterceptor,
  authErrorInterceptor,
  requestLoggingInterceptor,
  responseLoggingInterceptor,
  errorLoggingInterceptor
} from '../httpInterceptors';
import authStateManager from '../authStateManager';
import tokenRefreshService from '../tokenRefreshService';

// Mock dependencies
vi.mock('../authStateManager');
vi.mock('../tokenRefreshService');

const mockAuthStateManager = vi.mocked(authStateManager);
const mockTokenRefreshService = vi.mocked(tokenRefreshService);

describe('HTTP Interceptors', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset console methods
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('authRequestInterceptor', () => {
    it('should skip token injection for auth endpoints', async () => {
      const config = {
        url: '/auth/login',
        method: 'POST',
        headers: {}
      };

      const result = await authRequestInterceptor(config);

      expect(result.headers.Authorization).toBeUndefined();
    });

    it('should inject token for authenticated requests', async () => {
      mockAuthStateManager.getAuthState.mockReturnValue({
        isAuthenticated: true,
        token: 'jwt-token-123',
        user: { id: 'user-123' },
        isRefreshing: false,
        refreshPromise: null
      } as any);

      mockAuthStateManager.needsTokenRefresh.mockReturnValue(false);

      const config = {
        url: '/users/profile',
        method: 'GET',
        headers: {}
      };

      const result = await authRequestInterceptor(config);

      expect(result.headers.Authorization).toBe('Bearer jwt-token-123');
    });

    it('should refresh token before request if needed', async () => {
      mockAuthStateManager.getAuthState.mockReturnValue({
        isAuthenticated: true,
        token: 'old-token',
        user: { id: 'user-123' },
        isRefreshing: false,
        refreshPromise: null
      } as any);

      mockAuthStateManager.needsTokenRefresh.mockReturnValue(true);
      mockTokenRefreshService.refreshToken.mockResolvedValue('new-token-123');

      const config = {
        url: '/users/profile',
        method: 'GET',
        headers: {}
      };

      const result = await authRequestInterceptor(config);

      expect(mockTokenRefreshService.refreshToken).toHaveBeenCalled();
      expect(result.headers.Authorization).toBe('Bearer new-token-123');
    });

    it('should continue with existing token if refresh fails', async () => {
      mockAuthStateManager.getAuthState.mockReturnValue({
        isAuthenticated: true,
        token: 'existing-token',
        user: { id: 'user-123' },
        isRefreshing: false,
        refreshPromise: null
      } as any);

      mockAuthStateManager.needsTokenRefresh.mockReturnValue(true);
      mockTokenRefreshService.refreshToken.mockRejectedValue(new Error('Refresh failed'));

      const config = {
        url: '/users/profile',
        method: 'GET',
        headers: {}
      };

      const result = await authRequestInterceptor(config);

      expect(result.headers.Authorization).toBe('Bearer existing-token');
    });
  });

  describe('authResponseInterceptor', () => {
    it('should log successful responses in development', async () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      const response = {
        data: { success: true },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {
          url: '/users/profile',
          method: 'GET',
          headers: {}
        }
      };

      await authResponseInterceptor(response);

      expect(console.log).toHaveBeenCalledWith(
        expect.stringContaining('✅ GET /users/profile - 200')
      );

      process.env.NODE_ENV = originalEnv;
    });

    it('should not log in production', async () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const response = {
        data: { success: true },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {
          url: '/users/profile',
          method: 'GET',
          headers: {}
        }
      };

      await authResponseInterceptor(response);

      expect(console.log).not.toHaveBeenCalled();

      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('authErrorInterceptor', () => {
    beforeEach(() => {
      // Mock window.dispatchEvent
      global.window = {
        dispatchEvent: vi.fn()
      } as any;
    });

    it('should handle 401 errors with token refresh', async () => {
      mockAuthStateManager.getAuthState.mockReturnValue({
        isAuthenticated: true,
        token: 'old-token',
        refreshToken: 'refresh-token-123',
        user: { id: 'user-123' },
        isRefreshing: false,
        refreshPromise: null
      } as any);

      mockTokenRefreshService.isCurrentlyRefreshing.mockReturnValue(false);
      mockTokenRefreshService.refreshToken.mockResolvedValue('new-token-123');

      // Mock fetch for retry request
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: new Headers({ 'Content-Type': 'application/json' }),
        json: () => Promise.resolve({ success: true, data: { user: 'test' } })
      });

      const error = {
        message: 'Unauthorized',
        status: 401,
        config: {
          url: '/users/profile',
          method: 'GET',
          headers: { Authorization: 'Bearer old-token' }
        }
      };

      const result = await authErrorInterceptor(error);

      expect(mockTokenRefreshService.refreshToken).toHaveBeenCalled();
      expect(global.fetch).toHaveBeenCalledWith(
        '/users/profile',
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': 'Bearer new-token-123'
          })
        })
      );
    });

    it('should clear auth state on refresh failure', async () => {
      mockAuthStateManager.getAuthState.mockReturnValue({
        isAuthenticated: true,
        token: 'old-token',
        refreshToken: 'refresh-token-123',
        user: { id: 'user-123' },
        isRefreshing: false,
        refreshPromise: null
      } as any);

      mockTokenRefreshService.isCurrentlyRefreshing.mockReturnValue(false);
      mockTokenRefreshService.refreshToken.mockRejectedValue(new Error('Refresh failed'));
      mockAuthStateManager.clearAuthState.mockImplementation(() => {});

      const error = {
        message: 'Unauthorized',
        status: 401,
        config: {
          url: '/users/profile',
          method: 'GET',
          headers: {}
        }
      };

      await authErrorInterceptor(error);

      expect(mockAuthStateManager.clearAuthState).toHaveBeenCalled();
      expect(global.window.dispatchEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'auth:token-expired'
        })
      );
    });

    it('should handle 403 errors', async () => {
      const error = {
        message: 'Forbidden',
        status: 403,
        config: {
          url: '/admin/users',
          method: 'GET',
          headers: {}
        }
      };

      await authErrorInterceptor(error);

      expect(console.warn).toHaveBeenCalledWith('Access forbidden - insufficient permissions');
      expect(global.window.dispatchEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'auth:access-denied'
        })
      );
    });

    it('should handle 429 rate limiting', async () => {
      const error = {
        message: 'Too Many Requests',
        status: 429,
        config: {
          url: '/api/data',
          method: 'GET',
          headers: {}
        }
      };

      await authErrorInterceptor(error);

      expect(console.warn).toHaveBeenCalledWith('Rate limit exceeded');
      expect(global.window.dispatchEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'auth:rate-limited'
        })
      );
    });

    it('should skip refresh for auth endpoints', async () => {
      const error = {
        message: 'Invalid credentials',
        status: 401,
        config: {
          url: '/auth/login',
          method: 'POST',
          headers: {}
        }
      };

      const result = await authErrorInterceptor(error);

      expect(mockTokenRefreshService.refreshToken).not.toHaveBeenCalled();
      expect(result).toBe(error);
    });
  });

  describe('Logging Interceptors', () => {
    it('should log requests in development', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      const config = {
        url: '/users/profile',
        method: 'GET',
        headers: { Authorization: 'Bearer token' },
        body: null
      };

      const result = requestLoggingInterceptor(config);

      expect(console.log).toHaveBeenCalledWith(
        expect.stringContaining('🚀 GET /users/profile'),
        expect.objectContaining({
          headers: config.headers,
          body: config.body
        })
      );

      expect(result).toBe(config);
      process.env.NODE_ENV = originalEnv;
    });

    it('should log responses in development', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      const response = {
        data: { user: 'test' },
        status: 200,
        statusText: 'OK',
        headers: { 'Content-Type': 'application/json' },
        config: {
          url: '/users/profile',
          method: 'GET',
          headers: {}
        }
      };

      const result = responseLoggingInterceptor(response);

      expect(console.log).toHaveBeenCalledWith(
        expect.stringContaining('📥 200 GET /users/profile'),
        expect.objectContaining({
          data: response.data,
          headers: response.headers
        })
      );

      expect(result).toBe(response);
      process.env.NODE_ENV = originalEnv;
    });

    it('should log errors in development', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      const error = {
        message: 'Not Found',
        status: 404,
        config: {
          url: '/users/999',
          method: 'GET',
          headers: {}
        }
      };

      const result = errorLoggingInterceptor(error);

      expect(console.error).toHaveBeenCalledWith(
        expect.stringContaining('💥 404 GET /users/999'),
        expect.objectContaining({
          message: error.message,
          response: error.response
        })
      );

      expect(result).toBe(error);
      process.env.NODE_ENV = originalEnv;
    });

    it('should not log in production', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const config = {
        url: '/users/profile',
        method: 'GET',
        headers: {},
        body: null
      };

      requestLoggingInterceptor(config);

      expect(console.log).not.toHaveBeenCalled();
      process.env.NODE_ENV = originalEnv;
    });
  });
});
