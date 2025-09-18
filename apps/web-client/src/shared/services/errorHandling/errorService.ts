import { 
  ApiError, 
  ErrorCode, 
  ErrorContext, 
  ErrorSeverity,
  RetryConfig,
  ErrorMetrics,
  ErrorRecoveryStrategy
} from './types';
import { ErrorUtils } from './errorUtils';
import { errorHandlerRegistry } from './errorHandlers';

/**
 * Enterprise Error Service
 * Provides comprehensive error handling, retry logic, and error recovery
 */
class ErrorService {
  private metrics: ErrorMetrics = {
    totalErrors: 0,
    errorsByCode: {} as Record<ErrorCode, number>,
    errorsBySeverity: {} as Record<ErrorSeverity, number>,
    errorsByEndpoint: {},
    averageRecoveryTime: 0,
    successRate: 100
  };

  private retryConfig: RetryConfig = {
    maxAttempts: 3,
    delay: 1000,
    backoffMultiplier: 2,
    maxDelay: 10000,
    retryableErrors: [
      ErrorCode.NETWORK_ERROR,
      ErrorCode.TIMEOUT,
      ErrorCode.SERVICE_UNAVAILABLE,
      ErrorCode.BAD_GATEWAY,
      ErrorCode.GATEWAY_TIMEOUT,
      ErrorCode.RATE_LIMITED
    ]
  };

  private recoveryStrategies: ErrorRecoveryStrategy[] = [];

  /**
   * Handle error with comprehensive processing
   */
  async handleError(
    error: ApiError | Error,
    context?: ErrorContext
  ): Promise<void> {
    const apiError = this.normalizeError(error);
    const errorContext = this.enhanceContext(context, apiError);

    // Update metrics
    this.updateMetrics(apiError, errorContext);

    // Log error
    ErrorUtils.logError(apiError, errorContext);

    // Handle error through registry
    await errorHandlerRegistry.handleError(apiError, errorContext);

    // Attempt recovery if possible
    await this.attemptRecovery(apiError, errorContext);
  }

  /**
   * Execute operation with retry logic
   */
  async executeWithRetry<T>(
    operation: () => Promise<T>,
    context?: ErrorContext,
    customRetryConfig?: Partial<RetryConfig>
  ): Promise<T> {
    const config = { ...this.retryConfig, ...customRetryConfig };
    let lastError: ApiError | null = null;

    for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
      try {
        const result = await operation();
        
        // Update success rate
        this.updateSuccessRate(true);
        
        return result;
      } catch (error) {
        lastError = this.normalizeError(error);
        
        // Update success rate
        this.updateSuccessRate(false);
        
        // Check if error is retryable
        if (!ErrorUtils.isRetryable(lastError, config) || attempt === config.maxAttempts) {
          await this.handleError(lastError, context);
          throw lastError;
        }

        // Calculate delay and wait
        const delay = ErrorUtils.calculateRetryDelay(attempt, config);
        console.log(`Retry attempt ${attempt}/${config.maxAttempts} after ${delay}ms`);
        
        await this.delay(delay);
      }
    }

