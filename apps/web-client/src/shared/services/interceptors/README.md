# HTTP Interceptors for Token Management

## Overview

The HTTP Interceptors module provides enterprise-grade token management, authentication state handling, and comprehensive error management for the BizSecure Portal application. It automatically handles JWT token injection, refresh logic, and authentication state management across all HTTP requests.

## Features

- **Automatic Token Injection**: JWT tokens are automatically added to authenticated requests
- **Token Refresh**: Automatic token refresh on expiration with retry logic
- **Authentication State Management**: Centralized authentication state with event listeners
- **Error Handling**: Comprehensive error handling for 401, 403, 429, and network errors
- **Request/Response Logging**: Development-mode logging for debugging
- **Network Error Recovery**: Automatic retry logic for network failures
- **Rate Limiting Handling**: Graceful handling of rate limit responses
- **Event System**: Custom events for authentication state changes

## Architecture

```mermaid
graph TB
    A[HTTP Request] --> B[Request Interceptors]
    B --> C[Token Injection]
    C --> D[Network Request]
    D --> E[Response Interceptors]
    E --> F[Success Response]
    D --> G[Error Interceptors]
    G --> H{Error Type}
    H -->|401| I[Token Refresh]
    H -->|403| J[Access Denied]
    H -->|429| K[Rate Limited]
    H -->|Network| L[Retry Logic]
    I --> M{Refresh Success}
    M -->|Yes| N[Retry Request]
    M -->|No| O[Clear Auth State]
    N --> F
    O --> P[Redirect to Login]
```

## Quick Start

### Basic Setup

```typescript
import { setupInterceptors, httpClient } from '@/shared/services/interceptors';

// Setup interceptors with default configuration
setupInterceptors();

// Use the HTTP client for requests
const response = await httpClient.get('/users/profile');
```

### Environment-based Setup

```typescript
import { 
  setupDevelopmentInterceptors,
  setupProductionInterceptors,
  setupTestingInterceptors
} from '@/shared/services/interceptors';

// Development environment
if (process.env.NODE_ENV === 'development') {
  setupDevelopmentInterceptors();
}

// Production environment
if (process.env.NODE_ENV === 'production') {
  setupProductionInterceptors();
}

// Testing environment
if (process.env.NODE_ENV === 'test') {
  setupTestingInterceptors();
}
```

### Auto-setup

```typescript
import { initializeInterceptors } from '@/shared/services/interceptors';

// Automatically setup based on environment
initializeInterceptors();
```

## Configuration

### Basic Configuration

```typescript
import { setupInterceptors } from '@/shared/services/interceptors';

setupInterceptors({
  baseURL: 'https://api.example.com',
  timeout: 15000,
  retries: 5,
  retryDelay: 2000,
  enableTokenRefresh: true,
  enableRequestLogging: true,
  enableResponseLogging: true
});
```

### Advanced Configuration

```typescript
import { configureInterceptors } from '@/shared/services/interceptors';

configureInterceptors({
  baseURL: 'https://api.example.com',
  timeout: 10000,
  retries: 3,
  retryDelay: 1000,
  enableTokenRefresh: true,
  enableRequestLogging: process.env.NODE_ENV === 'development',
  enableResponseLogging: process.env.NODE_ENV === 'development'
});
```

## Usage Examples

### Making HTTP Requests

```typescript
import { httpClient } from '@/shared/services/interceptors';

// GET request
const users = await httpClient.get('/users');

// POST request
const newUser = await httpClient.post('/users', {
  name: 'John Doe',
  email: 'john@example.com'
});

// PUT request
const updatedUser = await httpClient.put('/users/123', {
  name: 'John Smith'
});

// DELETE request
await httpClient.delete('/users/123');

// PATCH request
const patchedUser = await httpClient.patch('/users/123', {
  email: 'johnsmith@example.com'
});
```

### Authentication State Management

```typescript
import { 
  interceptorManager,
  setAuthState,
  clearAuthState,
  isAuthenticated,
  getCurrentUser
} from '@/shared/services/interceptors';

// Set authentication state after login
setAuthState(
  { token: 'jwt-token-123' },
  { id: 'user-123', email: 'user@example.com' }
);

// Check authentication status
if (isAuthenticated()) {
  const user = getCurrentUser();
  console.log('User is authenticated:', user);
}

// Clear authentication state on logout
clearAuthState();
```

### Listening to Authentication Events

```typescript
import { addAuthStateListener } from '@/shared/services/interceptors';

// Listen to authentication state changes
const unsubscribe = addAuthStateListener((state) => {
  console.log('Auth state changed:', state);
  
  if (!state.isAuthenticated) {
    // Redirect to login page
    window.location.href = '/login';
  }
});

// Unsubscribe when no longer needed
unsubscribe();
```

### Custom Event Handling

