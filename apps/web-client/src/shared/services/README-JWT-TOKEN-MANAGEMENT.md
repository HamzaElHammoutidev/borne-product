# JWT Token Management System

## Overview

This document describes the comprehensive JWT token storage, refresh logic, and authentication state persistence system implemented for the BizSecure Portal application. The system provides enterprise-grade security with automatic token management, refresh capabilities, and robust error handling.

## Architecture

```mermaid
graph TB
    A[User Login] --> B[AuthProvider]
    B --> C[AuthService]
    C --> D[HTTP Client]
    D --> E[Backend API]
    E --> F[JWT Token Response]
    F --> G[TokenService]
    G --> H[Secure Storage]
    H --> I[UserDataService]
    I --> J[Auth State Update]
    
    K[API Request] --> L[HTTP Interceptors]
    L --> M{Token Valid?}
    M -->|Yes| N[Add Authorization Header]
    M -->|No| O[Token Refresh]
    O --> P{Refresh Success?}
    P -->|Yes| Q[Retry Request]
    P -->|No| R[Logout User]
    
    S[Token Expiry Check] --> T{Needs Refresh?}
    T -->|Yes| U[Automatic Refresh]
    T -->|No| V[Continue]
```

## Components

### TokenService

**Location**: `src/shared/services/tokenService.ts`

The core service for JWT token management with the following features:

#### Key Features
- **Secure Token Storage**: Tokens stored in localStorage (remember me) or sessionStorage
- **Automatic Token Refresh**: Proactive refresh before expiry
- **Token Validation**: JWT format and expiry validation
- **Storage Migration**: Seamless migration between storage types
- **Error Recovery**: Comprehensive error handling and recovery

#### API Methods

```typescript
class TokenService {
  // Store authentication tokens and user data
  storeTokens(accessToken: string, refreshToken?: string, userData?: any, rememberMe?: boolean): void
  
  // Retrieve tokens
  getAccessToken(): string | null
  getRefreshToken(): string | null
  getUserData(): any | null
  
  // Token validation
  isTokenExpired(token?: string): boolean
  needsRefresh(token?: string): boolean
  validateTokenFormat(token: string): boolean
  
  // Token refresh
  refreshAccessToken(): Promise<string>
  
  // Token information
  getTokenInfo(): TokenInfo
  
  // Storage management
  clearAllTokens(): void
  getStorageType(): 'localStorage' | 'sessionStorage' | null
  migrateStorage(fromStorage: Storage, toStorage: Storage): void
}
```

#### Token Information Structure

```typescript
interface TokenInfo {
  isValid: boolean;
  isExpired: boolean;
  needsRefresh: boolean;
  expiresAt: Date | null;
  timeUntilExpiry: number | null;
  userId?: string;
  userRole?: string;
  businessId?: string;
}
```

### AuthProvider Integration

**Location**: `src/context/AuthProvider.tsx`

Enhanced authentication context with real API integration:

#### Key Features
- **Real API Calls**: Integration with backend authentication endpoints
- **Token Management**: Automatic token refresh and validation
- **State Persistence**: Persistent authentication state across sessions
- **Error Handling**: Comprehensive error handling with user feedback
- **Loading States**: Proper loading state management

#### Enhanced Methods

```typescript
interface AuthContextType {
  // Existing methods
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  register: (userData: RegisterData) => Promise<void>;
  
  // New token management methods
  refreshToken: () => Promise<boolean>;
  checkTokenStatus: () => Promise<boolean>;
}
```

### UserDataService Integration

**Location**: `src/shared/services/userDataService.ts`

Updated to integrate with TokenService:

#### Key Changes
- **Token Service Integration**: Uses TokenService for secure token storage
- **Automatic Refresh**: Checks and refreshes tokens during initialization
- **Storage Migration**: Seamless migration from legacy storage
- **Error Recovery**: Handles token refresh failures gracefully

### HTTP Interceptors Integration

**Location**: `src/shared/services/interceptors/`

Enhanced interceptors with token refresh capabilities:

#### Request Interceptor
- **Automatic Token Injection**: Adds Authorization header with current token
- **Token Validation**: Validates token before making requests
- **Refresh Logic**: Triggers token refresh when needed

#### Response Interceptor
- **401 Handling**: Detects token expiration and triggers refresh
- **Request Retry**: Retries failed requests after token refresh
- **Error Propagation**: Handles refresh failures appropriately

## Token Refresh Logic

### Automatic Refresh Strategy

1. **Proactive Refresh**: Tokens are refreshed 5 minutes before expiry
2. **Reactive Refresh**: Tokens are refreshed on 401 responses
3. **Concurrent Protection**: Prevents multiple simultaneous refresh attempts
4. **Retry Logic**: Implements exponential backoff for refresh failures

