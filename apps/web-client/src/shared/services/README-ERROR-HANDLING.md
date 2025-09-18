# Error Handling and User Profile Services

## Overview

This module provides comprehensive error handling for API responses and enterprise-grade user profile management services. It includes automatic error detection, user-friendly error messages, retry logic, and complete user profile CRUD operations.

## Features

### Error Handling
- **Comprehensive Error Types**: 20+ predefined error codes and severities
- **Automatic Error Detection**: Smart error classification and handling
- **User-Friendly Messages**: Localized error messages for better UX
- **Retry Logic**: Exponential backoff for transient errors
- **Error Recovery**: Automatic recovery strategies for common errors
- **Error Metrics**: Detailed error tracking and analytics
- **Error Sanitization**: Security-focused error message filtering

### User Profile Service
- **Complete CRUD Operations**: Full user profile management
- **Data Validation**: Client-side validation with detailed error messages
- **Security Features**: Password management and security settings
- **Activity Tracking**: User activity logs and session management
- **Bulk Operations**: Efficient bulk user operations for admins
- **Data Import/Export**: CSV/Excel import/export functionality
- **Advanced Filtering**: Comprehensive user search and filtering

## Architecture

```mermaid
graph TB
    A[API Request] --> B[HTTP Client]
    B --> C[Request Interceptors]
    C --> D[Network Request]
    D --> E[Response Interceptors]
    E --> F{Response Status}
    F -->|Success| G[Parse Response]
    F -->|Error| H[Error Interceptors]
    H --> I[Error Classification]
    I --> J[Error Handler Registry]
    J --> K[Specialized Handlers]
    K --> L[User Notification]
    K --> M[Error Metrics]
    K --> N[Recovery Strategy]
    G --> O[Return Data]
    L --> P[User Experience]
    M --> Q[Monitoring]
    N --> R[Retry Logic]
```

## Quick Start

### Error Handling Setup

```typescript
import { errorService, ErrorCode } from '@/shared/services/errorHandling';

// Handle errors automatically
try {
  const result = await apiCall();
} catch (error) {
  await errorService.handleError(error, {
    endpoint: '/api/users',
    method: 'GET'
  });
}

// Execute with retry logic
const result = await errorService.executeWithRetry(async () => {
  return await apiCall();
});
```

### User Profile Service Usage

```typescript
import userProfileService from '@/shared/services/userService';

// Get current user profile
const profile = await userProfileService.getProfile();

// Update profile
const updatedProfile = await userProfileService.updateProfile({
  name: 'John Doe',
  email: 'john@example.com'
});

// Change password
await userProfileService.changePassword({
  currentPassword: 'oldpass123',
  newPassword: 'newpass123',
  confirmPassword: 'newpass123'
});
```

## Error Handling

### Error Types

```typescript
enum ErrorCode {
  // Authentication errors
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  
  // Validation errors
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  INVALID_INPUT = 'INVALID_INPUT',
  
  // Resource errors
  NOT_FOUND = 'NOT_FOUND',
  ALREADY_EXISTS = 'ALREADY_EXISTS',
  
  // Server errors
  INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',
  
  // Network errors
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT = 'TIMEOUT',
  
  // Rate limiting
  RATE_LIMITED = 'RATE_LIMITED'
}
```

### Error Severity Levels

```typescript
enum ErrorSeverity {
  LOW = 'LOW',           // Rate limiting, timeouts
  MEDIUM = 'MEDIUM',     // Validation errors, not found
  HIGH = 'HIGH',         // Authentication, authorization
  CRITICAL = 'CRITICAL'  // Server errors, data corruption
}
```

### Error Handlers

#### Authentication Error Handler
```typescript
// Handles 401, 403, token expiration
// Automatically clears auth state
// Redirects to login page
// Shows appropriate notifications
```

#### Validation Error Handler
```typescript
// Handles 400, 422 validation errors
// Shows field-specific error messages
// Dispatches validation events
```

#### Network Error Handler
```typescript
// Handles network failures, timeouts
// Provides retry options
// Shows connection status
```

#### Server Error Handler
```typescript
// Handles 5xx server errors
// Reports to monitoring services
// Provides issue reporting options
```