```typescript
// Listen for token expiration
window.addEventListener('auth:token-expired', (event) => {
  console.log('Token expired:', event.detail);
  // Redirect to login
  window.location.href = '/login';
});

// Listen for access denied
window.addEventListener('auth:access-denied', (event) => {
  console.log('Access denied:', event.detail);
  // Show error message
  showNotification('You do not have permission to perform this action');
});

// Listen for network errors
window.addEventListener('auth:network-error', (event) => {
  console.log('Network error:', event.detail);
  // Show network error message
  showNotification('Network error. Please check your connection.');
});

// Listen for rate limiting
window.addEventListener('auth:rate-limited', (event) => {
  console.log('Rate limited:', event.detail);
  // Show rate limit message
  showNotification('Too many requests. Please wait a moment.');
});
```

## API Reference

### Core Services

#### `httpClient`
The main HTTP client with interceptor support.

```typescript
// Methods
httpClient.get<T>(url: string, config?: Partial<InterceptorRequest>): Promise<T>
httpClient.post<T>(url: string, data?: any, config?: Partial<InterceptorRequest>): Promise<T>
httpClient.put<T>(url: string, data?: any, config?: Partial<InterceptorRequest>): Promise<T>
httpClient.delete<T>(url: string, config?: Partial<InterceptorRequest>): Promise<T>
httpClient.patch<T>(url: string, data?: any, config?: Partial<InterceptorRequest>): Promise<T>
httpClient.request<T>(config: InterceptorRequest): Promise<T>

// Configuration
httpClient.updateConfig(config: Partial<InterceptorConfig>): void
httpClient.getConfig(): InterceptorConfig
httpClient.getInterceptorCounts(): { request: number; response: number; error: number }
```

#### `interceptorManager`
Centralized management of interceptors and authentication state.

```typescript
// Initialization
interceptorManager.initialize(config?: Partial<InterceptorConfig>): void

// Authentication
interceptorManager.setAuthState(tokenInfo: TokenInfo, user: any): void
interceptorManager.clearAuthState(): void
interceptorManager.isAuthenticated(): boolean
interceptorManager.getToken(): string | null
interceptorManager.getUser(): any | null

// Interceptors
interceptorManager.addRequestInterceptor(interceptor: RequestInterceptor): number
interceptorManager.addResponseInterceptor(interceptor: ResponseInterceptor): number
interceptorManager.addErrorInterceptor(interceptor: ErrorInterceptor): number
interceptorManager.removeRequestInterceptor(id: number): void
interceptorManager.removeResponseInterceptor(id: number): void
interceptorManager.removeErrorInterceptor(id: number): void
interceptorManager.clearInterceptors(): void

// State management
interceptorManager.addAuthStateListener(listener: (state: AuthState) => void): () => void
interceptorManager.getStats(): InterceptorStats
interceptorManager.reset(): void
```

#### `authStateManager`
Manages authentication state and token lifecycle.

```typescript
// State management
authStateManager.setAuthState(tokenInfo: TokenInfo, user: any): void
authStateManager.clearAuthState(): void
authStateManager.getAuthState(): AuthState
authStateManager.isAuthenticated(): boolean
authStateManager.getToken(): string | null
authStateManager.getUser(): any | null

// Token management
authStateManager.needsTokenRefresh(): boolean
authStateManager.validateToken(): boolean
authStateManager.getTimeUntilExpiry(): number | null
authStateManager.forceTokenRefreshCheck(): boolean

// Event handling
authStateManager.addListener(listener: (state: AuthState) => void): () => void
```

#### `tokenRefreshService`
Handles automatic token refresh with retry logic.

```typescript
// Token refresh
tokenRefreshService.refreshToken(): Promise<string>
tokenRefreshService.forceRefresh(): Promise<string>
tokenRefreshService.cancelRefresh(): void

// Status
tokenRefreshService.isCurrentlyRefreshing(): boolean
tokenRefreshService.getCurrentRefreshPromise(): Promise<string> | null

// Configuration
tokenRefreshService.updateConfig(config: TokenRefreshConfig): void
tokenRefreshService.getConfig(): TokenRefreshConfig
```

### Setup Functions

#### `setupInterceptors(config?: Partial<InterceptorConfig>): void`
Setup interceptors with configuration.

#### `configureInterceptors(config: Partial<InterceptorConfig>): void`
Update interceptor configuration.

#### `initializeInterceptors(): void`
Auto-setup interceptors based on environment.

#### `autoSetupInterceptors(): void`
Setup interceptors based on NODE_ENV.

### Utility Functions

#### `getAuthState(): AuthState`
Get current authentication state.

#### `isAuthenticated(): boolean`
Check if user is authenticated.

#### `getAuthToken(): string | null`
Get current authentication token.

#### `getCurrentUser(): any | null`
Get current user data.

#### `setAuthState(tokenInfo: TokenInfo, user: any): void`
Set authentication state.

#### `clearAuthState(): void`
Clear authentication state.

#### `addAuthStateListener(listener: (state: AuthState) => void): () => void`
Add authentication state listener.

#### `forceTokenRefresh(): Promise<string>`
Force token refresh.

#### `needsTokenRefresh(): boolean`
Check if token needs refresh.

## Configuration Options

### InterceptorConfig

