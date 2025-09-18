import { 
  ApiError, 
  ErrorCode, 
  ErrorSeverity, 
  ErrorContext, 
  ErrorHandler,
  ErrorNotification,
  ErrorAction
} from './types';
import { ErrorUtils } from './errorUtils';

/**
 * Base error handler class
 */
abstract class BaseErrorHandler implements ErrorHandler {
  abstract handle(error: ApiError, context?: ErrorContext): Promise<void>;
  abstract canHandle(error: ApiError): boolean;
}

/**
 * Authentication error handler
 */
export class AuthenticationErrorHandler extends BaseErrorHandler {
  canHandle(error: ApiError): boolean {
    return [
      ErrorCode.UNAUTHORIZED,
      ErrorCode.FORBIDDEN,
      ErrorCode.TOKEN_EXPIRED,
      ErrorCode.INVALID_CREDENTIALS
    ].includes(error.code);
  }

  async handle(error: ApiError, context?: ErrorContext): Promise<void> {
    ErrorUtils.logError(error, context);

    switch (error.code) {
      case ErrorCode.UNAUTHORIZED:
      case ErrorCode.TOKEN_EXPIRED:
        await this.handleUnauthorized(error, context);
        break;
      case ErrorCode.FORBIDDEN:
        await this.handleForbidden(error, context);
        break;
      case ErrorCode.INVALID_CREDENTIALS:
        await this.handleInvalidCredentials(error, context);
        break;
    }
  }

  private async handleUnauthorized(error: ApiError, context?: ErrorContext): Promise<void> {
    // Clear authentication state
    if (typeof window !== 'undefined') {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      sessionStorage.clear();
    }

    // Dispatch token expired event
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('auth:token-expired', {
        detail: { error, context }
      }));
    }

    // Show notification
    this.showNotification({
      type: 'toast',
      title: 'Session Expired',
      message: 'Your session has expired. Please log in again.',
      severity: ErrorSeverity.HIGH,
      duration: 5000,
      actions: [{
        label: 'Login',
        action: () => {
          window.location.href = '/login';
        },
        type: 'primary'
      }]
    });
  }

  private async handleForbidden(error: ApiError, context?: ErrorContext): Promise<void> {
    // Dispatch access denied event
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('auth:access-denied', {
        detail: { error, context }
      }));
    }

    // Show notification
    this.showNotification({
      type: 'toast',
      title: 'Access Denied',
      message: 'You do not have permission to perform this action.',
      severity: ErrorSeverity.MEDIUM,
      duration: 4000
    });
  }

  private async handleInvalidCredentials(error: ApiError, context?: ErrorContext): Promise<void> {
    // Show notification
    this.showNotification({
      type: 'toast',
      title: 'Invalid Credentials',
      message: 'Please check your email and password and try again.',
      severity: ErrorSeverity.MEDIUM,
      duration: 4000
    });
  }

  private showNotification(notification: ErrorNotification): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('notification:show', {
        detail: notification
      }));
    }
  }
}

/**
 * Validation error handler
 */
export class ValidationErrorHandler extends BaseErrorHandler {
  canHandle(error: ApiError): boolean {
    return [
      ErrorCode.VALIDATION_ERROR,
      ErrorCode.INVALID_INPUT,
      ErrorCode.MISSING_REQUIRED_FIELD,
      ErrorCode.INVALID_FORMAT
    ].includes(error.code);
  }

  async handle(error: ApiError, context?: ErrorContext): Promise<void> {
    ErrorUtils.logError(error, context);

    // Show validation error notification
    this.showNotification({
      type: 'toast',
      title: 'Validation Error',
      message: ErrorUtils.getUserFriendlyMessage(error),
      severity: ErrorSeverity.MEDIUM,
      duration: 4000
    });

    // Dispatch validation error event
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('validation:error', {
        detail: { error, context }
      }));
    }
  }

  private showNotification(notification: ErrorNotification): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('notification:show', {
        detail: notification
      }));
    }
  }
}

/**
 * Network error handler
 */
export class NetworkErrorHandler extends BaseErrorHandler {
  canHandle(error: ApiError): boolean {
    return [
      ErrorCode.NETWORK_ERROR,
      ErrorCode.TIMEOUT,
      ErrorCode.CONNECTION_ERROR
    ].includes(error.code);
  }

  async handle(error: ApiError, context?: ErrorContext): Promise<void> {
    ErrorUtils.logError(error, context);

    // Dispatch network error event
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('network:error', {
        detail: { error, context }
      }));
    }

    // Show notification
    this.showNotification({
      type: 'toast',
      title: 'Connection Error',
      message: ErrorUtils.getUserFriendlyMessage(error),
      severity: ErrorSeverity.MEDIUM,
      duration: 5000,
      actions: [{
        label: 'Retry',
        action: () => {
          // Retry logic would be implemented by the calling service
          window.dispatchEvent(new CustomEvent('network:retry', {
            detail: { error, context }
          }));
        },
        type: 'primary'
      }]
    });
  }

  private showNotification(notification: ErrorNotification): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('notification:show', {
        detail: notification
      }));
    }
  }
}

/**
 * Server error handler
 */
export class ServerErrorHandler extends BaseErrorHandler {
  canHandle(error: ApiError): boolean {
    return [
      ErrorCode.INTERNAL_SERVER_ERROR,
      ErrorCode.SERVICE_UNAVAILABLE,
      ErrorCode.BAD_GATEWAY,
      ErrorCode.GATEWAY_TIMEOUT
    ].includes(error.code);
  }