### Error Service API

```typescript
class ErrorService {
  // Handle error with comprehensive processing
  async handleError(error: ApiError, context?: ErrorContext): Promise<void>
  
  // Execute operation with retry logic
  async executeWithRetry<T>(operation: () => Promise<T>): Promise<T>
  
  // Execute with error handling
  async executeWithErrorHandling<T>(operation: () => Promise<T>): Promise<T>
  
  // Parse API response with error handling
  async parseResponse<T>(response: Response): Promise<T>
  
  // Get error metrics
  getMetrics(): ErrorMetrics
  
  // Get error summary
  getErrorSummary(): ErrorSummary
  
  // Check health status
  getHealthStatus(): HealthStatus
}
```

## User Profile Service

### Core Operations

#### Profile Management
```typescript
// Get current user profile
const profile = await userProfileService.getProfile();

// Update profile
const updated = await userProfileService.updateProfile({
  name: 'New Name',
  email: 'new@example.com',
  preferences: {
    language: 'en',
    theme: 'dark'
  }
});

// Delete profile
await userProfileService.deleteProfile();
```

#### Password Management
```typescript
// Change password
await userProfileService.changePassword({
  currentPassword: 'oldpass123',
  newPassword: 'newpass123',
  confirmPassword: 'newpass123'
});
```

#### User Management (Admin)
```typescript
// Get user by ID
const user = await userProfileService.getUserById('user-123');

// Get all users with filters
const users = await userProfileService.getAllUsers({
  role: 'user',
  isActive: true,
  search: 'john'
});

// Get users by business
const businessUsers = await userProfileService.getUsersByBusinessId('business-123');

// Delete user
await userProfileService.deleteUserById('user-123');
```

### Advanced Features

#### Activity Tracking
```typescript
// Get user activity
const activity = await userProfileService.getUserActivity('user-123', 50);

// Get user sessions
const sessions = await userProfileService.getUserSessions();

// Terminate session
await userProfileService.terminateSession('session-123');
```

#### Security Settings
```typescript
// Get security settings
const settings = await userProfileService.getSecuritySettings();

// Update security settings
await userProfileService.updateSecuritySettings({
  twoFactorEnabled: true,
  loginNotifications: false
});
```

#### Data Management
```typescript
// Export users
const csvData = await userProfileService.exportUsers({
  format: 'csv',
  filters: { role: 'user' },
  fields: ['id', 'email', 'name']
});

// Import users
const result = await userProfileService.importUsers({
  file: csvFile,
  format: 'csv',
  options: {
    skipDuplicates: true,
    updateExisting: false,
    validateEmails: true
  }
});

// Bulk operations
await userProfileService.bulkUserOperation({
  userIds: ['user-1', 'user-2'],
  operation: 'activate',
  reason: 'Bulk activation'
});
```

### Data Validation

#### Profile Validation
```typescript
// Automatic validation for:
// - Name length (2-100 characters)
// - Email format validation
// - Required field validation
// - Data type validation
```

#### Password Validation
```typescript
// Automatic validation for:
// - Password length (8-128 characters)
// - Password confirmation matching
// - Current password requirement
// - Password strength requirements
```

## Configuration

### Error Handling Configuration

```typescript
import { errorService } from '@/shared/services/errorHandling';

// Update retry configuration
errorService.updateRetryConfig({
  maxAttempts: 5,
  delay: 2000,
  backoffMultiplier: 2,
  maxDelay: 10000,
  retryableErrors: [
    ErrorCode.NETWORK_ERROR,
    ErrorCode.TIMEOUT,
    ErrorCode.SERVICE_UNAVAILABLE
  ]
});
```

### Service Configuration

```typescript
import { httpClient } from '@/shared/services/interceptors';

// Update HTTP client configuration
httpClient.updateConfig({
  timeout: 15000,
  retries: 3,
  enableRequestLogging: true,
  enableResponseLogging: true
});
```

## Error Events

### Custom Events

