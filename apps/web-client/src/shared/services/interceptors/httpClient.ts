import { 
  HttpClient, 
  InterceptorRequest, 
  InterceptorResponse, 
  InterceptorError,
  RequestInterceptor,
  ResponseInterceptor,
  ErrorInterceptor,
  InterceptorConfig
} from './types';
import { 
  authRequestInterceptor,
  authResponseInterceptor,
  authErrorInterceptor,
  requestLoggingInterceptor,
  responseLoggingInterceptor,
  errorLoggingInterceptor,
  networkErrorInterceptor,
  timeoutErrorInterceptor
} from './httpInterceptors';

/**
 * Enterprise HTTP Client with Interceptor Support
 * Provides comprehensive HTTP functionality with authentication, logging, and error handling
 */
class InterceptorHttpClient implements HttpClient {
  private config: InterceptorConfig;
  private requestInterceptors: Array<{ id: number; interceptor: RequestInterceptor }> = [];
  private responseInterceptors: Array<{ id: number; interceptor: ResponseInterceptor }> = [];
  private errorInterceptors: Array<{ id: number; interceptor: ErrorInterceptor }> = [];
  private nextInterceptorId = 1;

  constructor(config: Partial<InterceptorConfig> = {}) {
    this.config = {
      baseURL: this.getDefaultBaseURL(),
      timeout: 10000,
      retries: 3,
      retryDelay: 1000,
      enableTokenRefresh: true,
      enableRequestLogging: process.env.NODE_ENV === 'development',
      enableResponseLogging: process.env.NODE_ENV === 'development',
      ...config
    };

    this.setupDefaultInterceptors();
  }

