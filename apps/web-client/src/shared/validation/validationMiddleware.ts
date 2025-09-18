import { RequestValidator, ValidationResult } from './requestValidator';
import { ResponseValidator, ResponseValidationResult } from './responseValidator';
import { z } from 'zod';

/**
 * Validation middleware for API requests and responses
 * Provides comprehensive validation and sanitization
 */

export interface ValidationMiddlewareOptions {
  validateRequest?: boolean;
  validateResponse?: boolean;
  sanitizeData?: boolean;
  logValidationErrors?: boolean;
  throwOnValidationError?: boolean;
}

export class ValidationMiddleware {
  private options: ValidationMiddlewareOptions;

  constructor(options: ValidationMiddlewareOptions = {}) {
    this.options = {
      validateRequest: true,
      validateResponse: true,
      sanitizeData: true,
      logValidationErrors: true,
      throwOnValidationError: false,
      ...options,
    };
  }

  /**
   * Wraps an API call with validation middleware
   */
  async wrapApiCall<TRequest, TResponse>(
    apiCall: (data: TRequest) => Promise<TResponse>,
    requestData: TRequest,
    requestSchema?: z.ZodSchema<TRequest>,
    responseSchema?: z.ZodSchema<TResponse>
  ): Promise<TResponse> {
    try {
      // Validate request data
      if (this.options.validateRequest && requestSchema) {
        const validation = RequestValidator.validateAndSanitize(requestData, requestSchema);
        
        if (!validation.success) {
          this.logValidationError('Request validation failed', validation.errors);
          
          if (this.options.throwOnValidationError) {
            throw new ValidationError('Request validation failed', validation.errors);
          }
        }
        
        // Use sanitized data if available
        if (validation.data) {
          requestData = validation.data;
        }
      }

      // Make API call
      const response = await apiCall(requestData);

      // Validate response data
      if (this.options.validateResponse && responseSchema) {
        const validation = ResponseValidator.validateData(response, responseSchema);
        
        if (!validation.success) {
          this.logValidationError('Response validation failed', validation.errors);
          
          if (this.options.throwOnValidationError) {
            throw new ValidationError('Response validation failed', validation.errors);
          }
        }
        
        // Return sanitized data if available
        if (validation.data) {
          return validation.data;
        }
      }

      return response;
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      
      // Handle other errors
      this.logValidationError('API call failed', [error instanceof Error ? error.message : 'Unknown error']);
      throw error;
    }
  }

  /**
   * Validates request data before API call
   */
  validateRequest<T>(data: T, schema: z.ZodSchema<T>): ValidationResult<T> {
    if (!this.options.validateRequest) {
      return { success: true, data };
    }

    const validation = this.options.sanitizeData 
      ? RequestValidator.validateAndSanitize(data, schema)
      : RequestValidator.validate(data, schema);

    if (!validation.success && this.options.logValidationErrors) {
      this.logValidationError('Request validation failed', validation.errors);
    }

    return validation;
  }

  /**
   * Validates response data after API call
   */
  validateResponse<T>(data: unknown, schema: z.ZodSchema<T>): ResponseValidationResult<T> {
    if (!this.options.validateResponse) {
      return { success: true, data: data as T };
    }

    const validation = ResponseValidator.validateData(data, schema);

    if (!validation.success && this.options.logValidationErrors) {
      this.logValidationError('Response validation failed', validation.errors);
    }

    return validation;
  }

  /**
   * Logs validation errors
   */
  private logValidationError(context: string, errors?: any[]): void {
    if (!this.options.logValidationErrors) return;

    console.group(`🔍 Validation Error: ${context}`);
    if (errors) {
      errors.forEach(error => {
        if (typeof error === 'string') {
          console.error(`  ❌ ${error}`);
        } else if (error.field && error.message) {
          console.error(`  ❌ ${error.field}: ${error.message}`);
        } else {
          console.error(`  ❌ ${JSON.stringify(error)}`);
        }
      });
    }
    console.groupEnd();
  }

  /**
   * Creates a validation middleware instance with specific options
   */
  static create(options: ValidationMiddlewareOptions = {}): ValidationMiddleware {
    return new ValidationMiddleware(options);
  }

  /**
   * Creates a strict validation middleware that throws on errors
   */
  static createStrict(): ValidationMiddleware {
    return new ValidationMiddleware({
      validateRequest: true,
      validateResponse: true,
      sanitizeData: true,
      logValidationErrors: true,
      throwOnValidationError: true,
    });
  }

  /**
   * Creates a lenient validation middleware that only logs errors
   */
  static createLenient(): ValidationMiddleware {
    return new ValidationMiddleware({
      validateRequest: true,
      validateResponse: true,
      sanitizeData: true,
      logValidationErrors: true,
      throwOnValidationError: false,
    });
  }

  /**
   * Creates a request-only validation middleware
   */
  static createRequestOnly(): ValidationMiddleware {
    return new ValidationMiddleware({
      validateRequest: true,
      validateResponse: false,
      sanitizeData: true,
      logValidationErrors: true,
      throwOnValidationError: false,
    });
  }

  /**
   * Creates a response-only validation middleware
   */
  static createResponseOnly(): ValidationMiddleware {
    return new ValidationMiddleware({
      validateRequest: false,
      validateResponse: true,
      sanitizeData: true,
      logValidationErrors: true,
      throwOnValidationError: false,
    });
  }
}

/**
 * Custom validation error class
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
 * Higher-order function to wrap API services with validation
 */
export function withValidation<T extends Record<string, any>>(
  service: T,
  schemas: Record<string, { request?: z.ZodSchema; response?: z.ZodSchema }>,
  options: ValidationMiddlewareOptions = {}
): T {
  const middleware = ValidationMiddleware.create(options);
  
  const wrappedService = {} as T;
  
  for (const [methodName, method] of Object.entries(service)) {
    if (typeof method === 'function') {
      const schema = schemas[methodName];
      
      const wrappedMethod = async (...args: any[]) => {
        const requestData = args[0];
        const requestSchema = schema?.request;
        const responseSchema = schema?.response;
        
        return middleware.wrapApiCall(
          method.bind(service),
          requestData,
          requestSchema,
          responseSchema
        );
      };
      
      (wrappedService as any)[methodName] = wrappedMethod;
    } else {
      (wrappedService as any)[methodName] = method;
    }
  }
  
  return wrappedService;
}

/**
 * Decorator for validating API methods
 */
export function validateApi(
  requestSchema?: z.ZodSchema,
  responseSchema?: z.ZodSchema,
  options: ValidationMiddlewareOptions = {}
) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;
    const middleware = ValidationMiddleware.create(options);

    descriptor.value = async function (...args: any[]) {
      const requestData = args[0];
      
      return middleware.wrapApiCall(
        originalMethod.bind(this),
        requestData,
        requestSchema,
        responseSchema
      );
    };

    return descriptor;
  };
}
