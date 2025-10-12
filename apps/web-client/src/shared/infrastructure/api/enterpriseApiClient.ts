/**
 * Enterprise API Client
 * Enhanced API client with Business Module enterprise patterns
 * 
 * Features:
 * - Automatic X-Business-Id header injection
 * - Idempotency-Key generation for write operations
 * - W3C trace context propagation (traceparent)
 * - Problem+JSON error handling
 * - Request/response interceptors
 * - Correlation ID tracking
 */

import axios, { AxiosInstance, AxiosRequestConfig, AxiosError, InternalAxiosRequestConfig } from 'axios';
import { ProblemDetail, isProblemDetail } from '@/shared/types/problemDetails';

/**
 * Enhanced request config with enterprise headers
 */
interface EnterpriseRequestConfig extends AxiosRequestConfig {
  /** Skip idempotency key (for GET/DELETE requests) */
  skipIdempotencyKey?: boolean;
  
  /** Provide custom idempotency key */
  idempotencyKey?: string;
  
  /** Skip business ID header */
  skipBusinessId?: boolean;
  
  /** Override business ID */
  businessId?: string;
}

/**
 * Enterprise API Client Class
 */
class EnterpriseApiClient {
  private client: AxiosInstance;
  private currentBusinessId: string | null = null;
  private traceIdCounter: number = 0;
  
  constructor(baseURL: string = '/api/v1') {
    this.client = axios.create({
      baseURL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    this.setupRequestInterceptor();
    this.setupResponseInterceptor();
  }
  
  /**
   * Set current business ID
   * Should be called when user selects a business or from auth context
   */
  setBusinessId(businessId: string | null): void {
    this.currentBusinessId = businessId;
  }
  
  /**
   * Get current business ID
   */
  getBusinessId(): string | null {
    return this.currentBusinessId;
  }
  
  /**
   * Setup request interceptor
   * Injects enterprise headers: X-Business-Id, Idempotency-Key, traceparent
   */
  private setupRequestInterceptor(): void {
    this.client.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        const enhancedConfig = config as InternalAxiosRequestConfig & EnterpriseRequestConfig;
        
        // Inject X-Business-Id header (unless explicitly skipped)
        if (!enhancedConfig.skipBusinessId && this.currentBusinessId) {
          config.headers['X-Business-Id'] = this.currentBusinessId;
        }
        
        // Inject Idempotency-Key for write operations (unless explicitly skipped)
        const isWriteOperation = ['POST', 'PUT', 'PATCH'].includes(config.method?.toUpperCase() || '');
        if (isWriteOperation && !enhancedConfig.skipIdempotencyKey) {
          const idempotencyKey = enhancedConfig.idempotencyKey || this.generateIdempotencyKey();
          config.headers['Idempotency-Key'] = idempotencyKey;
        }
        
        // Inject W3C trace context (traceparent)
        const traceparent = this.generateTraceparent();
        config.headers['traceparent'] = traceparent;
        
        // Also send custom trace ID header for compatibility
        config.headers['X-Trace-Id'] = this.extractTraceIdFromTraceparent(traceparent);
        
        // Inject authentication token (if available)
        const token = this.getAuthToken();
        if (token) {
          config.headers['Authorization'] = `Bearer ${token}`;
        }
        
        return config;
      },
      (error) => Promise.reject(error)
    );
  }
  
  /**
   * Setup response interceptor
   * Handles Problem+JSON errors and extracts trace IDs
   */
  private setupResponseInterceptor(): void {
    this.client.interceptors.response.use(
      (response) => {
        // Extract trace ID from response headers for correlation
        const traceId = response.headers['x-trace-id'];
        if (traceId) {
          // Store for logging/debugging
          (response as any)._traceId = traceId;
        }
        
        return response;
      },
      (error: AxiosError) => {
        // Check if response contains Problem+JSON
        if (error.response?.data && isProblemDetail(error.response.data)) {
          // Enhance error with Problem+JSON
          const problem = error.response.data as ProblemDetail;
          
          // Attach problem to error for easy access
          (error as any).problemDetail = problem;
          
          // Log to console in development
          if (import.meta.env.DEV) {
            console.error('[Problem+JSON Error]', {
              title: problem.title,
              detail: problem.detail,
              status: problem.status,
              traceId: problem.trace_id,
              path: problem.path,
              method: problem.method,
            });
          }
        }
        
        return Promise.reject(error);
      }
    );
  }
  
  /**
   * Generate UUID v4 for idempotency key
   */
  private generateIdempotencyKey(): string {
    return crypto.randomUUID();
  }
  
  /**
   * Generate W3C traceparent header
   * Format: version-trace_id-parent_id-flags
   * Example: 00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01
   */
  private generateTraceparent(): string {
    const version = '00';
    const traceId = this.generateTraceId();
    const parentId = this.generateSpanId();
    const flags = '01'; // Sampled
    
    return `${version}-${traceId}-${parentId}-${flags}`;
  }
  
  /**
   * Generate 32-character hex trace ID
   */
  private generateTraceId(): string {
    const uuid = crypto.randomUUID().replace(/-/g, '');
    return uuid.padEnd(32, '0').substring(0, 32);
  }
  
  /**
   * Generate 16-character hex span ID
   */
  private generateSpanId(): string {
    const uuid = crypto.randomUUID().replace(/-/g, '');
    return uuid.substring(0, 16);
  }
  
  /**
   * Extract trace ID from traceparent
   */
  private extractTraceIdFromTraceparent(traceparent: string): string {
    const parts = traceparent.split('-');
    return parts.length >= 2 ? parts[1] : crypto.randomUUID();
  }
  
  /**
   * Get authentication token from storage
   */
  private getAuthToken(): string | null {
    try {
      // Check localStorage for token
      const token = localStorage.getItem('authToken') || localStorage.getItem('token');
      return token;
    } catch (err) {
      return null;
    }
  }
  
  /**
   * Standard GET request
   */
  async get<T = any>(url: string, config?: EnterpriseRequestConfig): Promise<T> {
    const response = await this.client.get<T>(url, {
      ...config,
      skipIdempotencyKey: true, // GET requests don't need idempotency keys
    });
    return response.data;
  }
  
  /**
   * Standard POST request (with idempotency key)
   */
  async post<T = any>(url: string, data?: any, config?: EnterpriseRequestConfig): Promise<T> {
    const response = await this.client.post<T>(url, data, config);
    return response.data;
  }
  
  /**
   * Standard PUT request (with idempotency key)
   */
  async put<T = any>(url: string, data?: any, config?: EnterpriseRequestConfig): Promise<T> {
    const response = await this.client.put<T>(url, data, config);
    return response.data;
  }
  
  /**
   * Standard PATCH request (with idempotency key)
   */
  async patch<T = any>(url: string, data?: any, config?: EnterpriseRequestConfig): Promise<T> {
    const response = await this.client.patch<T>(url, data, config);
    return response.data;
  }
  
  /**
   * Standard DELETE request
   */
  async delete<T = any>(url: string, config?: EnterpriseRequestConfig): Promise<T> {
    const response = await this.client.delete<T>(url, {
      ...config,
      skipIdempotencyKey: true, // DELETE requests don't need idempotency keys typically
    });
    return response.data;
  }
  
  /**
   * Get the underlying axios instance
   * For advanced use cases
   */
  getAxiosInstance(): AxiosInstance {
    return this.client;
  }
}

// Export singleton instance
export const enterpriseApiClient = new EnterpriseApiClient(
  import.meta.env.VITE_API_BASE_URL || '/api/v1'
);

// Export class for custom instances
export { EnterpriseApiClient };
export type { EnterpriseRequestConfig };

