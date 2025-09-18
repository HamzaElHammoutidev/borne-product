# Authentication API Client Documentation

## Overview

The Authentication API Client provides enterprise-grade authentication services for the BizSecure Portal application. It handles user authentication, registration, password management, and token verification with comprehensive error handling and retry logic.

## Architecture

### Components

1. **AuthApiClient** - Main authentication service class
2. **AuthenticationService** - Legacy service wrapper
3. **Type Definitions** - TypeScript interfaces for type safety
4. **Test Suite** - Comprehensive unit and integration tests

### Authentication Flow

```mermaid
sequenceDiagram
    participant Client
    participant AuthAPI
    participant JWT
    participant Database

    Client->>AuthAPI: POST /auth/register
    AuthAPI->>Database: Create user
    Database-->>AuthAPI: User created
    AuthAPI->>JWT: Generate token
    JWT-->>AuthAPI: JWT token
    AuthAPI-->>Client: AuthResponse (token + user)

    Client->>AuthAPI: POST /auth/login
    AuthAPI->>Database: Validate credentials
    Database-->>AuthAPI: User validated
    AuthAPI->>JWT: Generate token
    JWT-->>AuthAPI: JWT token
    AuthAPI-->>Client: AuthResponse (token + user)

    Client->>AuthAPI: GET /auth/verify (with Bearer token)
    AuthAPI->>JWT: Validate token
    JWT-->>AuthAPI: Token valid + user data
    AuthAPI-->>Client: User data
```

## API Endpoints

### Authentication Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/auth/login` | User login | No |
| POST | `/auth/register` | User registration | No |
| POST | `/auth/forgot-password` | Request password reset | No |
| POST | `/auth/reset-password` | Reset password with token | No |
| GET | `/auth/verify` | Verify JWT token | Yes |
| GET | `/auth/health` | Service health check | No |

### User Management Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/users/profile` | Get user profile | Yes |
| PUT | `/users/profile` | Update user profile | Yes |
| POST | `/users/change-password` | Change password | Yes |

## Usage Examples

### Basic Authentication

```typescript
import { AuthApiClient } from './authApiClient';

const authClient = new AuthApiClient();

// Login
const loginResponse = await authClient.login({
  email: 'user@example.com',
  password: 'password123'
});

// Store token
localStorage.setItem('authToken', loginResponse.token);

// Verify token
const userData = await authClient.verifyToken();
console.log('Authenticated user:', userData.user);
```

### User Registration

```typescript
const registerResponse = await authClient.register({
  email: 'newuser@example.com',
  password: 'password123',
  name: 'New User',
  businessName: 'My Business'
});

console.log('Registration successful:', registerResponse.user);
```

### Password Reset

```typescript
// Request password reset
await authClient.requestPasswordReset({
  email: 'user@example.com'
});

// Reset password with token (from email)
await authClient.resetPassword({
  token: 'reset-token-from-email',
  password: 'newpassword123'
});
```

### Profile Management

```typescript
// Get user profile
const profile = await authClient.getProfile();

// Update profile
const updatedProfile = await authClient.updateProfile({
  name: 'Updated Name',
  email: 'newemail@example.com'
});

// Change password
await authClient.changePassword({
  oldPassword: 'oldpassword123',
  newPassword: 'newpassword123'
});
```

## Configuration

### Default Configuration

```typescript
const authClient = new AuthApiClient(
  'http://localhost:3001/api', // baseUrl
  10000,                        // timeout (ms)
  3,                           // maxRetries
  1000                         // retryDelay (ms)
);
```

### Environment-based Configuration

```typescript
const getBaseUrl = () => {
  if (process.env.NODE_ENV === 'production') {
    return 'https://portal.bizsecure.com/api';
  }
  return 'http://localhost:3001/api';
};

const authClient = new AuthApiClient(getBaseUrl());
```

### Dynamic Configuration Updates

```typescript
authClient.updateConfig({
  timeout: 15000,
  maxRetries: 5
});
```

## Error Handling

### Error Types

1. **Network Errors** - Connection failures, timeouts
2. **Authentication Errors** - Invalid credentials, expired tokens
3. **Validation Errors** - Invalid input data
4. **Server Errors** - 5xx HTTP status codes
5. **Client Errors** - 4xx HTTP status codes

### Error Handling Example

```typescript
try {
  const response = await authClient.login(credentials);
  // Handle success
} catch (error) {
  if (error.message.includes('Invalid credentials')) {
    // Handle authentication failure
  } else if (error.message.includes('Network error')) {
    // Handle network issues
  } else {
    // Handle other errors
  }
}
```

### Retry Logic

The client automatically retries failed requests with exponential backoff:

- **Network errors** - Retried up to `maxRetries` times
- **5xx server errors** - Retried with backoff
- **4xx client errors** - Not retried
- **Timeout errors** - Retried with backoff

