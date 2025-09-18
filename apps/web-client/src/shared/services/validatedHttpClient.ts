import { RequestValidator } from '../validation/requestValidator';
import { ResponseValidator } from '../validation/responseValidator';
import { ValidationMiddleware } from '../validation/validationMiddleware';
import { z } from 'zod';

/**
 * Enhanced HTTP client with built-in request/response validation
 * Provides comprehensive validation and sanitization for all API calls
 */

export interface ValidatedHttpClientOptions {
  baseURL: string;
  defaultHeaders?: Record<string, string>;
  timeout?: number;
  validateRequests?: boolean;
  validateResponses?: boolean;
  sanitizeData?: boolean;
  logValidationErrors?: boolean;
}

export interface ApiRequestOptions {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  url: string;
  data?: any;
  headers?: Record<string, string>;
  requestSchema?: z.ZodSchema;
  responseSchema?: z.ZodSchema;
  validateRequest?: boolean;
  validateResponse?: boolean;
}

export class ValidatedHttpClient {
  private baseURL: string;
  private defaultHeaders: Record<string, string>;
  private timeout: number;
  private middleware: ValidationMiddleware;

  constructor(options: ValidatedHttpClientOptions) {
    this.baseURL = options.baseURL;
    this.defaultHeaders = options.defaultHeaders || {};
    this.timeout = options.timeout || 30000;
    
    this.middleware = ValidationMiddleware.create({
      validateRequest: options.validateRequests ?? true,
      validateResponse: options.validateResponses ?? true,
      sanitizeData: options.sanitizeData ?? true,
      logValidationErrors: options.logValidationErrors ?? true,
      throwOnValidationError: false,
    });
  }

  /**
   * Makes a validated API request
   */
  async request<T = any>(options: ApiRequestOptions): Promise<T> {
    const {
      method,
      url,
      data,
      headers = {},
      requestSchema,
      responseSchema,
      validateRequest = true,
      validateResponse = true,
    } = options;

    try {
      // Prepare request data
      let requestData = data;
      
      // Validate request data if schema provided
      if (validateRequest && requestSchema && data !== undefined) {
        const validation = this.middleware.validateRequest(data, requestSchema);
        if (!validation.success) {
          throw new ValidationError('Request validation failed', validation.errors);
        }
        requestData = validation.data;
      }

      // Prepare headers
      const requestHeaders = {
        'Content-Type': 'application/json',
        ...this.defaultHeaders,
        ...headers,
      };

      // Prepare URL
      const fullURL = url.startsWith('http') ? url : `${this.baseURL}${url}`;

      // Make HTTP request
      const response = await this.makeHttpRequest(fullURL, {
        method,
        headers: requestHeaders,
        body: requestData ? JSON.stringify(requestData) : undefined,
      });

      // Parse response
      const responseData = await this.parseResponse(response);

      // Validate response data if schema provided
      if (validateResponse && responseSchema) {
        const validation = this.middleware.validateResponse(responseData, responseSchema);
        if (!validation.success) {
          throw new ValidationError('Response validation failed', validation.errors);
        }
        return validation.data;
      }

      return responseData;
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      
      // Handle HTTP errors
      if (error instanceof HttpError) {
        throw error;
      }
      
      // Handle other errors
      throw new HttpError('Request failed', 500, error instanceof Error ? error.message : 'Unknown error');
    }
  }

  /**
   * GET request with validation
   */
  async get<T = any>(
    url: string,
    responseSchema?: z.ZodSchema<T>,
    options: Partial<ApiRequestOptions> = {}
  ): Promise<T> {
    return this.request<T>({
      method: 'GET',
      url,
      responseSchema,
      ...options,
    });
  }

  /**
   * POST request with validation
   */
  async post<T = any>(
    url: string,
    data?: any,
    requestSchema?: z.ZodSchema,
    responseSchema?: z.ZodSchema<T>,
    options: Partial<ApiRequestOptions> = {}
  ): Promise<T> {
    return this.request<T>({
      method: 'POST',
      url,
      data,
      requestSchema,
      responseSchema,
      ...options,
    });
  }

  /**
   * PUT request with validation
   */
  async put<T = any>(
    url: string,
    data?: any,
    requestSchema?: z.ZodSchema,
    responseSchema?: z.ZodSchema<T>,
    options: Partial<ApiRequestOptions> = {}
  ): Promise<T> {
    return this.request<T>({
      method: 'PUT',
      url,
      data,
      requestSchema,
      responseSchema,
      ...options,
    });
  }

  /**
   * PATCH request with validation
   */
  async patch<T = any>(
    url: string,
    data?: any,
    requestSchema?: z.ZodSchema,
    responseSchema?: z.ZodSchema<T>,
    options: Partial<ApiRequestOptions> = {}
  ): Promise<T> {
    return this.request<T>({
      method: 'PATCH',
      url,
      data,
      requestSchema,
      responseSchema,
      ...options,
    });
  }

  /**
   * DELETE request with validation
   */
  async delete<T = any>(
    url: string,
    responseSchema?: z.ZodSchema<T>,
    options: Partial<ApiRequestOptions> = {}
  ): Promise<T> {
    return this.request<T>({
      method: 'DELETE',
      url,
      responseSchema,
      ...options,
    });
  }

  /**
   * Makes the actual HTTP request
   */
  private async makeHttpRequest(
    url: string,
    options: {
      method: string;
      headers: Record<string, string>;
      body?: string;
    }
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        method: options.method,
        headers: options.headers,
        body: options.body,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new HttpError(
          `HTTP ${response.status}: ${response.statusText}`,
          response.status,
          await response.text()
        );
      }

      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error instanceof HttpError) {
        throw error;
      }
      
      if (error instanceof Error && error.name === 'AbortError') {
        throw new HttpError('Request timeout', 408, 'Request timed out');
      }
      
      throw new HttpError('Network error', 0, error instanceof Error ? error.message : 'Unknown error');
    }
  }

  /**
   * Parses the HTTP response
   */
  private async parseResponse(response: Response): Promise<any> {
    const contentType = response.headers.get('content-type');
    
    if (contentType && contentType.includes('application/json')) {
      try {
        return await response.json();
      } catch (error) {
        throw new HttpError('Invalid JSON response', 500, 'Failed to parse JSON');
      }
    }
    
    return await response.text();
  }

  /**
   * Sets default headers
   */
  setDefaultHeaders(headers: Record<string, string>): void {
    this.defaultHeaders = { ...this.defaultHeaders, ...headers };
  }

  /**
   * Sets authorization header
   */
  setAuthToken(token: string): void {
    this.setDefaultHeaders({ Authorization: `Bearer ${token}` });
  }

  /**
   * Removes authorization header
   */
  clearAuthToken(): void {
    const { Authorization, ...headers } = this.defaultHeaders;
    this.defaultHeaders = headers;
  }
}

/**
 * HTTP error class
 */
export class HttpError extends Error {
  public readonly status: number;
  public readonly response?: string;

  constructor(message: string, status: number, response?: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.response = response;
  }
}

/**
 * Validation error class
 */
export class ValidationError extends Error {
  public readonly errors: any[];

  constructor(message: string, errors: any[] = []) {
    super(message);
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

/**
 * Creates a validated HTTP client instance
 */
export function createValidatedHttpClient(options: ValidatedHttpClientOptions): ValidatedHttpClient {
  return new ValidatedHttpClient(options);
}

/**
 * Default validated HTTP client instance
 */
export const validatedHttpClient = createValidatedHttpClient({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api',
  validateRequests: true,
  validateResponses: true,
  sanitizeData: true,
  logValidationErrors: true,
});