```typescript
interface InterceptorConfig {
  baseURL: string;                    // API base URL
  timeout: number;                    // Request timeout in ms
  retries: number;                    // Number of retry attempts
  retryDelay: number;                 // Delay between retries in ms
  enableTokenRefresh: boolean;        // Enable automatic token refresh
  enableRequestLogging: boolean;      // Enable request logging
  enableResponseLogging: boolean;     // Enable response logging
}
```

### TokenRefreshConfig

```typescript
interface TokenRefreshConfig {
  refreshEndpoint: string;            // Token refresh endpoint
  refreshThreshold: number;           // Seconds before expiry to refresh
  maxRefreshAttempts: number;         // Maximum refresh attempts
  refreshRetryDelay: number;          // Delay between refresh attempts
}
```

## Error Handling

### Error Types

1. **401 Unauthorized**: Automatic token refresh and retry
2. **403 Forbidden**: Access denied notification
3. **429 Too Many Requests**: Rate limiting notification
4. **Network Errors**: Automatic retry with exponential backoff
5. **Timeout Errors**: Timeout notification
6. **Token Refresh Failure**: Clear auth state and redirect to login

### Error Events

```typescript
// Token expired
window.addEventListener('auth:token-expired', (event) => {
  // Handle token expiration
});

// Access denied
window.addEventListener('auth:access-denied', (event) => {
  // Handle access denied
});

// Network error
window.addEventListener('auth:network-error', (event) => {
  // Handle network error
});

// Rate limited
window.addEventListener('auth:rate-limited', (event) => {
  // Handle rate limiting
});

// Timeout error
window.addEventListener('auth:timeout-error', (event) => {
  // Handle timeout
});
```

## Testing

### Unit Tests

```bash
npm run test:unit
```

### Integration Tests

```bash
npm run test:integration
```

### Test Configuration

```typescript
import { setupTestingInterceptors } from '@/shared/services/interceptors';

// Setup for testing
setupTestingInterceptors({
  baseURL: 'http://localhost:3001/api',
  timeout: 5000,
  retries: 1,
  enableRequestLogging: false,
  enableResponseLogging: false
});
```

## Best Practices

### Security

1. **Token Storage**: Tokens are stored securely in memory with localStorage fallback
2. **Token Refresh**: Automatic refresh prevents token expiration issues
3. **Error Handling**: No sensitive data exposed in error messages
4. **HTTPS**: Always use HTTPS in production
5. **Token Validation**: Regular token validation and cleanup

### Performance

1. **Request Deduplication**: Prevents duplicate requests during token refresh
2. **Connection Pooling**: Efficient connection management
3. **Retry Logic**: Smart retry with exponential backoff
4. **Caching**: Token and user data caching
5. **Timeout Management**: Appropriate timeout settings

### Error Handling

1. **Graceful Degradation**: Fallback mechanisms for failures
2. **User Feedback**: Clear error messages for users
3. **Logging**: Comprehensive logging for debugging
4. **Recovery**: Automatic recovery from transient failures
5. **Monitoring**: Error rate and performance monitoring

## Troubleshooting

### Common Issues

1. **Token Not Injected**
   ```typescript
   // Check if user is authenticated
   if (!isAuthenticated()) {
     // User needs to login
   }
   ```

2. **Token Refresh Failing**
   ```typescript
   // Check refresh token availability
   const authState = getAuthState();
   if (!authState.refreshToken) {
     // No refresh token available
   }
   ```

3. **Network Errors**
   ```typescript
   // Check network connectivity
   window.addEventListener('auth:network-error', (event) => {
     console.log('Network error:', event.detail);
   });
   ```

4. **Timeout Issues**
   ```typescript
   // Increase timeout for slow networks
   configureInterceptors({ timeout: 15000 });
   ```

### Debug Mode

```typescript
// Enable debug logging
configureInterceptors({
  enableRequestLogging: true,
  enableResponseLogging: true
});
```

### Health Checks

```typescript
// Check interceptor status
const stats = interceptorManager.getStats();
console.log('Interceptor stats:', stats);
```

## Migration Guide

### From Legacy API Client

```typescript
// Old way
import fetchApi from './api';
const response = await fetchApi('/users/profile');

// New way
import { httpClient } from '@/shared/services/interceptors';
const response = await httpClient.get('/users/profile');
```

### From Manual Token Management

```typescript
// Old way
const token = localStorage.getItem('authToken');
const response = await fetch('/api/users/profile', {
  headers: { Authorization: `Bearer ${token}` }
});

// New way
import { httpClient } from '@/shared/services/interceptors';
const response = await httpClient.get('/users/profile');
// Token is automatically injected
```

## Support

For issues, questions, or contributions:

1. Check the troubleshooting section
2. Review the test suite for examples
3. Check the browser console for errors
4. Contact the development team

## Changelog

### v1.0.0
- Initial release
- Complete interceptor system
- Authentication state management
- Token refresh mechanism
- Comprehensive error handling
- Full test coverage
- Enterprise-grade security features