### Refresh Flow

```typescript
// Automatic refresh during initialization
if (tokenInfo.needsRefresh) {
  try {
    await tokenService.refreshAccessToken();
    console.log('Token refreshed successfully');
  } catch (error) {
    // Clear invalid tokens and logout
    tokenService.clearAllTokens();
    userDataService.logout();
  }
}

// Reactive refresh on API calls
if (response.status === 401) {
  try {
    const newToken = await tokenService.refreshAccessToken();
    // Retry original request with new token
    return retryRequest(originalRequest, newToken);
  } catch (error) {
    // Redirect to login
    redirectToLogin();
  }
}
```

## Storage Strategy

### Remember Me Functionality

- **localStorage**: Used when "Remember Me" is enabled
  - Persists across browser sessions
  - Survives browser restarts
  - Suitable for trusted devices

- **sessionStorage**: Used when "Remember Me" is disabled
  - Cleared when browser tab is closed
  - More secure for shared devices
  - Automatic cleanup on session end

### Storage Migration

```typescript
// Automatic migration between storage types
if (rememberMe && currentStorage === 'sessionStorage') {
  tokenService.migrateStorage(sessionStorage, localStorage);
} else if (!rememberMe && currentStorage === 'localStorage') {
  tokenService.migrateStorage(localStorage, sessionStorage);
}
```

## Security Features

### Token Security

1. **Secure Storage**: Tokens stored in browser storage with proper cleanup
2. **Token Validation**: JWT format and signature validation
3. **Expiry Checking**: Automatic detection of expired tokens
4. **Refresh Token Rotation**: New refresh tokens issued on refresh
5. **Storage Isolation**: Clear separation between storage types

### Error Handling

1. **Graceful Degradation**: System continues to work even with token issues
2. **Automatic Cleanup**: Invalid tokens are automatically cleared
3. **User Feedback**: Clear error messages for authentication issues
4. **Recovery Mechanisms**: Automatic recovery from transient errors

## Configuration

### Environment Variables

```env
# Token configuration
VITE_TOKEN_REFRESH_THRESHOLD=300000  # 5 minutes in milliseconds
VITE_MAX_REFRESH_ATTEMPTS=3
VITE_TOKEN_STORAGE_KEY=auth_token
VITE_REFRESH_TOKEN_KEY=refresh_token

# API configuration
VITE_API_BASE_URL=http://localhost:8080/api
VITE_AUTH_ENDPOINT=/auth
VITE_REFRESH_ENDPOINT=/auth/refresh
```

### Token Service Configuration

```typescript
const tokenConfig = {
  refreshThreshold: 5 * 60 * 1000, // 5 minutes
  maxRefreshAttempts: 3,
  retryDelay: 1000,
  backoffMultiplier: 2,
  maxRetryDelay: 10000
};
```

## Usage Examples

### Basic Authentication Flow

```typescript
import { useAuth } from '@/context/AuthProvider';

const LoginComponent = () => {
  const { login, isLoggingIn, isAuthenticated } = useAuth();

  const handleLogin = async (credentials) => {
    try {
      await login({
        email: credentials.email,
        password: credentials.password,
        remember: credentials.rememberMe
      });
      // User is now authenticated
    } catch (error) {
      // Error is automatically handled by the system
      console.error('Login failed:', error);
    }
  };

  return (
    <form onSubmit={handleLogin}>
      {/* Form fields */}
      <button disabled={isLoggingIn}>
        {isLoggingIn ? 'Signing in...' : 'Sign In'}
      </button>
    </form>
  );
};
```

### Token Status Checking

```typescript
import { useAuth } from '@/context/AuthProvider';

const ProtectedComponent = () => {
  const { checkTokenStatus, isAuthenticated } = useAuth();

  useEffect(() => {
    const checkAuth = async () => {
      const isValid = await checkTokenStatus();
      if (!isValid) {
        // Token is invalid, user will be logged out automatically
        console.log('Authentication expired');
      }
    };

    checkAuth();
  }, []);

  if (!isAuthenticated) {
    return <LoginPrompt />;
  }

  return <ProtectedContent />;
};
```

### Manual Token Refresh

```typescript
import { useAuth } from '@/context/AuthProvider';

const TokenManager = () => {
  const { refreshToken } = useAuth();

  const handleRefresh = async () => {
    try {
      const success = await refreshToken();
      if (success) {
        console.log('Token refreshed successfully');
      } else {
        console.log('Token refresh failed');
      }
    } catch (error) {
      console.error('Token refresh error:', error);
    }
  };

  return (
    <button onClick={handleRefresh}>
      Refresh Token
    </button>
  );
};
```