  async handle(error: ApiError, context?: ErrorContext): Promise<void> {
    ErrorUtils.logError(error, context);

    // Report to monitoring service if needed
    if (ErrorUtils.shouldReportError(error)) {
      await this.reportToMonitoring(error, context);
    }

    // Dispatch server error event
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('server:error', {
        detail: { error, context }
      }));
    }

    // Show notification
    this.showNotification({
      type: 'toast',
      title: 'Server Error',
      message: ErrorUtils.getUserFriendlyMessage(error),
      severity: ErrorSeverity.HIGH,
      duration: 6000,
      actions: [{
        label: 'Report Issue',
        action: () => {
          this.reportIssue(error, context);
        },
        type: 'secondary'
      }]
    });
  }

  private async reportToMonitoring(error: ApiError, context?: ErrorContext): Promise<void> {
    try {
      // In a real application, this would send to a monitoring service
      console.log('Reporting error to monitoring service:', {
        error: ErrorUtils.sanitizeErrorForClient(error),
        context
      });
    } catch (reportingError) {
      console.error('Failed to report error to monitoring service:', reportingError);
    }
  }

  private reportIssue(error: ApiError, context?: ErrorContext): void {
    // Open issue reporting interface
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('support:report-issue', {
        detail: { error, context }
      }));
    }
  }

  private showNotification(notification: ErrorNotification): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('notification:show', {
        detail: notification
      }));
    }
  }
}

/**
 * Rate limiting error handler
 */
export class RateLimitErrorHandler extends BaseErrorHandler {
  canHandle(error: ApiError): boolean {
    return [
      ErrorCode.RATE_LIMITED,
      ErrorCode.TOO_MANY_REQUESTS
    ].includes(error.code);
  }

  async handle(error: ApiError, context?: ErrorContext): Promise<void> {
    ErrorUtils.logError(error, context);

    // Dispatch rate limit event
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('rate-limit:exceeded', {
        detail: { error, context }
      }));
    }

    // Show notification
    this.showNotification({
      type: 'toast',
      title: 'Rate Limit Exceeded',
      message: ErrorUtils.getUserFriendlyMessage(error),
      severity: ErrorSeverity.LOW,
      duration: 3000
    });
  }

  private showNotification(notification: ErrorNotification): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('notification:show', {
        detail: notification
      }));
    }
  }
}

/**
 * Resource error handler
 */
export class ResourceErrorHandler extends BaseErrorHandler {
  canHandle(error: ApiError): boolean {
    return [
      ErrorCode.NOT_FOUND,
      ErrorCode.ALREADY_EXISTS,
      ErrorCode.CONFLICT,
      ErrorCode.GONE
    ].includes(error.code);
  }

  async handle(error: ApiError, context?: ErrorContext): Promise<void> {
    ErrorUtils.logError(error, context);

    // Dispatch resource error event
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('resource:error', {
        detail: { error, context }
      }));
    }

    // Show notification
    this.showNotification({
      type: 'toast',
      title: this.getErrorTitle(error),
      message: ErrorUtils.getUserFriendlyMessage(error),
      severity: ErrorSeverity.MEDIUM,
      duration: 4000
    });
  }

  private getErrorTitle(error: ApiError): string {
    switch (error.code) {
      case ErrorCode.NOT_FOUND:
        return 'Resource Not Found';
      case ErrorCode.ALREADY_EXISTS:
        return 'Resource Already Exists';
      case ErrorCode.CONFLICT:
        return 'Resource Conflict';
      case ErrorCode.GONE:
        return 'Resource No Longer Available';
      default:
        return 'Resource Error';
    }
  }

  private showNotification(notification: ErrorNotification): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('notification:show', {
        detail: notification
      }));
    }
  }
}

/**
 * Default error handler for unhandled errors
 */
export class DefaultErrorHandler extends BaseErrorHandler {
  canHandle(error: ApiError): boolean {
    return true; // Can handle any error
  }

  async handle(error: ApiError, context?: ErrorContext): Promise<void> {
    ErrorUtils.logError(error, context);

    // Show generic error notification
    this.showNotification({
      type: 'toast',
      title: 'Error',
      message: ErrorUtils.getUserFriendlyMessage(error),
      severity: ErrorUtils.getErrorSeverity(error),
      duration: 4000
    });

    // Dispatch generic error event
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('error:generic', {
        detail: { error, context }
      }));
    }
  }

  private showNotification(notification: ErrorNotification): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('notification:show', {
        detail: notification
      }));
    }
  }
}

/**
 * Error handler registry
 */
export class ErrorHandlerRegistry {
  private handlers: ErrorHandler[] = [];

  constructor() {
    this.registerDefaultHandlers();
  }

  private registerDefaultHandlers(): void {
    this.handlers.push(
      new AuthenticationErrorHandler(),
      new ValidationErrorHandler(),
      new NetworkErrorHandler(),
      new ServerErrorHandler(),
      new RateLimitErrorHandler(),
      new ResourceErrorHandler(),
      new DefaultErrorHandler() // Must be last
    );
  }

  register(handler: ErrorHandler): void {
    this.handlers.unshift(handler); // Add to beginning for priority
  }

  unregister(handler: ErrorHandler): void {
    const index = this.handlers.indexOf(handler);
    if (index > -1) {
      this.handlers.splice(index, 1);
    }
  }

  async handleError(error: ApiError, context?: ErrorContext): Promise<void> {
    for (const handler of this.handlers) {
      if (handler.canHandle(error)) {
        try {
          await handler.handle(error, context);
          break; // Stop after first handler processes the error
        } catch (handlerError) {
          console.error('Error handler failed:', handlerError);
          // Continue to next handler
        }
      }
    }
  }

  getHandlers(): ErrorHandler[] {
    return [...this.handlers];
  }
}

// Export singleton instance
export const errorHandlerRegistry = new ErrorHandlerRegistry();
