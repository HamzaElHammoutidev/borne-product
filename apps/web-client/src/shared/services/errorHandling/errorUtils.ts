import { 
  ApiError, 
  ErrorCode, 
  ErrorSeverity, 
  ErrorContext, 
  ValidationError,
  ApiErrorResponse,
  ApiSuccessResponse,
  RetryConfig
} from './types';

/**
 * Error handling utilities for API responses and service operations
 */
export class ErrorUtils {
  /**
   * Create an API error from various sources
   */
  static createApiError(
    message: string,
    code: ErrorCode = ErrorCode.INTERNAL_SERVER_ERROR,
    status?: number,
    details?: any
  ): ApiError {
    return {
      message,
      code,
      status,
      statusText: status ? this.getStatusText(status) : undefined,
      details,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Create error from HTTP response
   */
  static createErrorFromResponse(
    response: Response,
    responseData?: any
  ): ApiError {
    const status = response.status;
    const code = this.getErrorCodeFromStatus(status);
    
    let message = responseData?.message || responseData?.error || response.statusText;
    
    // Handle validation errors
    if (status === 400 && responseData?.details) {
      message = this.formatValidationErrors(responseData.details);
    }

    return this.createApiError(message, code, status, responseData);
  }

  /**
   * Create error from exception
   */
  static createErrorFromException(
    error: Error,
    context?: Partial<ErrorContext>
  ): ApiError {
    let code = ErrorCode.INTERNAL_SERVER_ERROR;
    let message = error.message;

    // Determine error code based on error type
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      code = ErrorCode.NETWORK_ERROR;
      message = 'Network error: Unable to connect to the server';
    } else if (error.name === 'AbortError') {
      code = ErrorCode.TIMEOUT;
      message = 'Request timeout: The server took too long to respond';
    } else if (error.message.includes('401')) {
      code = ErrorCode.UNAUTHORIZED;
    } else if (error.message.includes('403')) {
      code = ErrorCode.FORBIDDEN;
    } else if (error.message.includes('404')) {
      code = ErrorCode.NOT_FOUND;
    } else if (error.message.includes('409')) {
      code = ErrorCode.CONFLICT;
    } else if (error.message.includes('429')) {
      code = ErrorCode.RATE_LIMITED;
    } else if (error.message.includes('500')) {
      code = ErrorCode.INTERNAL_SERVER_ERROR;
    }

    return {
      message,
      code,
      timestamp: new Date().toISOString(),
      path: context?.endpoint,
      method: context?.method
    };
  }

  /**
   * Get error code from HTTP status
   */
  static getErrorCodeFromStatus(status: number): ErrorCode {
    switch (status) {
      case 400:
        return ErrorCode.VALIDATION_ERROR;
      case 401:
        return ErrorCode.UNAUTHORIZED;
      case 403:
        return ErrorCode.FORBIDDEN;
      case 404:
        return ErrorCode.NOT_FOUND;
      case 409:
        return ErrorCode.CONFLICT;
      case 410:
        return ErrorCode.GONE;
      case 422:
        return ErrorCode.VALIDATION_ERROR;
      case 429:
        return ErrorCode.RATE_LIMITED;
      case 500:
        return ErrorCode.INTERNAL_SERVER_ERROR;
      case 502:
        return ErrorCode.BAD_GATEWAY;
      case 503:
        return ErrorCode.SERVICE_UNAVAILABLE;
      case 504:
        return ErrorCode.GATEWAY_TIMEOUT;
      default:
        return ErrorCode.INTERNAL_SERVER_ERROR;
    }
  }

  /**
   * Get HTTP status text
   */
  static getStatusText(status: number): string {
    const statusTexts: Record<number, string> = {
      400: 'Bad Request',
      401: 'Unauthorized',
      403: 'Forbidden',
      404: 'Not Found',
      409: 'Conflict',
      410: 'Gone',
      422: 'Unprocessable Entity',
      429: 'Too Many Requests',
      500: 'Internal Server Error',
      502: 'Bad Gateway',
      503: 'Service Unavailable',
      504: 'Gateway Timeout'
    };
    return statusTexts[status] || 'Unknown Error';
  }

  /**
   * Determine error severity
   */
  static getErrorSeverity(error: ApiError): ErrorSeverity {
    switch (error.code) {
      case ErrorCode.UNAUTHORIZED:
      case ErrorCode.FORBIDDEN:
      case ErrorCode.TOKEN_EXPIRED:
        return ErrorSeverity.HIGH;
      case ErrorCode.INTERNAL_SERVER_ERROR:
      case ErrorCode.SERVICE_UNAVAILABLE:
      case ErrorCode.DATA_CORRUPTION:
        return ErrorSeverity.CRITICAL;
      case ErrorCode.VALIDATION_ERROR:
      case ErrorCode.INVALID_INPUT:
      case ErrorCode.NOT_FOUND:
        return ErrorSeverity.MEDIUM;
      case ErrorCode.RATE_LIMITED:
      case ErrorCode.TIMEOUT:
        return ErrorSeverity.LOW;
      default:
        return ErrorSeverity.MEDIUM;
    }
  }

  /**
   * Format validation errors
   */
  static formatValidationErrors(details: ValidationError[]): string {
    if (!Array.isArray(details)) {
      return 'Validation failed';
    }

    const errors = details.map(error => {
      if (error.field && error.message) {
        return `${error.field}: ${error.message}`;
      }
      return error.message || 'Invalid value';
    });

    return errors.join(', ');
  }

  /**
   * Check if error is retryable
   */
  static isRetryable(error: ApiError, config?: RetryConfig): boolean {
    const retryableErrors = config?.retryableErrors || [
      ErrorCode.NETWORK_ERROR,
      ErrorCode.TIMEOUT,
      ErrorCode.SERVICE_UNAVAILABLE,
      ErrorCode.BAD_GATEWAY,
      ErrorCode.GATEWAY_TIMEOUT,
      ErrorCode.RATE_LIMITED
    ];

    return retryableErrors.includes(error.code);
  }

  /**
   * Calculate retry delay with exponential backoff
   */
  static calculateRetryDelay(
    attempt: number,
    config: RetryConfig
  ): number {
    const delay = config.delay * Math.pow(config.backoffMultiplier, attempt - 1);
    return Math.min(delay, config.maxDelay);
  }

  /**
   * Parse API response and handle errors
   */
  static async parseApiResponse<T>(
    response: Response
  ): Promise<ApiSuccessResponse<T>> {
    if (!response.ok) {
      let errorData: any;
      try {
        errorData = await response.json();
      } catch {
        errorData = { message: response.statusText };
      }
      
      const apiError = this.createErrorFromResponse(response, errorData);
      throw apiError;
    }

    const contentType = response.headers.get('Content-Type') || '';
    
    if (response.status === 204 || !contentType.includes('application/json')) {
      return {
        success: true,
        message: 'Operation completed successfully',
        data: null as T
      };
    }

    const data = await response.json();
    
    // Handle Java backend response format
    if (data.success !== undefined) {
      if (!data.success) {
        const apiError = this.createApiError(
          data.message || 'Request failed',
          this.getErrorCodeFromStatus(response.status),
          response.status,
          data
        );
        throw apiError;
      }
      return data as ApiSuccessResponse<T>;
    }

    // Handle direct data response
    return {
      success: true,
      message: 'Operation completed successfully',
      data: data as T
    };
  }

  /**
   * Create user-friendly error message
   */
  static getUserFriendlyMessage(error: ApiError): string {
    switch (error.code) {
      case ErrorCode.UNAUTHORIZED:
        return 'You need to log in to access this resource';
      case ErrorCode.FORBIDDEN:
        return 'You do not have permission to perform this action';
      case ErrorCode.NOT_FOUND:
        return 'The requested resource was not found';
      case ErrorCode.VALIDATION_ERROR:
        return error.message || 'Please check your input and try again';
      case ErrorCode.NETWORK_ERROR:
        return 'Network error. Please check your connection and try again';
      case ErrorCode.TIMEOUT:
        return 'Request timeout. Please try again';
      case ErrorCode.RATE_LIMITED:
        return 'Too many requests. Please wait a moment and try again';
      case ErrorCode.INTERNAL_SERVER_ERROR:
        return 'Server error. Please try again later';
      case ErrorCode.SERVICE_UNAVAILABLE:
        return 'Service temporarily unavailable. Please try again later';
      default:
        return error.message || 'An unexpected error occurred';
    }
  }

  /**
   * Log error with context
   */
  static logError(error: ApiError, context?: ErrorContext): void {
    const severity = this.getErrorSeverity(error);
    const logData = {
      error: {
        message: error.message,
        code: error.code,
        status: error.status,
        timestamp: error.timestamp
      },
      context: {
        ...context,
        timestamp: context?.timestamp || new Date().toISOString()
      },
      severity
    };

    switch (severity) {
      case ErrorSeverity.CRITICAL:
        console.error('CRITICAL ERROR:', logData);
        break;
      case ErrorSeverity.HIGH:
        console.error('HIGH SEVERITY ERROR:', logData);
        break;
      case ErrorSeverity.MEDIUM:
        console.warn('MEDIUM SEVERITY ERROR:', logData);
        break;
      case ErrorSeverity.LOW:
        console.info('LOW SEVERITY ERROR:', logData);
        break;
    }
  }

  /**
   * Check if error should be reported to monitoring service
   */
  static shouldReportError(error: ApiError): boolean {
    const reportableErrors = [
      ErrorCode.INTERNAL_SERVER_ERROR,
      ErrorCode.SERVICE_UNAVAILABLE,
      ErrorCode.BAD_GATEWAY,
      ErrorCode.GATEWAY_TIMEOUT,
      ErrorCode.DATA_CORRUPTION,
      ErrorCode.NETWORK_ERROR
    ];

    return reportableErrors.includes(error.code);
  }

  /**
   * Create error context from request
   */
  static createErrorContext(
    endpoint: string,
    method: string,
    requestBody?: any,
    queryParams?: any,
    headers?: Record<string, string>
  ): ErrorContext {
    return {
      endpoint,
      method,
      requestBody,
      queryParams,
      headers,
      timestamp: new Date().toISOString(),
      userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : undefined
    };
  }

  /**
   * Sanitize error for client display
   */
  static sanitizeErrorForClient(error: ApiError): ApiError {
    // Remove sensitive information
    const sanitizedError = { ...error };
    
    // Remove stack traces and internal details
    delete (sanitizedError as any).stack;
    delete (sanitizedError as any).internalDetails;
    
    // Sanitize message if it contains sensitive information
    if (sanitizedError.message.includes('password') || 
        sanitizedError.message.includes('token') ||
        sanitizedError.message.includes('secret')) {
      sanitizedError.message = 'An error occurred. Please try again.';
    }
    
    return sanitizedError;
  }
}
