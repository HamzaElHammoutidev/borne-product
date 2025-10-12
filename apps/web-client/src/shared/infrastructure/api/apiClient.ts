/**
 * Enterprise-Grade API Client Infrastructure
 * 
 * Features:
 * - Request/Response interceptors
 * - Automatic retry with exponential backoff
 * - Request cancellation and deduplication
 * - Request/Response logging and monitoring
 * - Rate limiting and throttling
 * - Request queue for offline support
 */

import axios, { 
  AxiosInstance, 
  AxiosRequestConfig, 
  AxiosResponse, 
  AxiosError,
  InternalAxiosRequestConfig 
} from 'axios';
import { toast } from 'sonner';
import userDataService from '@/shared/services/userDataService';
import { apiMonitor } from './apiMonitor';
import { rateLimiter } from './rateLimiter';
import { requestQueue } from './requestQueue';

// Request metadata for tracking
interface RequestMetadata {
  startTime: number;
  attemptCount: number;
  requestId: string;
  endpoint: string;
}

// Extended Axios config with custom options
interface EnhancedAxiosConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
  _skipAuth?: boolean;
  _skipRateLimit?: boolean;
  _priority?: 'high' | 'medium' | 'low';
  _timeout?: number;
  metadata?: RequestMetadata;
}

class EnterpriseApiClient {
  private axiosInstance: AxiosInstance;
  private pendingRequests: Map<string, AbortController> = new Map();
  private requestIdCounter = 0;
  