## Security Features

### JWT Token Management

- Tokens are stored securely in localStorage/sessionStorage
- Automatic token inclusion in authenticated requests
- Token verification on each protected request
- Secure token cleanup on logout

### Input Validation

- Email format validation
- Password strength requirements
- Input sanitization
- XSS prevention

### Error Information

- No sensitive data exposed in error messages
- Generic error messages for security
- Detailed logging for debugging (development only)

## Testing

### Unit Tests

```bash
npm run test:unit
```

Tests cover:
- Authentication flows
- Error handling
- Retry logic
- Configuration management
- Security features

### Integration Tests

```bash
npm run test:integration
```

Tests require a running API server and cover:
- End-to-end authentication flows
- Real API interactions
- Performance testing
- Concurrent request handling

### Test Configuration

```typescript
// Test environment setup
const testClient = new AuthApiClient(
  'http://localhost:3001/api',
  5000,  // Shorter timeout for tests
  1,     // Fewer retries for tests
  100    // Faster retry delay
);
```

## Performance Considerations

### Request Optimization

- Connection pooling
- Request deduplication
- Efficient error handling
- Minimal payload sizes

### Caching Strategy

- Token caching in memory
- User data caching
- Health check caching
- Profile data caching

### Monitoring

- Request timing metrics
- Error rate tracking
- Success rate monitoring
- Performance alerts

## Troubleshooting

### Common Issues

1. **Token Expired**
   ```typescript
   // Check token validity
   const isValid = await authClient.isAuthenticated();
   if (!isValid) {
     // Redirect to login
   }
   ```

2. **Network Timeout**
   ```typescript
   // Increase timeout for slow networks
   authClient.updateConfig({ timeout: 15000 });
   ```

3. **CORS Issues**
   ```typescript
   // Ensure API server allows CORS for your domain
   // Check browser console for CORS errors
   ```

### Debug Mode

```typescript
// Enable debug logging
const authClient = new AuthApiClient();
authClient.updateConfig({ debug: true });
```

### Health Checks

```typescript
// Check service availability
try {
  const health = await authClient.checkHealth();
  console.log('Service status:', health.status);
} catch (error) {
  console.error('Service unavailable:', error);
}
```

## Migration Guide

### From Legacy AuthService

```typescript
// Old way
import { authService } from './authService';
const response = await authService.login(email, password);

// New way
import { AuthApiClient } from './authApiClient';
const authClient = new AuthApiClient();
const response = await authClient.login({ email, password });
```

### Breaking Changes

1. **Method signatures** - Now use object parameters
2. **Error handling** - More specific error types
3. **Configuration** - Centralized configuration object
4. **Response format** - Consistent response structure

## Best Practices

### Security

1. Always validate user input
2. Use HTTPS in production
3. Implement proper token storage
4. Handle token expiration gracefully
5. Log security events

### Performance

1. Use appropriate timeouts
2. Implement request caching
3. Monitor error rates
4. Use connection pooling
5. Optimize payload sizes

### Error Handling

1. Provide user-friendly error messages
2. Log detailed errors for debugging
3. Implement proper retry logic
4. Handle network failures gracefully
5. Validate responses

### Testing

1. Write comprehensive unit tests
2. Include integration tests
3. Test error scenarios
4. Mock external dependencies
5. Test performance characteristics

## API Reference

### AuthApiClient Class

#### Constructor
```typescript
new AuthApiClient(baseUrl?, timeout?, maxRetries?, retryDelay?)
```

#### Methods

- `login(credentials: LoginRequest): Promise<AuthResponse>`
- `register(userData: RegisterRequest): Promise<AuthResponse>`
- `requestPasswordReset(request: ForgotPasswordRequest): Promise<void>`
- `resetPassword(request: ResetPasswordRequest): Promise<void>`
- `verifyToken(): Promise<TokenVerificationResponse>`
- `checkHealth(): Promise<{ status: string }>`
- `changePassword(request: PasswordChangeRequest): Promise<void>`
- `updateProfile(request: UserProfileUpdateRequest): Promise<AuthResponse>`
- `getProfile(): Promise<TokenVerificationResponse>`
- `isAuthenticated(): Promise<boolean>`
- `logout(): Promise<void>`
- `getConfig(): ConfigObject`
- `updateConfig(config: Partial<ConfigObject>): void`

### Type Definitions

See `../types/auth.ts` for complete type definitions.

## Support

For issues, questions, or contributions:

1. Check the troubleshooting section
2. Review the test suite for examples
3. Check the API server logs
4. Contact the development team

## Changelog

### v1.0.0
- Initial release
- Complete authentication flow
- Comprehensive error handling
- Full test coverage
- Enterprise-grade security features