    throw lastError || ErrorUtils.createApiError('Operation failed after all retry attempts');
  }

  /**
   * Execute operation with error handling
   */
  async executeWithErrorHandling<T>(
    operation: () => Promise<T>,
    context?: ErrorContext
  ): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      await this.handleError(error, context);
      throw error;
    }
  }

  /**
   * Parse API response with error handling
   */
  async parseResponse<T>(
    response: Response,
    context?: ErrorContext
  ): Promise<T> {
    try {
      return await ErrorUtils.parseApiResponse<T>(response);
    } catch (error) {
      const apiError = this.normalizeError(error);
      const errorContext = this.enhanceContext(context, apiError);
      
      await this.handleError(apiError, errorContext);
      throw apiError;
    }
  }

  /**
   * Normalize error to ApiError format
   */
  private normalizeError(error: ApiError | Error): ApiError {
    if ('code' in error && 'status' in error) {
      return error as ApiError;
    }

    return ErrorUtils.createErrorFromException(error as Error);
  }

  /**
   * Enhance error context with additional information
   */
  private enhanceContext(context: ErrorContext | undefined, error: ApiError): ErrorContext {
    const enhancedContext: ErrorContext = {
      timestamp: new Date().toISOString(),
      ...context
    };

    // Add error-specific context
    if (error.path) {
      enhancedContext.endpoint = error.path;
    }
    if (error.method) {
      enhancedContext.method = error.method;
    }

    return enhancedContext;
  }

  /**
   * Update error metrics
   */
  private updateMetrics(error: ApiError, context: ErrorContext): void {
    this.metrics.totalErrors++;
    
    // Update errors by code
    this.metrics.errorsByCode[error.code] = (this.metrics.errorsByCode[error.code] || 0) + 1;
    
    // Update errors by severity
    const severity = ErrorUtils.getErrorSeverity(error);
    this.metrics.errorsBySeverity[severity] = (this.metrics.errorsBySeverity[severity] || 0) + 1;
    
    // Update errors by endpoint
    if (context.endpoint) {
      this.metrics.errorsByEndpoint[context.endpoint] = 
        (this.metrics.errorsByEndpoint[context.endpoint] || 0) + 1;
    }
  }

  /**
   * Update success rate
   */
  private updateSuccessRate(success: boolean): void {
    // Simple moving average calculation
    const currentRate = this.metrics.successRate;
    const newRate = success ? 100 : 0;
    this.metrics.successRate = (currentRate * 0.9) + (newRate * 0.1);
  }

  /**
   * Attempt error recovery
   */
  private async attemptRecovery(error: ApiError, context: ErrorContext): Promise<void> {
    for (const strategy of this.recoveryStrategies) {
      if (strategy.canRecover(error)) {
        try {
          await strategy.recover(error, context);
          console.log('Error recovery successful');
          break;
        } catch (recoveryError) {
          console.error('Error recovery failed:', recoveryError);
        }
      }
    }
  }

  /**
   * Add recovery strategy
   */
  addRecoveryStrategy(strategy: ErrorRecoveryStrategy): void {
    this.recoveryStrategies.push(strategy);
  }

  /**
   * Remove recovery strategy
   */
  removeRecoveryStrategy(strategy: ErrorRecoveryStrategy): void {
    const index = this.recoveryStrategies.indexOf(strategy);
    if (index > -1) {
      this.recoveryStrategies.splice(index, 1);
    }
  }

  /**
   * Update retry configuration
   */
  updateRetryConfig(config: Partial<RetryConfig>): void {
    this.retryConfig = { ...this.retryConfig, ...config };
  }

  /**
   * Get current retry configuration
   */
  getRetryConfig(): RetryConfig {
    return { ...this.retryConfig };
  }

  /**
   * Get error metrics
   */
  getMetrics(): ErrorMetrics {
    return { ...this.metrics };
  }

  /**
   * Reset metrics
   */
  resetMetrics(): void {
    this.metrics = {
      totalErrors: 0,
      errorsByCode: {} as Record<ErrorCode, number>,
      errorsBySeverity: {} as Record<ErrorSeverity, number>,
      errorsByEndpoint: {},
      averageRecoveryTime: 0,
      successRate: 100
    };
  }

  /**
   * Get error summary
   */
  getErrorSummary(): {
    totalErrors: number;
    topErrors: Array<{ code: ErrorCode; count: number }>;
    topEndpoints: Array<{ endpoint: string; count: number }>;
    successRate: number;
  } {
    const topErrors = Object.entries(this.metrics.errorsByCode)
      .map(([code, count]) => ({ code: code as ErrorCode, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const topEndpoints = Object.entries(this.metrics.errorsByEndpoint)
      .map(([endpoint, count]) => ({ endpoint, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      totalErrors: this.metrics.totalErrors,
      topErrors,
      topEndpoints,
      successRate: this.metrics.successRate
    };
  }

  /**
   * Check if error rate is high
   */
  isErrorRateHigh(threshold: number = 10): boolean {
    return this.metrics.totalErrors > threshold;
  }

  /**
   * Get health status
   */
  getHealthStatus(): {
    healthy: boolean;
    issues: string[];
    recommendations: string[];
  } {
    const issues: string[] = [];
    const recommendations: string[] = [];

    // Check success rate
    if (this.metrics.successRate < 90) {
      issues.push('Low success rate');
      recommendations.push('Investigate recent errors and improve error handling');
    }

    // Check for critical errors
    const criticalErrors = this.metrics.errorsBySeverity[ErrorSeverity.CRITICAL] || 0;
    if (criticalErrors > 0) {
      issues.push('Critical errors detected');
      recommendations.push('Address critical errors immediately');
    }

    // Check for high error rate
    if (this.isErrorRateHigh()) {
      issues.push('High error rate');
      recommendations.push('Review error patterns and implement fixes');
    }

    return {
      healthy: issues.length === 0,
      issues,
      recommendations
    };
  }

  /**
   * Delay execution
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Create error context from request
   */
  createErrorContext(
    endpoint: string,
    method: string,
    requestBody?: any,
    queryParams?: any,
    headers?: Record<string, string>
  ): ErrorContext {
    return ErrorUtils.createErrorContext(endpoint, method, requestBody, queryParams, headers);
  }

  /**
   * Sanitize error for client
   */
  sanitizeError(error: ApiError): ApiError {
    return ErrorUtils.sanitizeErrorForClient(error);
  }
}

// Export singleton instance
export const errorService = new ErrorService();
export default errorService;
