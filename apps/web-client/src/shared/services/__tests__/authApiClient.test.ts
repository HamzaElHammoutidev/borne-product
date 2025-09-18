import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AuthApiClient } from '../authApiClient';
import { LoginRequest, RegisterRequest } from '../../types/auth';

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Mock localStorage
const mockLocalStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage,
});

describe('AuthApiClient', () => {
  let authClient: AuthApiClient;

  beforeEach(() => {
    authClient = new AuthApiClient('http://localhost:3001/api', 5000, 2, 100);
    vi.clearAllMocks();
    
    // Reset fetch mock
    mockFetch.mockClear();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('Configuration', () => {
    it('should use default configuration', () => {
      const defaultClient = new AuthApiClient();
      const config = defaultClient.getConfig();
      
      expect(config.baseUrl).toBe('http://localhost:3001/api');
      expect(config.timeout).toBe(10000);
      expect(config.maxRetries).toBe(3);
      expect(config.retryDelay).toBe(1000);
    });

    it('should allow configuration updates', () => {
      authClient.updateConfig({
        timeout: 15000,
        maxRetries: 5
      });
      
      const config = authClient.getConfig();
      expect(config.timeout).toBe(15000);
      expect(config.maxRetries).toBe(5);
    });
  });

  describe('Login', () => {
    it('should successfully login with valid credentials', async () => {
      const mockResponse = {
        success: true,
        message: 'Login successful',
        data: {
          token: 'jwt-token-123',
          user: {
            id: 'user-123',
            email: 'test@example.com',
            name: 'Test User',
            role: 'user',
            businessId: 'business-123',
            createdAt: '2024-01-01T00:00:00Z'
          }
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ 'Content-Type': 'application/json' }),
        json: () => Promise.resolve(mockResponse)
      });

      const credentials: LoginRequest = {
        email: 'test@example.com',
        password: 'password123'
      };

      const result = await authClient.login(credentials);

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/auth/login',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }),
          body: JSON.stringify(credentials)
        })
      );

      expect(result).toEqual(mockResponse.data);
    });

    it('should handle login failure with invalid credentials', async () => {
      const mockErrorResponse = {
        success: false,
        message: 'Invalid credentials'
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        headers: new Headers({ 'Content-Type': 'application/json' }),
        json: () => Promise.resolve(mockErrorResponse)
      });

      const credentials: LoginRequest = {
        email: 'test@example.com',
        password: 'wrongpassword'
      };

      await expect(authClient.login(credentials)).rejects.toThrow('Invalid credentials');
    });

    it('should retry on network errors', async () => {
      const mockResponse = {
        success: true,
        message: 'Login successful',
        data: {
          token: 'jwt-token-123',
          user: {
            id: 'user-123',
            email: 'test@example.com',
            name: 'Test User',
            role: 'user'
          }
        }
      };

      // First call fails with network error, second succeeds
      mockFetch
        .mockRejectedValueOnce(new Error('Failed to fetch'))
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          headers: new Headers({ 'Content-Type': 'application/json' }),
          json: () => Promise.resolve(mockResponse)
        });

      const credentials: LoginRequest = {
        email: 'test@example.com',
        password: 'password123'
      };

      const result = await authClient.login(credentials);

      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(result).toEqual(mockResponse.data);
    });
  });

  describe('Register', () => {
    it('should successfully register a new user', async () => {
      const mockResponse = {
        success: true,
        message: 'Registration successful',
        data: {
          token: 'jwt-token-123',
          user: {
            id: 'user-123',
            email: 'newuser@example.com',
            name: 'New User',
            role: 'user',
            businessId: 'business-123',
            createdAt: '2024-01-01T00:00:00Z'
          }
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        headers: new Headers({ 'Content-Type': 'application/json' }),
        json: () => Promise.resolve(mockResponse)
      });

      const userData: RegisterRequest = {
        email: 'newuser@example.com',
        password: 'password123',
        name: 'New User',
        businessName: 'Test Business'
      };

      const result = await authClient.register(userData);

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/auth/register',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(userData)
        })
      );

      expect(result).toEqual(mockResponse.data);
    });

    it('should handle registration failure with existing email', async () => {
      const mockErrorResponse = {
        success: false,
        message: 'Email already exists'
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        headers: new Headers({ 'Content-Type': 'application/json' }),
        json: () => Promise.resolve(mockErrorResponse)
      });

      const userData: RegisterRequest = {
        email: 'existing@example.com',
        password: 'password123',
        name: 'Existing User'
      };

      await expect(authClient.register(userData)).rejects.toThrow('Email already exists');
    });
  });

  describe('Password Reset', () => {
    it('should successfully request password reset', async () => {
      const mockResponse = {
        success: true,
        message: 'Password reset email sent successfully'
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ 'Content-Type': 'application/json' }),
        json: () => Promise.resolve(mockResponse)
      });

      await authClient.requestPasswordReset({ email: 'test@example.com' });

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/auth/forgot-password',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ email: 'test@example.com' })
        })
      );
    });

    it('should successfully reset password with valid token', async () => {
      const mockResponse = {
        success: true,
        message: 'Password reset successfully'
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ 'Content-Type': 'application/json' }),
        json: () => Promise.resolve(mockResponse)
      });

      await authClient.resetPassword({
        token: 'reset-token-123',
        password: 'newpassword123'
      });

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/auth/reset-password',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({
            token: 'reset-token-123',
            password: 'newpassword123'
          })
        })
      );
    });
  });

  describe('Token Verification', () => {
    it('should successfully verify valid token', async () => {
      const mockResponse = {
        success: true,
        message: 'Token verified successfully',
        data: {
          user: {
            id: 'user-123',
            email: 'test@example.com',
            name: 'Test User',
            role: 'user',
            businessId: 'business-123',
            createdAt: '2024-01-01T00:00:00Z'
          }
        }
      };

      mockLocalStorage.getItem.mockReturnValue('jwt-token-123');

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ 'Content-Type': 'application/json' }),
        json: () => Promise.resolve(mockResponse)
      });

      const result = await authClient.verifyToken();

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/auth/verify',
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            'Authorization': 'Bearer jwt-token-123'
          })
        })
      );

      expect(result).toEqual(mockResponse.data);
    });

    it('should handle invalid token', async () => {
      const mockErrorResponse = {
        success: false,
        message: 'Token verification failed'
      };

      mockLocalStorage.getItem.mockReturnValue('invalid-token');

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        headers: new Headers({ 'Content-Type': 'application/json' }),
        json: () => Promise.resolve(mockErrorResponse)
      });

      await expect(authClient.verifyToken()).rejects.toThrow('Token verification failed');
    });
  });

  describe('Authentication Status', () => {
    it('should return true for authenticated user', async () => {
      const mockResponse = {
        success: true,
        message: 'Token verified successfully',
        data: {
          user: {
            id: 'user-123',
            email: 'test@example.com',
            name: 'Test User',
            role: 'user'
          }
        }
      };

      mockLocalStorage.getItem.mockReturnValue('valid-token');

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ 'Content-Type': 'application/json' }),
        json: () => Promise.resolve(mockResponse)
      });

      const isAuthenticated = await authClient.isAuthenticated();

      expect(isAuthenticated).toBe(true);
    });

    it('should return false for unauthenticated user', async () => {
      mockLocalStorage.getItem.mockReturnValue('invalid-token');

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        headers: new Headers({ 'Content-Type': 'application/json' }),
        json: () => Promise.resolve({
          success: false,
          message: 'Token verification failed'
        })
      });

      const isAuthenticated = await authClient.isAuthenticated();

      expect(isAuthenticated).toBe(false);
    });
  });

  describe('Health Check', () => {
    it('should successfully check service health', async () => {
      const mockResponse = {
        success: true,
        message: 'Auth service is healthy'
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ 'Content-Type': 'application/json' }),
        json: () => Promise.resolve(mockResponse)
      });

      const result = await authClient.checkHealth();

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/auth/health',
        expect.objectContaining({
          method: 'GET'
        })
      );

      expect(result).toEqual({ status: 'Auth service is healthy' });
    });
  });

  describe('Logout', () => {
    it('should clear authentication data on logout', async () => {
      await authClient.logout();

      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('authToken');
      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('user');
      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('auth_token');
    });
  });

  describe('Error Handling', () => {
    it('should handle timeout errors', async () => {
      mockFetch.mockImplementation(() => 
        new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Request timeout')), 100);
        })
      );

      const credentials: LoginRequest = {
        email: 'test@example.com',
        password: 'password123'
      };

      await expect(authClient.login(credentials)).rejects.toThrow();
    });

    it('should handle server errors with retry', async () => {
      const mockResponse = {
        success: true,
        message: 'Login successful',
        data: {
          token: 'jwt-token-123',
          user: {
            id: 'user-123',
            email: 'test@example.com',
            name: 'Test User',
            role: 'user'
          }
        }
      };

      // First call returns 500, second succeeds
      mockFetch
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          headers: new Headers({ 'Content-Type': 'application/json' }),
          json: () => Promise.resolve({ success: false, message: 'Internal server error' })
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          headers: new Headers({ 'Content-Type': 'application/json' }),
          json: () => Promise.resolve(mockResponse)
        });

      const credentials: LoginRequest = {
        email: 'test@example.com',
        password: 'password123'
      };

      const result = await authClient.login(credentials);

      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(result).toEqual(mockResponse.data);
    });
  });
});