  constructor() {
    // Create axios instance with base config
    this.axiosInstance = axios.create({
      baseURL: import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
      timeout: 30000, // 30 seconds default
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    this.setupRequestInterceptors();
    this.setupResponseInterceptors();
  }
  
  /**
   * Setup request interceptors
   */
  private setupRequestInterceptors(): void {
    this.axiosInstance.interceptors.request.use(
      async (config: InternalAxiosRequestConfig) => {
        const enhancedConfig = config as EnhancedAxiosConfig;
        
        // Generate unique request ID
        const reqId = this.generateRequestId();
        enhancedConfig.metadata = {
          startTime: Date.now(),
          attemptCount: 0,
          requestId: reqId,
          endpoint: config.url || 'unknown',
        };
        
        // Add correlation ID for distributed tracing
        config.headers['X-Request-ID'] = reqId;
        config.headers['X-Correlation-ID'] = this.getCorrelationId();
        
        // Add authentication token
        if (!enhancedConfig._skipAuth) {
          const authToken = userDataService.getToken();
          if (authToken) {
            config.headers.Authorization = `Bearer ${authToken}`;
          }
        }
        
        // Add enterprise ID header
        const enterpriseId = userDataService.getEnterpriseId();
        if (enterpriseId) {
          config.headers['X-Enterprise-ID'] = enterpriseId;
        }
        
        // Check rate limiting (unless explicitly skipped)
        if (!enhancedConfig._skipRateLimit) {
          const rateLimitResult = await rateLimiter.checkLimit(
            config.url || '',
            config.method || 'GET'
          );
          
          if (!rateLimitResult.allowed) {
            const error = new Error(`Rate limit exceeded. Retry after ${rateLimitResult.retryAfter}ms`);
            (error as any).isRateLimitError = true;
            (error as any).retryAfter = rateLimitResult.retryAfter;
            return Promise.reject(error);
          }
        }
        
        // Setup request cancellation
        const abortController = new AbortController();
        const requestKey = this.getRequestKey(config);
        
        // Cancel previous identical request (deduplication)
        if (this.pendingRequests.has(requestKey)) {
          this.pendingRequests.get(requestKey)?.abort();
        }
        
        this.pendingRequests.set(requestKey, abortController);
        config.signal = abortController.signal;
        
        // Log request
        apiMonitor.logRequest({
          requestId: reqId,
          method: (config.method || 'GET').toUpperCase(),
          url: config.url || '',
          headers: this.sanitizeHeaders(config.headers),
          timestamp: new Date().toISOString(),
        });
        
        return config;
      },
      (err: AxiosError) => {
        apiMonitor.logError(err, 'REQUEST_INTERCEPTOR');
        return Promise.reject(err);
      }
    );
  }
  
  /**
   * Setup response interceptors
   */
  private setupResponseInterceptors(): void {
    this.axiosInstance.interceptors.response.use(
      (response: AxiosResponse) => {
        const config = response.config as EnhancedAxiosConfig;
        const reqMetadata = config.metadata;
        
        // Calculate response time
        const respTime = reqMetadata ? Date.now() - reqMetadata.startTime : 0;
        
        // Remove from pending requests
        const requestKey = this.getRequestKey(config);
        this.pendingRequests.delete(requestKey);
        
        // Log successful response
        apiMonitor.logResponse({
          requestId: reqMetadata?.requestId || 'unknown',
          status: response.status,
          statusText: response.statusText,
          responseTime: respTime,
          dataSize: JSON.stringify(response.data).length,
          timestamp: new Date().toISOString(),
        });
        
        // Track metrics
        apiMonitor.trackMetric({
          endpoint: reqMetadata?.endpoint || 'unknown',
          method: (config.method || 'GET').toUpperCase(),
          duration: respTime,
          status: response.status,
          success: true,
        });
        
        return response;
      },
      async (err: AxiosError) => {
        const config = err.config as EnhancedAxiosConfig;
        const reqMetadata = config?.metadata;
        
        // Calculate response time
        const respTime = reqMetadata ? Date.now() - reqMetadata.startTime : 0;
        
        // Remove from pending requests
        if (config) {
          const requestKey = this.getRequestKey(config);
          this.pendingRequests.delete(requestKey);
        }
        
        // Handle specific error cases
        await this.handleErrorResponse(err, config);
        
        // Log error response
        apiMonitor.logResponse({
          requestId: reqMetadata?.requestId || 'unknown',
          status: err.response?.status || 0,
          statusText: err.message,
          responseTime: respTime,
          error: err.message,
          timestamp: new Date().toISOString(),
        });
        
        // Track error metrics
        apiMonitor.trackMetric({
          endpoint: reqMetadata?.endpoint || 'unknown',
          method: (config?.method || 'GET').toUpperCase(),
          duration: respTime,
          status: err.response?.status || 0,
          success: false,
          errorType: this.getErrorType(err),
        });
        
        return Promise.reject(err);
      }
    );
  }
  
  /**
   * Handle error responses with retry logic
   */
  private async handleErrorResponse(
    error: AxiosError,
    config?: EnhancedAxiosConfig
  ): Promise<void> {
    if (!config) return;
    
    const statusCode = error.response?.status;
    
    // Handle 401 - Unauthorized (token refresh)
    if (statusCode === 401 && !config._retry) {
      config._retry = true;
      
      try {
        // Attempt to refresh token
        const refreshed = await this.refreshAuthToken();
        
        if (refreshed) {
          // Retry the request with new token
          return this.axiosInstance.request(config);
        }
      } catch (refreshError) {
        // Token refresh failed - redirect to login
        userDataService.logout();
        window.location.href = '/auth/login';
        throw refreshError;
      }
    }
    
    // Handle 403 - Forbidden
    if (statusCode === 403) {
      toast.error('Access Denied', {
        description: 'You don\'t have permission to perform this action.',
      });
    }
    
    // Handle 429 - Rate Limit
    if (statusCode === 429) {
      const retryAfter = error.response?.headers['retry-after'];
      const waitTime = retryAfter ? parseInt(retryAfter) * 1000 : 5000;
      
      toast.error('Rate Limit Exceeded', {
        description: `Please wait ${waitTime / 1000} seconds before trying again.`,
      });
      
      // Auto-retry after wait time
      if (config.metadata && config.metadata.attemptCount < 3) {
        await this.delay(waitTime);
        config.metadata.attemptCount++;
        return this.axiosInstance.request(config);
      }
    }
    
    // Handle 500+ - Server errors with retry
    if (statusCode && statusCode >= 500) {
      if (config.metadata && config.metadata.attemptCount < 3) {
        const backoffDelay = this.calculateBackoff(config.metadata.attemptCount);
        await this.delay(backoffDelay);
        
        config.metadata.attemptCount++;
        return this.axiosInstance.request(config);
      }
    }
    
    // Handle network errors (offline support)
    if (!error.response && error.message === 'Network Error') {
      // Queue request for later if it's a mutation
      if (config.method && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(config.method.toUpperCase())) {
        await requestQueue.enqueue(config);
        
        toast.info('Request Queued', {
          description: 'Your request will be processed when connection is restored.',
        });
      } else {
        toast.error('Network Error', {
          description: 'Please check your internet connection.',
        });
      }
    }
  }
  
  /**
   * Refresh authentication token
   */
  private async refreshAuthToken(): Promise<boolean> {
    try {
      // Use the token service's built-in refresh mechanism
      const { tokenService } = await import('@/shared/services/tokenService');
      
      const newToken = await tokenService.refreshAccessToken();
      
      if (newToken) {
        return true;
      }
      
      return false;
    } catch (err) {
      console.error('Token refresh failed:', err);
      return false;
    }
  }
  
  /**
   * Generate unique request ID
   */
  private generateRequestId(): string {
    return `req_${Date.now()}_${++this.requestIdCounter}_${Math.random().toString(36).substr(2, 9)}`;
  }
  
  /**
   * Get correlation ID for request tracing
   */
  private getCorrelationId(): string {
    let correlationId = sessionStorage.getItem('correlation_id');
    
    if (!correlationId) {
      correlationId = `corr_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      sessionStorage.setItem('correlation_id', correlationId);
    }
    
    return correlationId;
  }
  
  /**
   * Generate unique key for request deduplication
   */
  private getRequestKey(config: AxiosRequestConfig): string {
    const method = config.method?.toUpperCase() || 'GET';
    const url = config.url || '';
    const params = JSON.stringify(config.params || {});
    const data = JSON.stringify(config.data || {});
    
    return `${method}:${url}:${params}:${data}`;
  }
  
  /**
   * Sanitize headers for logging (remove sensitive data)
   */
  private sanitizeHeaders(headers: any): any {
    const sanitized = { ...headers };
    
    if (sanitized.Authorization) {
      sanitized.Authorization = 'Bearer ***';
    }
    
    return sanitized;
  }
  
  /**
   * Calculate exponential backoff delay
   */
  private calculateBackoff(attemptCount: number): number {
    return Math.min(1000 * Math.pow(2, attemptCount), 30000);
  }
  
  /**
   * Delay helper
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  /**
   * Get error type for categorization
   */
  private getErrorType(error: AxiosError): string {
    if (!error.response) return 'NETWORK_ERROR';
    
    const status = error.response.status;
    
    if (status >= 400 && status < 500) return 'CLIENT_ERROR';
    if (status >= 500) return 'SERVER_ERROR';
    
    return 'UNKNOWN_ERROR';
  }
  
  /**
   * Cancel all pending requests
   */
  public cancelAllRequests(): void {
    this.pendingRequests.forEach((controller) => {
      controller.abort();
    });
    this.pendingRequests.clear();
  }
  
  /**
   * Cancel specific request by key
   */
  public cancelRequest(config: AxiosRequestConfig): void {
    const key = this.getRequestKey(config);
    const controller = this.pendingRequests.get(key);
    
    if (controller) {
      controller.abort();
      this.pendingRequests.delete(key);
    }
  }
  
  /**
   * Get axios instance for direct use
   */
  public getInstance(): AxiosInstance {
    return this.axiosInstance;
  }
  
  /**
   * Generic request method with enhanced config
   */
  public async request<T = any>(config: EnhancedAxiosConfig): Promise<AxiosResponse<T>> {
    return this.axiosInstance.request<T>(config);
  }
  
  /**
   * GET request
   */
  public async get<T = any>(
    url: string,
    config?: EnhancedAxiosConfig
  ): Promise<AxiosResponse<T>> {
    return this.axiosInstance.get<T>(url, config);
  }
  
  /**
   * POST request
   */
  public async post<T = any>(
    url: string,
    data?: any,
    config?: EnhancedAxiosConfig
  ): Promise<AxiosResponse<T>> {
    return this.axiosInstance.post<T>(url, data, config);
  }
  
  /**
   * PUT request
   */
  public async put<T = any>(
    url: string,
    data?: any,
    config?: EnhancedAxiosConfig
  ): Promise<AxiosResponse<T>> {
    return this.axiosInstance.put<T>(url, data, config);
  }
  
  /**
   * PATCH request
   */
  public async patch<T = any>(
    url: string,
    data?: any,
    config?: EnhancedAxiosConfig
  ): Promise<AxiosResponse<T>> {
    return this.axiosInstance.patch<T>(url, data, config);
  }
  
  /**
   * DELETE request
   */
  public async delete<T = any>(
    url: string,
    config?: EnhancedAxiosConfig
  ): Promise<AxiosResponse<T>> {
    return this.axiosInstance.delete<T>(url, config);
  }
}

// Export singleton instance
export const enterpriseApiClient = new EnterpriseApiClient();
export default enterpriseApiClient;
