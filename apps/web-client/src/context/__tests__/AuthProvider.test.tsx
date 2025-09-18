import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import userEvent from '@testing-library/user-event';

import { AuthProvider, useAuth } from '../AuthProvider';
import { authService } from '@/shared/services/authService';
import { tokenService } from '@/shared/services/tokenService';
import { userDataService } from '@/shared/services/userDataService';
import { errorService } from '@/shared/services/errorHandling/errorService';

// Mock dependencies
vi.mock('@/shared/services/authService', () => ({
  default: {
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    getProfile: vi.fn(),
  }
}));

vi.mock('@/shared/services/tokenService', () => ({
  tokenService: {
    getTokenInfo: vi.fn(),
    clearAllTokens: vi.fn(),
    refreshAccessToken: vi.fn(),
  }
}));

vi.mock('@/shared/services/userDataService', () => ({
  default: {
    initialize: vi.fn(),
    getUser: vi.fn(),
    getToken: vi.fn(),
    logout: vi.fn(),
    setUser: vi.fn(),
  }
}));

vi.mock('@/shared/services/errorHandling/errorService', () => ({
  errorService: {
    createErrorContext: vi.fn(),
    handleError: vi.fn(),
  }
}));

vi.mock('@/shared/services/interceptors/setup', () => ({
  setupInterceptors: vi.fn(),
}));

const mockAuthService = vi.mocked(authService);
const mockTokenService = vi.mocked(tokenService);
const mockUserDataService = vi.mocked(userDataService);
const mockErrorService = vi.mocked(errorService);

// Test component that uses the auth context
const TestComponent: React.FC = () => {
  const auth = useAuth();

  return (
    <div>
      <div data-testid="user-email">{auth.user?.email || 'No user'}</div>
      <div data-testid="is-authenticated">{auth.isAuthenticated ? 'true' : 'false'}</div>
      <div data-testid="is-loading">{auth.isLoading ? 'true' : 'false'}</div>
      <button 
        data-testid="login-btn" 
        onClick={() => auth.login({ email: 'test@example.com', password: 'password123' })}
      >
        Login
      </button>
      <button 
        data-testid="register-btn" 
        onClick={() => auth.register({ 
          email: 'new@example.com', 
          password: 'password123', 
          name: 'New User',
          enterpriseId: 'enterprise-123'
        })}
      >
        Register
      </button>
      <button data-testid="logout-btn" onClick={() => auth.logout()}>
        Logout
      </button>
      <button data-testid="refresh-btn" onClick={() => auth.refreshToken()}>
        Refresh Token
      </button>
      <button data-testid="check-status-btn" onClick={() => auth.checkTokenStatus()}>
        Check Status
      </button>
    </div>
  );
};

