import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { 
  ErrorUtils, 
  ErrorCode, 
  ErrorSeverity,
  errorService,
  AuthenticationErrorHandler,
  ValidationErrorHandler,
  NetworkErrorHandler,
  ServerErrorHandler
} from '../errorHandling';

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Mock window.dispatchEvent and navigator
global.window = {
  dispatchEvent: vi.fn(),
  navigator: {
    userAgent: 'Mozilla/5.0 (Test Browser)'
  }
} as any;

describe('Error Handling', () => {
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

  describe('ErrorUtils', () => {
    it('should create API error with correct properties', () => {
      const error = ErrorUtils.createApiError(
        'Test error',
        ErrorCode.VALIDATION_ERROR,
        400,
        { field: 'email' }
      );

      expect(error.message).toBe('Test error');
      expect(error.code).toBe(ErrorCode.VALIDATION_ERROR);
      expect(error.status).toBe(400);
      expect(error.details).toEqual({ field: 'email' });
      expect(error.timestamp).toBeDefined();
    });

    it('should create error from HTTP response', async () => {
      const mockResponse = {
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        headers: new Headers({ 'Content-Type': 'application/json' }),
        json: () => Promise.resolve({ message: 'Invalid token' })
      };

      const error = ErrorUtils.createErrorFromResponse(mockResponse as any, { message: 'Invalid token' });

      expect(error.message).toBe('Invalid token');
      expect(error.code).toBe(ErrorCode.UNAUTHORIZED);
      expect(error.status).toBe(401);
    });

    it('should create error from exception', () => {
      const exception = new Error('Network error');
      const context = { endpoint: '/api/test', method: 'GET' };

      const error = ErrorUtils.createErrorFromException(exception, context);

      expect(error.message).toBe('Network error');
      expect(error.code).toBe(ErrorCode.INTERNAL_SERVER_ERROR);
      expect(error.path).toBe('/api/test');
      expect(error.method).toBe('GET');
    });

    it('should get correct error code from status', () => {
      expect(ErrorUtils.getErrorCodeFromStatus(400)).toBe(ErrorCode.VALIDATION_ERROR);
      expect(ErrorUtils.getErrorCodeFromStatus(401)).toBe(ErrorCode.UNAUTHORIZED);
      expect(ErrorUtils.getErrorCodeFromStatus(403)).toBe(ErrorCode.FORBIDDEN);
      expect(ErrorUtils.getErrorCodeFromStatus(404)).toBe(ErrorCode.NOT_FOUND);
      expect(ErrorUtils.getErrorCodeFromStatus(500)).toBe(ErrorCode.INTERNAL_SERVER_ERROR);
    });

    it('should determine correct error severity', () => {
      const authError = ErrorUtils.createApiError('Unauthorized', ErrorCode.UNAUTHORIZED);
      const serverError = ErrorUtils.createApiError('Server error', ErrorCode.INTERNAL_SERVER_ERROR);
      const validationError = ErrorUtils.createApiError('Validation error', ErrorCode.VALIDATION_ERROR);

      expect(ErrorUtils.getErrorSeverity(authError)).toBe(ErrorSeverity.HIGH);
      expect(ErrorUtils.getErrorSeverity(serverError)).toBe(ErrorSeverity.CRITICAL);
      expect(ErrorUtils.getErrorSeverity(validationError)).toBe(ErrorSeverity.MEDIUM);
    });

    it('should format validation errors correctly', () => {
      const validationErrors = [
        { field: 'email', message: 'Invalid email format' },
        { field: 'password', message: 'Password too short' }
      ];

      const formatted = ErrorUtils.formatValidationErrors(validationErrors);
      expect(formatted).toBe('email: Invalid email format, password: Password too short');
    });

    it('should check if error is retryable', () => {
      const networkError = ErrorUtils.createApiError('Network error', ErrorCode.NETWORK_ERROR);
      const validationError = ErrorUtils.createApiError('Validation error', ErrorCode.VALIDATION_ERROR);

      expect(ErrorUtils.isRetryable(networkError)).toBe(true);
      expect(ErrorUtils.isRetryable(validationError)).toBe(false);
    });

    it('should calculate retry delay with exponential backoff', () => {
      const config = {
        maxAttempts: 3,
        delay: 1000,
        backoffMultiplier: 2,
        maxDelay: 10000,
        retryableErrors: [ErrorCode.NETWORK_ERROR]
      };

      expect(ErrorUtils.calculateRetryDelay(1, config)).toBe(1000);
      expect(ErrorUtils.calculateRetryDelay(2, config)).toBe(2000);
      expect(ErrorUtils.calculateRetryDelay(3, config)).toBe(4000);
    });

    it('should parse API response correctly', async () => {
      const mockResponse = {
        ok: true,
        status: 200,
        headers: new Headers({ 'Content-Type': 'application/json' }),
        json: () => Promise.resolve({ success: true, data: { user: 'test' } })
      };

      const result = await ErrorUtils.parseApiResponse(mockResponse as any);
      expect(result.success).toBe(true);
      expect(result.data).toEqual({ user: 'test' });
    });

    it('should get user-friendly error messages', () => {
      const unauthorizedError = ErrorUtils.createApiError('Unauthorized', ErrorCode.UNAUTHORIZED);
      const networkError = ErrorUtils.createApiError('Network error', ErrorCode.NETWORK_ERROR);
      const validationError = ErrorUtils.createApiError('Validation error', ErrorCode.VALIDATION_ERROR);

      expect(ErrorUtils.getUserFriendlyMessage(unauthorizedError)).toBe('You need to log in to access this resource');
      expect(ErrorUtils.getUserFriendlyMessage(networkError)).toBe('Network error. Please check your connection and try again');
      expect(ErrorUtils.getUserFriendlyMessage(validationError)).toBe('Validation error');
    });

    it('should sanitize error for client', () => {
      const error = ErrorUtils.createApiError('password is invalid', ErrorCode.VALIDATION_ERROR);
      error.details = { stack: 'sensitive stack trace', internalDetails: 'internal info' };

      const sanitized = ErrorUtils.sanitizeErrorForClient(error);
      expect(sanitized.message).toBe('An error occurred. Please try again.');
      expect(sanitized).not.toHaveProperty('stack');
      expect(sanitized).not.toHaveProperty('internalDetails');
    });
  });

  describe('Error Handlers', () => {
    describe('AuthenticationErrorHandler', () => {
      it('should handle unauthorized errors', async () => {
        const handler = new AuthenticationErrorHandler();
        const error = ErrorUtils.createApiError('Unauthorized', ErrorCode.UNAUTHORIZED);

        expect(handler.canHandle(error)).toBe(true);

        await handler.handle(error);

        expect(global.window.dispatchEvent).toHaveBeenCalledWith(
          expect.objectContaining({
            type: 'auth:token-expired'
          })
        );
      });

      it('should handle forbidden errors', async () => {
        const handler = new AuthenticationErrorHandler();
        const error = ErrorUtils.createApiError('Forbidden', ErrorCode.FORBIDDEN);

        expect(handler.canHandle(error)).toBe(true);

        await handler.handle(error);

        expect(global.window.dispatchEvent).toHaveBeenCalledWith(
          expect.objectContaining({
            type: 'auth:access-denied'
          })
        );
      });
    });

    describe('ValidationErrorHandler', () => {
      it('should handle validation errors', async () => {
        const handler = new ValidationErrorHandler();
        const error = ErrorUtils.createApiError('Validation failed', ErrorCode.VALIDATION_ERROR);

        expect(handler.canHandle(error)).toBe(true);

        await handler.handle(error);

        expect(global.window.dispatchEvent).toHaveBeenCalledWith(
          expect.objectContaining({
            type: 'validation:error'
          })
        );
      });
    });

    describe('NetworkErrorHandler', () => {
      it('should handle network errors', async () => {
        const handler = new NetworkErrorHandler();
        const error = ErrorUtils.createApiError('Network error', ErrorCode.NETWORK_ERROR);

        expect(handler.canHandle(error)).toBe(true);

        await handler.handle(error);

        expect(global.window.dispatchEvent).toHaveBeenCalledWith(
          expect.objectContaining({
            type: 'network:error'
          })
        );
      });
    });

    describe('ServerErrorHandler', () => {
      it('should handle server errors', async () => {
        const handler = new ServerErrorHandler();
        const error = ErrorUtils.createApiError('Server error', ErrorCode.INTERNAL_SERVER_ERROR);

        expect(handler.canHandle(error)).toBe(true);

        await handler.handle(error);

        expect(global.window.dispatchEvent).toHaveBeenCalledWith(
          expect.objectContaining({
            type: 'server:error'
          })
        );
      });
    });
  });

  describe('Error Service', () => {
    it('should handle errors with comprehensive processing', async () => {
      const error = ErrorUtils.createApiError('Test error', ErrorCode.VALIDATION_ERROR);
      const context = { endpoint: '/api/test', method: 'POST' };

      await errorService.handleError(error, context);

      // Should have updated metrics
      const metrics = errorService.getMetrics();
      expect(metrics.totalErrors).toBeGreaterThan(0);
      expect(metrics.errorsByCode[ErrorCode.VALIDATION_ERROR]).toBeGreaterThan(0);
    });

    it('should execute operations with retry logic', async () => {
      let attemptCount = 0;
      const operation = async () => {
        attemptCount++;
        if (attemptCount < 3) {
          throw ErrorUtils.createApiError('Network error', ErrorCode.NETWORK_ERROR);
        }
        return 'success';
      };

      const result = await errorService.executeWithRetry(operation);

      expect(result).toBe('success');
      expect(attemptCount).toBe(3);
    });

    it('should not retry non-retryable errors', async () => {
      let attemptCount = 0;
      const operation = async () => {
        attemptCount++;
        throw ErrorUtils.createApiError('Validation error', ErrorCode.VALIDATION_ERROR);
      };

      await expect(errorService.executeWithRetry(operation)).rejects.toThrow();
      expect(attemptCount).toBe(1);
    });

    it('should update retry configuration', () => {
      const newConfig = { maxAttempts: 5, delay: 2000 };
      errorService.updateRetryConfig(newConfig);

      const config = errorService.getRetryConfig();
      expect(config.maxAttempts).toBe(5);
      expect(config.delay).toBe(2000);
    });

    it('should provide error summary', () => {
      // Generate some test errors
      const errors = [
        ErrorUtils.createApiError('Error 1', ErrorCode.VALIDATION_ERROR),
        ErrorUtils.createApiError('Error 2', ErrorCode.VALIDATION_ERROR),
        ErrorUtils.createApiError('Error 3', ErrorCode.NETWORK_ERROR)
      ];

      errors.forEach(error => {
        errorService.handleError(error, { endpoint: '/api/test', method: 'GET' });
      });

      const summary = errorService.getErrorSummary();
      expect(summary.totalErrors).toBeGreaterThan(0);
      expect(summary.topErrors).toBeDefined();
      expect(summary.topEndpoints).toBeDefined();
    });

    it('should check health status', () => {
      const health = errorService.getHealthStatus();
      expect(health.healthy).toBeDefined();
      expect(health.issues).toBeDefined();
      expect(health.recommendations).toBeDefined();
    });

    it('should create error context', () => {
      const context = errorService.createErrorContext(
        '/api/test',
        'POST',
        { data: 'test' },
        { page: 1 },
        { 'Content-Type': 'application/json' }
      );

      expect(context.endpoint).toBe('/api/test');
      expect(context.method).toBe('POST');
      expect(context.requestBody).toEqual({ data: 'test' });
      expect(context.queryParams).toEqual({ page: 1 });
      expect(context.headers).toEqual({ 'Content-Type': 'application/json' });
    });
  });
});