  /**
   * Get default base URL
   */
  private getDefaultBaseURL(): string {
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname;
      if (hostname === 'localhost' || hostname === '127.0.0.1') {
        return 'http://localhost:3001/api';
      }
    }
    return 'https://portal.bizsecure.com/api';
  }

  /**
   * Setup default interceptors
   */
  private setupDefaultInterceptors(): void {
    // Add authentication interceptors
    if (this.config.enableTokenRefresh) {
      this.addRequestInterceptor(authRequestInterceptor);
      this.addResponseInterceptor(authResponseInterceptor);
      this.addErrorInterceptor(authErrorInterceptor);
    }

    // Add logging interceptors in development
    if (this.config.enableRequestLogging) {
      this.addRequestInterceptor(requestLoggingInterceptor);
    }
    if (this.config.enableResponseLogging) {
      this.addResponseInterceptor(responseLoggingInterceptor);
      this.addErrorInterceptor(errorLoggingInterceptor);
    }

    // Add error handling interceptors
    this.addErrorInterceptor(networkErrorInterceptor);
    this.addErrorInterceptor(timeoutErrorInterceptor);
  }

  /**
   * Add request interceptor
   */
  addRequestInterceptor(interceptor: RequestInterceptor): number {
    const id = this.nextInterceptorId++;
    this.requestInterceptors.push({ id, interceptor });
    return id;
  }

  /**
   * Add response interceptor
   */
  addResponseInterceptor(interceptor: ResponseInterceptor): number {
    const id = this.nextInterceptorId++;
    this.responseInterceptors.push({ id, interceptor });
    return id;
  }

  /**
   * Add error interceptor
   */
  addErrorInterceptor(interceptor: ErrorInterceptor): number {
    const id = this.nextInterceptorId++;
    this.errorInterceptors.push({ id, interceptor });
    return id;
  }

  /**
   * Remove request interceptor
   */
  removeRequestInterceptor(id: number): void {
    this.requestInterceptors = this.requestInterceptors.filter(item => item.id !== id);
  }

  /**
   * Remove response interceptor
   */
  removeResponseInterceptor(id: number): void {
    this.responseInterceptors = this.responseInterceptors.filter(item => item.id !== id);
  }

  /**
   * Remove error interceptor
   */
  removeErrorInterceptor(id: number): void {
    this.errorInterceptors = this.errorInterceptors.filter(item => item.id !== id);
  }

  /**
   * Clear all interceptors
   */
  clearInterceptors(): void {
    this.requestInterceptors = [];
    this.responseInterceptors = [];
    this.errorInterceptors = [];
  }

  /**
   * Execute request interceptors
   */
  private async executeRequestInterceptors(config: InterceptorRequest): Promise<InterceptorRequest> {
    let processedConfig = config;
    
    for (const { interceptor } of this.requestInterceptors) {
      try {
        processedConfig = await interceptor(processedConfig);
      } catch (error) {
        console.error('Request interceptor error:', error);
        throw error;
      }
    }
    
    return processedConfig;
  }

  /**
   * Execute response interceptors
   */
  private async executeResponseInterceptors(response: InterceptorResponse): Promise<InterceptorResponse> {
    let processedResponse = response;
    
    for (const { interceptor } of this.responseInterceptors) {
      try {
        processedResponse = await interceptor(processedResponse);
      } catch (error) {
        console.error('Response interceptor error:', error);
        throw error;
      }
    }
    
    return processedResponse;
  }

  /**
   * Execute error interceptors
   */
  private async executeErrorInterceptors(error: InterceptorError): Promise<InterceptorError> {
    let processedError = error;
    
    for (const { interceptor } of this.errorInterceptors) {
      try {
        processedError = await interceptor(processedError);
      } catch (interceptorError) {
        console.error('Error interceptor error:', interceptorError);
        // Don't throw here, continue with original error
      }
    }
    
    return processedError;
  }

  /**
   * Make HTTP request with interceptors
   */
  async request<T = any>(config: InterceptorRequest): Promise<T> {
    // Execute request interceptors
    const processedConfig = await this.executeRequestInterceptors(config);
    
    // Create AbortController for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      // Make the actual request
      const response = await fetch(`${this.config.baseURL}${processedConfig.url}`, {
        method: processedConfig.method,
        headers: processedConfig.headers,
        body: processedConfig.body,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      // Parse response
      const responseData = await this.parseResponse(response);
      
      const interceptorResponse: InterceptorResponse = {
        data: responseData,
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries()),
        config: processedConfig
      };

      // Execute response interceptors
      const processedResponse = await this.executeResponseInterceptors(interceptorResponse);
      
      return processedResponse.data;

    } catch (error) {
      clearTimeout(timeoutId);
      
      // Create error object
      const interceptorError: InterceptorError = {
        message: error instanceof Error ? error.message : String(error),
        status: (error as any)?.status,
        statusText: (error as any)?.statusText,
        response: (error as any)?.response,
        config: processedConfig
      };

      // Execute error interceptors
      const processedError = await this.executeErrorInterceptors(interceptorError);
      
      throw processedError;
    }
  }

  /**
   * Parse HTTP response
   */
  private async parseResponse(response: Response): Promise<any> {
    if (!response.ok) {
      const error = new Error(`HTTP ${response.status}: ${response.statusText}`);
      (error as any).status = response.status;
      (error as any).statusText = response.statusText;
      throw error;
    }

    // Handle empty responses
    if (response.status === 204 || response.headers.get('Content-Length') === '0') {
      return null;
    }

    // Parse JSON responses
    const contentType = response.headers.get('Content-Type') || '';
    if (contentType.includes('application/json')) {
      const data = await response.json();
      
      // Handle Java backend response format
      if (data.success !== undefined) {
        if (!data.success) {
          const error = new Error(data.message || 'Request failed');
          (error as any).status = response.status;
          throw error;
        }
        // Return the full response object so the calling code can access success, message, and data
        return data;
      }
      
      return data;
    }

    // Handle text responses
    return await response.text();
  }

  /**
   * GET request
   */
  async get<T = any>(url: string, config: Partial<InterceptorRequest> = {}): Promise<T> {
    return this.request<T>({
      method: 'GET',
      url,
      headers: {},
      ...config
    });
  }

  /**
   * POST request
   */
  async post<T = any>(url: string, data?: any, config: Partial<InterceptorRequest> = {}): Promise<T> {
    return this.request<T>({
      method: 'POST',
      url,
      headers: {
        'Content-Type': 'application/json'
      },
      body: data ? JSON.stringify(data) : undefined,
      ...config
    });
  }

  /**
   * PUT request
   */
  async put<T = any>(url: string, data?: any, config: Partial<InterceptorRequest> = {}): Promise<T> {
    return this.request<T>({
      method: 'PUT',
      url,
      headers: {
        'Content-Type': 'application/json'
      },
      body: data ? JSON.stringify(data) : undefined,
      ...config
    });
  }

  /**
   * DELETE request
   */
  async delete<T = any>(url: string, config: Partial<InterceptorRequest> = {}): Promise<T> {
    return this.request<T>({
      method: 'DELETE',
      url,
      headers: {},
      ...config
    });
  }

  /**
   * PATCH request
   */
  async patch<T = any>(url: string, data?: any, config: Partial<InterceptorRequest> = {}): Promise<T> {
    return this.request<T>({
      method: 'PATCH',
      url,
      headers: {
        'Content-Type': 'application/json'
      },
      body: data ? JSON.stringify(data) : undefined,
      ...config
    });
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<InterceptorConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Get current configuration
   */
  getConfig(): InterceptorConfig {
    return { ...this.config };
  }

  /**
   * Get interceptor counts
   */
  getInterceptorCounts() {
    return {
      request: this.requestInterceptors.length,
      response: this.responseInterceptors.length,
      error: this.errorInterceptors.length
    };
  }
}

// Export singleton instance
export const httpClient = new InterceptorHttpClient();
export default InterceptorHttpClient;