describe('AuthProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Default mock implementations
    vi.mocked(mockUserDataService.initialize).mockResolvedValue(undefined);
    vi.mocked(mockUserDataService.getUser).mockReturnValue(null);
    vi.mocked(mockUserDataService.getToken).mockReturnValue(null);
    vi.mocked(mockUserDataService.logout).mockImplementation(() => {});
    vi.mocked(mockUserDataService.setUser).mockImplementation(() => {});
    
    vi.mocked(mockTokenService.getTokenInfo).mockReturnValue({
      isValid: false,
      isExpired: true,
      needsRefresh: false,
      expiresAt: null,
      timeUntilExpiry: null
    });
    vi.mocked(mockTokenService.clearAllTokens).mockImplementation(() => {});
    vi.mocked(mockTokenService.refreshAccessToken).mockResolvedValue('new-token');
    
    vi.mocked(mockErrorService.createErrorContext).mockReturnValue({
      endpoint: '/auth/login',
      method: 'POST',
      timestamp: new Date().toISOString()
    });
    vi.mocked(mockErrorService.handleError).mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should initialize with no user when no tokens exist', async () => {
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('is-loading')).toHaveTextContent('false');
    });

    expect(screen.getByTestId('user-email')).toHaveTextContent('No user');
    expect(screen.getByTestId('is-authenticated')).toHaveTextContent('false');
  });

  it('should initialize with user when valid tokens exist', async () => {
    const mockUser = {
      id: 'user-123',
      email: 'test@example.com',
      name: 'Test User',
      role: 'user',
      businessId: 'business-123',
      createdAt: '2024-01-01T00:00:00Z',
      lastLogin: '2024-01-01T00:00:00Z'
    };

    mockUserDataService.getUser.mockReturnValue(mockUser);
    mockTokenService.getTokenInfo.mockReturnValue({
      isValid: true,
      isExpired: false,
      needsRefresh: false,
      expiresAt: new Date(Date.now() + 3600000),
      timeUntilExpiry: 3600000,
      userId: 'user-123',
      userRole: 'user',
      businessId: 'business-123'
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('is-loading')).toHaveTextContent('false');
    });

    expect(screen.getByTestId('user-email')).toHaveTextContent('test@example.com');
    expect(screen.getByTestId('is-authenticated')).toHaveTextContent('true');
  });

  it('should refresh token during initialization if needed', async () => {
    const mockUser = {
      id: 'user-123',
      email: 'test@example.com',
      name: 'Test User',
      role: 'user',
      businessId: 'business-123',
      createdAt: '2024-01-01T00:00:00Z',
      lastLogin: '2024-01-01T00:00:00Z'
    };

    mockUserDataService.getUser.mockReturnValue(mockUser);
    mockTokenService.getTokenInfo.mockReturnValue({
      isValid: true,
      isExpired: false,
      needsRefresh: true,
      expiresAt: new Date(Date.now() + 240000), // 4 minutes
      timeUntilExpiry: 240000,
      userId: 'user-123',
      userRole: 'user',
      businessId: 'business-123'
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(mockTokenService.refreshAccessToken).toHaveBeenCalled();
    });
  });

  it('should clear expired tokens during initialization', async () => {
    mockTokenService.getTokenInfo.mockReturnValue({
      isValid: true,
      isExpired: true,
      needsRefresh: false,
      expiresAt: new Date(Date.now() - 3600000), // 1 hour ago
      timeUntilExpiry: -3600000,
      userId: 'user-123',
      userRole: 'user',
      businessId: 'business-123'
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('is-loading')).toHaveTextContent('false');
    });

    expect(mockTokenService.clearAllTokens).toHaveBeenCalled();
    expect(mockUserDataService.logout).toHaveBeenCalled();
    expect(screen.getByTestId('is-authenticated')).toHaveTextContent('false');
  });

  it('should handle successful login', async () => {
    const user = userEvent.setup();
    const mockUser = {
      id: 'user-123',
      email: 'test@example.com',
      name: 'Test User',
      role: 'user',
      businessId: 'business-123',
      createdAt: '2024-01-01T00:00:00Z',
      lastLogin: '2024-01-01T00:00:00Z'
    };

    mockAuthService.login.mockResolvedValue({
      success: true,
      data: {
        token: 'mock-jwt-token',
        user: mockUser
      }
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('is-loading')).toHaveTextContent('false');
    });

    await user.click(screen.getByTestId('login-btn'));

    await waitFor(() => {
      expect(mockAuthService.login).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password123'
      });
    });

    expect(mockUserDataService.setUser).toHaveBeenCalledWith(
      mockUser,
      'mock-jwt-token',
      false
    );
  });

  it('should handle login with remember me', async () => {
    const user = userEvent.setup();
    const mockUser = {
      id: 'user-123',
      email: 'test@example.com',
      name: 'Test User',
      role: 'user',
      businessId: 'business-123',
      createdAt: '2024-01-01T00:00:00Z',
      lastLogin: '2024-01-01T00:00:00Z'
    };

    mockAuthService.login.mockResolvedValue({
      success: true,
      data: {
        token: 'mock-jwt-token',
        user: mockUser
      }
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('is-loading')).toHaveTextContent('false');
    });

    // Simulate login with remember me
    await act(async () => {
      const auth = useAuth();
      await auth.login({ 
        email: 'test@example.com', 
        password: 'password123',
        remember: true 
      });
    });

    expect(mockUserDataService.setUser).toHaveBeenCalledWith(
      mockUser,
      'mock-jwt-token',
      true
    );
  });

  it('should handle login failure', async () => {
    const user = userEvent.setup();

    mockAuthService.login.mockRejectedValue(new Error('Invalid credentials'));

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('is-loading')).toHaveTextContent('false');
    });

    await user.click(screen.getByTestId('login-btn'));

    await waitFor(() => {
      expect(mockErrorService.handleError).toHaveBeenCalled();
    });

    expect(screen.getByTestId('is-authenticated')).toHaveTextContent('false');
  });

  it('should handle successful registration', async () => {
    const user = userEvent.setup();
    const mockUser = {
      id: 'user-456',
      email: 'new@example.com',
      name: 'New User',
      role: 'user',
      businessId: 'enterprise-123',
      createdAt: '2024-01-01T00:00:00Z',
      lastLogin: '2024-01-01T00:00:00Z'
    };

    mockAuthService.register.mockResolvedValue({
      success: true,
      data: {
        token: 'mock-jwt-token',
        user: mockUser
      }
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('is-loading')).toHaveTextContent('false');
    });

    await user.click(screen.getByTestId('register-btn'));

    await waitFor(() => {
      expect(mockAuthService.register).toHaveBeenCalledWith({
        email: 'new@example.com',
        password: 'password123',
        name: 'New User',
        enterpriseId: 'enterprise-123'
      });
    });

    expect(mockUserDataService.setUser).toHaveBeenCalledWith(
      mockUser,
      'mock-jwt-token',
      false
    );
  });

  it('should handle logout', async () => {
    const user = userEvent.setup();

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('is-loading')).toHaveTextContent('false');
    });

    await user.click(screen.getByTestId('logout-btn'));

    expect(mockTokenService.clearAllTokens).toHaveBeenCalled();
    expect(mockUserDataService.logout).toHaveBeenCalled();
  });

  it('should handle token refresh', async () => {
    const user = userEvent.setup();

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('is-loading')).toHaveTextContent('false');
    });

    await user.click(screen.getByTestId('refresh-btn'));

    expect(mockTokenService.refreshAccessToken).toHaveBeenCalled();
  });

  it('should handle token refresh failure', async () => {
    const user = userEvent.setup();

    mockTokenService.refreshAccessToken.mockRejectedValue(new Error('Refresh failed'));

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('is-loading')).toHaveTextContent('false');
    });

    await user.click(screen.getByTestId('refresh-btn'));

    await waitFor(() => {
      expect(mockTokenService.clearAllTokens).toHaveBeenCalled();
      expect(mockUserDataService.logout).toHaveBeenCalled();
    });
  });

  it('should check token status', async () => {
    const user = userEvent.setup();

    mockTokenService.getTokenInfo.mockReturnValue({
      isValid: true,
      isExpired: false,
      needsRefresh: false,
      expiresAt: new Date(Date.now() + 3600000),
      timeUntilExpiry: 3600000,
      userId: 'user-123',
      userRole: 'user',
      businessId: 'business-123'
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('is-loading')).toHaveTextContent('false');
    });

    await user.click(screen.getByTestId('check-status-btn'));

    expect(mockTokenService.getTokenInfo).toHaveBeenCalled();
  });

  it('should handle token status check with expired token', async () => {
    const user = userEvent.setup();

    mockTokenService.getTokenInfo.mockReturnValue({
      isValid: true,
      isExpired: true,
      needsRefresh: false,
      expiresAt: new Date(Date.now() - 3600000),
      timeUntilExpiry: -3600000,
      userId: 'user-123',
      userRole: 'user',
      businessId: 'business-123'
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('is-loading')).toHaveTextContent('false');
    });

    await user.click(screen.getByTestId('check-status-btn'));

    await waitFor(() => {
      expect(mockTokenService.clearAllTokens).toHaveBeenCalled();
      expect(mockUserDataService.logout).toHaveBeenCalled();
    });
  });

  it('should handle initialization errors gracefully', async () => {
    mockUserDataService.initialize.mockRejectedValue(new Error('Initialization failed'));

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('is-loading')).toHaveTextContent('false');
    });

    expect(screen.getByTestId('is-authenticated')).toHaveTextContent('false');
    expect(mockTokenService.clearAllTokens).toHaveBeenCalled();
    expect(mockUserDataService.logout).toHaveBeenCalled();
  });
});