## Testing

### Unit Tests

Comprehensive test coverage for all token management functionality:

```typescript
describe('TokenService', () => {
  it('should store tokens securely', () => {
    const userData = { id: 'user-123', email: 'test@example.com' };
    const accessToken = 'mock-jwt-token';
    
    tokenService.storeTokens(accessToken, null, userData, true);
    
    expect(localStorage.getItem('auth_token')).toBe(accessToken);
    expect(localStorage.getItem('user_data')).toBe(JSON.stringify(userData));
  });

  it('should refresh tokens automatically', async () => {
    const refreshToken = 'mock-refresh-token';
    const newAccessToken = 'new-access-token';
    
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        success: true,
        data: { accessToken: newAccessToken }
      })
    });
    
    const result = await tokenService.refreshAccessToken();
    
    expect(result).toBe(newAccessToken);
  });
});
```

### Integration Tests

End-to-end testing of authentication flows:

```typescript
describe('Authentication Integration', () => {
  it('should handle complete login flow', async () => {
    const user = userEvent.setup();
    
    render(<AuthProvider><LoginComponent /></AuthProvider>);
    
    await user.type(screen.getByLabelText(/email/i), 'test@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    
    await waitFor(() => {
      expect(screen.getByText(/dashboard/i)).toBeInTheDocument();
    });
  });
});
```

## Performance Considerations

### Optimization Strategies

1. **Lazy Loading**: Token validation only when needed
2. **Caching**: Token information cached to avoid repeated parsing
3. **Debouncing**: Refresh requests debounced to prevent spam
4. **Background Refresh**: Tokens refreshed in background when possible

### Memory Management

1. **Cleanup**: Proper cleanup of event listeners and timers
2. **Storage Limits**: Respect browser storage quotas
3. **Token Rotation**: Regular token rotation for security
4. **Garbage Collection**: Automatic cleanup of expired tokens

## Monitoring and Analytics

### Token Metrics

```typescript
interface TokenMetrics {
  totalRefreshes: number;
  refreshSuccessRate: number;
  averageRefreshTime: number;
  tokenExpiryEvents: number;
  storageType: 'localStorage' | 'sessionStorage';
  lastRefreshTime: Date;
}
```

### Error Tracking

- **Refresh Failures**: Track token refresh failure rates
- **Storage Errors**: Monitor storage quota and access issues
- **Network Issues**: Track network-related token problems
- **User Behavior**: Monitor authentication patterns

## Troubleshooting

### Common Issues

1. **Token Not Refreshing**
   - Check network connectivity
   - Verify refresh token validity
   - Check browser storage permissions

2. **Storage Issues**
   - Clear browser storage
   - Check storage quota limits
   - Verify storage access permissions

3. **Authentication Loops**
   - Check token expiry configuration
   - Verify refresh endpoint availability
   - Check for circular dependencies

### Debug Mode

Enable debug logging for token management:

```typescript
const tokenConfig = {
  debug: process.env.NODE_ENV === 'development',
  logLevel: 'debug',
  enableRequestLogging: true,
  enableResponseLogging: true
};
```

## Migration Guide

### From Legacy Token Management

1. **Update Imports**: Replace legacy token imports with TokenService
2. **Update Storage**: Migrate from manual localStorage to TokenService
3. **Update Validation**: Replace manual token validation with TokenService methods
4. **Update Refresh**: Replace manual refresh logic with automatic refresh

### Breaking Changes

- **Storage Keys**: Updated storage key names for consistency
- **API Changes**: New method signatures for token management
- **Error Handling**: Updated error handling patterns
- **State Management**: New authentication state structure

## Future Enhancements

### Planned Features

1. **Multi-Device Sync**: Synchronize tokens across devices
2. **Biometric Authentication**: Integration with biometric authentication
3. **Token Analytics**: Advanced token usage analytics
4. **Offline Support**: Offline token validation and caching

### Security Improvements

1. **Token Encryption**: Encrypt tokens in storage
2. **Device Fingerprinting**: Enhanced device identification
3. **Risk Assessment**: Dynamic risk assessment for token refresh
4. **Audit Logging**: Comprehensive audit logging for token operations

## Support

For issues, questions, or contributions:

1. Check the troubleshooting section
2. Review the test suite for examples
3. Check the browser console for errors
4. Contact the development team

## Changelog

### v2.0.0
- Complete JWT token management system
- Automatic token refresh with retry logic
- Secure storage with remember me functionality
- Comprehensive error handling and recovery
- Full test coverage and documentation

### v1.0.0
- Basic token storage in localStorage
- Manual token refresh
- Simple error handling
- Limited test coverage
