import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { tokenService } from '../tokenService';

// Mock localStorage and sessionStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};

const sessionStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

Object.defineProperty(window, 'sessionStorage', {
  value: sessionStorageMock,
});

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('Token Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
    sessionStorageMock.getItem.mockReturnValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Token Storage', () => {
    it('should store tokens in localStorage when rememberMe is true', () => {
      const userData = { id: 'user-123', email: 'test@example.com', name: 'Test User' };
      const accessToken = 'mock-access-token';
      const refreshToken = 'mock-refresh-token';

      tokenService.storeTokens(accessToken, refreshToken, userData, true);

      expect(localStorageMock.setItem).toHaveBeenCalledWith('auth_token', accessToken);
      expect(localStorageMock.setItem).toHaveBeenCalledWith('refresh_token', refreshToken);
      expect(localStorageMock.setItem).toHaveBeenCalledWith('user_data', JSON.stringify(userData));
      expect(localStorageMock.setItem).toHaveBeenCalledWith('remember_me', 'true');
    });

    it('should store tokens in sessionStorage when rememberMe is false', () => {
      const userData = { id: 'user-123', email: 'test@example.com', name: 'Test User' };
      const accessToken = 'mock-access-token';

      tokenService.storeTokens(accessToken, null, userData, false);

      expect(sessionStorageMock.setItem).toHaveBeenCalledWith('auth_token', accessToken);
      expect(sessionStorageMock.setItem).toHaveBeenCalledWith('user_data', JSON.stringify(userData));
      expect(sessionStorageMock.setItem).toHaveBeenCalledWith('remember_me', 'false');
    });

    it('should clear other storage when switching storage types', () => {
      const userData = { id: 'user-123', email: 'test@example.com', name: 'Test User' };
      const accessToken = 'mock-access-token';

      // Store in localStorage
      tokenService.storeTokens(accessToken, null, userData, true);
      
      // Switch to sessionStorage
      tokenService.storeTokens(accessToken, null, userData, false);

      expect(sessionStorageMock.removeItem).toHaveBeenCalledWith('auth_token');
      expect(sessionStorageMock.removeItem).toHaveBeenCalledWith('refresh_token');
      expect(sessionStorageMock.removeItem).toHaveBeenCalledWith('user_data');
      expect(sessionStorageMock.removeItem).toHaveBeenCalledWith('remember_me');
    });
  });

  describe('Token Retrieval', () => {
    it('should retrieve access token from localStorage first', () => {
      localStorageMock.getItem.mockReturnValue('local-token');
      sessionStorageMock.getItem.mockReturnValue('session-token');

      const token = tokenService.getAccessToken();

      expect(token).toBe('local-token');
      expect(localStorageMock.getItem).toHaveBeenCalledWith('auth_token');
    });

    it('should fallback to sessionStorage when localStorage is empty', () => {
      localStorageMock.getItem.mockReturnValue(null);
      sessionStorageMock.getItem.mockReturnValue('session-token');

      const token = tokenService.getAccessToken();

      expect(token).toBe('session-token');
      expect(sessionStorageMock.getItem).toHaveBeenCalledWith('auth_token');
    });

    it('should retrieve user data correctly', () => {
      const userData = { id: 'user-123', email: 'test@example.com', name: 'Test User' };
      localStorageMock.getItem.mockReturnValue(JSON.stringify(userData));

      const retrievedUserData = tokenService.getUserData();

      expect(retrievedUserData).toEqual(userData);
    });

    it('should handle invalid JSON in user data', () => {
      localStorageMock.getItem.mockReturnValue('invalid-json');

      const retrievedUserData = tokenService.getUserData();

      expect(retrievedUserData).toBeNull();
    });
  });

  describe('Token Validation', () => {
    it('should validate JWT token format', () => {
      const validToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
      const invalidToken = 'invalid-token';

      expect(tokenService.validateTokenFormat(validToken)).toBe(true);
      expect(tokenService.validateTokenFormat(invalidToken)).toBe(false);
    });

    it('should detect expired tokens', () => {
      // Create a token with expiry in the past
      const expiredPayload = {
        sub: 'user-123',
        exp: Math.floor(Date.now() / 1000) - 3600, // 1 hour ago
        iat: Math.floor(Date.now() / 1000) - 7200  // 2 hours ago
      };
      
      const expiredToken = 'header.' + btoa(JSON.stringify(expiredPayload)) + '.signature';

      expect(tokenService.isTokenExpired(expiredToken)).toBe(true);
    });

    it('should detect valid tokens', () => {
      // Create a token with expiry in the future
      const validPayload = {
        sub: 'user-123',
        exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour from now
        iat: Math.floor(Date.now() / 1000) - 3600  // 1 hour ago
      };
      
      const validToken = 'header.' + btoa(JSON.stringify(validPayload)) + '.signature';

      expect(tokenService.isTokenExpired(validToken)).toBe(false);
    });

    it('should detect tokens that need refresh', () => {
      // Create a token that expires in 4 minutes (within 5-minute threshold)
      const payload = {
        sub: 'user-123',
        exp: Math.floor(Date.now() / 1000) + 240, // 4 minutes from now
        iat: Math.floor(Date.now() / 1000) - 3600  // 1 hour ago
      };
      
      const token = 'header.' + btoa(JSON.stringify(payload)) + '.signature';

      expect(tokenService.needsRefresh(token)).toBe(true);
    });
  });

  describe('Token Refresh', () => {
    it('should refresh token successfully', async () => {
      const refreshToken = 'mock-refresh-token';
      const newAccessToken = 'new-access-token';
      const newRefreshToken = 'new-refresh-token';
      const userData = { id: 'user-123', email: 'test@example.com', name: 'Test User' };

      // Mock successful refresh response
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          success: true,
          data: {
            accessToken: newAccessToken,
            refreshToken: newRefreshToken
          }
        })
      });

      // Mock getRefreshToken and getUserData
      vi.spyOn(tokenService, 'getRefreshToken').mockReturnValue(refreshToken);
      vi.spyOn(tokenService, 'getUserData').mockReturnValue(userData);
      vi.spyOn(tokenService, 'isRememberMe').mockReturnValue(true);

      const result = await tokenService.refreshAccessToken();

      expect(result).toBe(newAccessToken);
      expect(mockFetch).toHaveBeenCalledWith('/api/auth/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken })
      });
    });

    it('should handle refresh token failure', async () => {
      const refreshToken = 'invalid-refresh-token';

      // Mock failed refresh response
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: () => Promise.resolve({
          success: false,
          message: 'Invalid refresh token'
        })
      });

      vi.spyOn(tokenService, 'getRefreshToken').mockReturnValue(refreshToken);
      vi.spyOn(tokenService, 'clearAllTokens').mockImplementation(() => {});

      await expect(tokenService.refreshAccessToken()).rejects.toThrow('Token refresh failed: 401');
    });

    it('should prevent multiple simultaneous refresh attempts', async () => {
      const refreshToken = 'mock-refresh-token';
      const newAccessToken = 'new-access-token';

      // Mock slow refresh response
      mockFetch.mockImplementationOnce(() => 
        new Promise(resolve => setTimeout(() => resolve({
          ok: true,
          json: () => Promise.resolve({
            success: true,
            data: { accessToken: newAccessToken }
          })
        }), 1000))
      );

      vi.spyOn(tokenService, 'getRefreshToken').mockReturnValue(refreshToken);
      vi.spyOn(tokenService, 'getUserData').mockReturnValue({});
      vi.spyOn(tokenService, 'isRememberMe').mockReturnValue(true);

      // Start multiple refresh attempts
      const promise1 = tokenService.refreshAccessToken();
      const promise2 = tokenService.refreshAccessToken();
      const promise3 = tokenService.refreshAccessToken();

      const results = await Promise.all([promise1, promise2, promise3]);

      // All should return the same token
      expect(results).toEqual([newAccessToken, newAccessToken, newAccessToken]);
      
      // But fetch should only be called once
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });
  });

  describe('Token Information', () => {
    it('should provide comprehensive token information', () => {
      const payload = {
        sub: 'user-123',
        role: 'admin',
        businessId: 'business-456',
        exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour from now
        iat: Math.floor(Date.now() / 1000) - 3600  // 1 hour ago
      };
      
      const token = 'header.' + btoa(JSON.stringify(payload)) + '.signature';
      
      vi.spyOn(tokenService, 'getAccessToken').mockReturnValue(token);

      const tokenInfo = tokenService.getTokenInfo();

      expect(tokenInfo.isValid).toBe(true);
      expect(tokenInfo.isExpired).toBe(false);
      expect(tokenInfo.needsRefresh).toBe(false);
      expect(tokenInfo.userId).toBe('user-123');
      expect(tokenInfo.userRole).toBe('admin');
      expect(tokenInfo.businessId).toBe('business-456');
      expect(tokenInfo.expiresAt).toBeInstanceOf(Date);
      expect(tokenInfo.timeUntilExpiry).toBeGreaterThan(0);
    });

    it('should handle invalid tokens', () => {
      vi.spyOn(tokenService, 'getAccessToken').mockReturnValue('invalid-token');

      const tokenInfo = tokenService.getTokenInfo();

      expect(tokenInfo.isValid).toBe(false);
      expect(tokenInfo.isExpired).toBe(true);
      expect(tokenInfo.needsRefresh).toBe(false);
      expect(tokenInfo.expiresAt).toBeNull();
      expect(tokenInfo.timeUntilExpiry).toBeNull();
    });
  });

  describe('Storage Management', () => {
    it('should clear all tokens from both storages', () => {
      tokenService.clearAllTokens();

      expect(localStorageMock.removeItem).toHaveBeenCalledWith('auth_token');
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('refresh_token');
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('token_expiry');
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('user_data');
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('remember_me');

      expect(sessionStorageMock.removeItem).toHaveBeenCalledWith('auth_token');
      expect(sessionStorageMock.removeItem).toHaveBeenCalledWith('refresh_token');
      expect(sessionStorageMock.removeItem).toHaveBeenCalledWith('token_expiry');
      expect(sessionStorageMock.removeItem).toHaveBeenCalledWith('user_data');
      expect(sessionStorageMock.removeItem).toHaveBeenCalledWith('remember_me');
    });

    it('should detect storage type being used', () => {
      localStorageMock.getItem.mockReturnValue('local-token');
      sessionStorageMock.getItem.mockReturnValue(null);

      const storageType = tokenService.getStorageType();

      expect(storageType).toBe('localStorage');
    });

    it('should migrate tokens between storage types', () => {
      const token = 'test-token';
      const userData = { id: 'user-123' };
      const rememberMe = 'true';

      localStorageMock.getItem.mockImplementation((key) => {
        if (key === 'auth_token') return token;
        if (key === 'user_data') return JSON.stringify(userData);
        if (key === 'remember_me') return rememberMe;
        return null;
      });

      tokenService.migrateStorage(localStorage, sessionStorage);

      expect(sessionStorageMock.setItem).toHaveBeenCalledWith('auth_token', token);
      expect(sessionStorageMock.setItem).toHaveBeenCalledWith('user_data', JSON.stringify(userData));
      expect(sessionStorageMock.setItem).toHaveBeenCalledWith('remember_me', rememberMe);
    });
  });

  describe('Error Handling', () => {
    it('should handle storage errors gracefully', () => {
      localStorageMock.setItem.mockImplementation(() => {
        throw new Error('Storage quota exceeded');
      });

      const userData = { id: 'user-123' };
      const accessToken = 'mock-token';

      // Should not throw
      expect(() => {
        tokenService.storeTokens(accessToken, null, userData, true);
      }).not.toThrow();
    });

    it('should handle JSON parsing errors', () => {
      localStorageMock.getItem.mockReturnValue('invalid-json');

      const userData = tokenService.getUserData();

      expect(userData).toBeNull();
    });

    it('should handle missing refresh token', async () => {
      vi.spyOn(tokenService, 'getRefreshToken').mockReturnValue(null);

      await expect(tokenService.refreshAccessToken()).rejects.toThrow('No refresh token available');
    });
  });
});