```typescript
// Listen for authentication errors
window.addEventListener('auth:token-expired', (event) => {
  // Handle token expiration
  redirectToLogin();
});

// Listen for validation errors
window.addEventListener('validation:error', (event) => {
  // Handle validation errors
  showFieldErrors(event.detail.errors);
});

// Listen for network errors
window.addEventListener('network:error', (event) => {
  // Handle network errors
  showConnectionError();
});

// Listen for server errors
window.addEventListener('server:error', (event) => {
  // Handle server errors
  showServerError();
});
```

### Notification System

```typescript
// Listen for notifications
window.addEventListener('notification:show', (event) => {
  const { type, title, message, severity, actions } = event.detail;
  
  // Show appropriate notification
  showNotification({
    type,
    title,
    message,
    severity,
    actions
  });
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

### Test Examples

```typescript
// Error handling tests
describe('Error Handling', () => {
  it('should handle validation errors', async () => {
    const error = ErrorUtils.createApiError('Validation failed', ErrorCode.VALIDATION_ERROR);
    await errorService.handleError(error);
    expect(mockNotification).toHaveBeenCalled();
  });
});

// User profile service tests
describe('User Profile Service', () => {
  it('should update profile successfully', async () => {
    const profileData = { name: 'New Name' };
    const result = await userProfileService.updateProfile(profileData);
    expect(result.name).toBe('New Name');
  });
});
```

## Best Practices

### Error Handling

1. **Always handle errors gracefully**
   ```typescript
   try {
     const result = await userProfileService.getProfile();
   } catch (error) {
     // Error is automatically handled by the service
     // User sees appropriate notification
   }
   ```

2. **Use retry logic for transient errors**
   ```typescript
   const result = await errorService.executeWithRetry(async () => {
     return await apiCall();
   });
   ```

3. **Provide context for better error handling**
   ```typescript
   const context = errorService.createErrorContext(
     '/api/users',
     'POST',
     requestData
   );
   ```

### User Profile Management

1. **Validate data before sending**
   ```typescript
   // Validation is automatic, but you can pre-validate
   const validation = validateProfileData(data);
   if (!validation.isValid) {
     showValidationErrors(validation.errors);
     return;
   }
   ```

2. **Handle loading states**
   ```typescript
   const [loading, setLoading] = useState(false);
   
   const updateProfile = async (data) => {
     setLoading(true);
     try {
       await userProfileService.updateProfile(data);
     } finally {
       setLoading(false);
     }
   };
   ```

3. **Use appropriate error handling**
   ```typescript
   try {
     await userProfileService.changePassword(passwordData);
     showSuccessMessage('Password changed successfully');
   } catch (error) {
     // Error is automatically handled
     // User sees appropriate notification
   }
   ```

## Monitoring and Analytics

### Error Metrics

```typescript
// Get error metrics
const metrics = errorService.getMetrics();
console.log('Total errors:', metrics.totalErrors);
console.log('Success rate:', metrics.successRate);

// Get error summary
const summary = errorService.getErrorSummary();
console.log('Top errors:', summary.topErrors);
console.log('Top endpoints:', summary.topEndpoints);
```

### Health Monitoring

```typescript
// Check service health
const health = errorService.getHealthStatus();
if (!health.healthy) {
  console.log('Issues:', health.issues);
  console.log('Recommendations:', health.recommendations);
}
```

## Troubleshooting

### Common Issues

1. **Validation errors not showing**
   - Check if error handlers are properly registered
   - Verify notification system is set up

2. **Retry logic not working**
   - Check retry configuration
   - Verify error is retryable

3. **Profile updates failing**
   - Check validation rules
   - Verify API endpoint configuration

### Debug Mode

```typescript
// Enable debug logging
errorService.updateConfig({
  enableRequestLogging: true,
  enableResponseLogging: true
});
```

## Migration Guide

### From Legacy Error Handling

```typescript
// Old way
try {
  const response = await fetch('/api/users');
  if (!response.ok) {
    throw new Error('Request failed');
  }
} catch (error) {
  console.error(error);
  showGenericError();
}

// New way
try {
  const users = await userProfileService.getAllUsers();
} catch (error) {
  // Error is automatically handled with:
  // - Proper error classification
  // - User-friendly messages
  // - Retry logic
  // - Error metrics
}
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
- Comprehensive error handling system
- Complete user profile service
- Full test coverage
- Enterprise-grade features
