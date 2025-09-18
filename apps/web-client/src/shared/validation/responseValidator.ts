import { z } from 'zod';

/**
 * Response validation service for frontend API responses
 * Validates and sanitizes data received from backend
 */

export interface ResponseValidationResult<T = any> {
  success: boolean;
  data?: T;
  errors?: string[];
  sanitized?: boolean;
}

export class ResponseValidator {
  /**
   * Validates API response structure
   */
  static validateApiResponse<T>(response: unknown, dataSchema?: z.ZodSchema<T>): ResponseValidationResult<T> {
    try {
      // Check if response has expected API structure
      if (!response || typeof response !== 'object') {
        return {
          success: false,
          errors: ['Invalid response format'],
        };
      }

      const apiResponse = response as any;
      
      // Validate basic API response structure
      if (typeof apiResponse.success !== 'boolean') {
        return {
          success: false,
          errors: ['Missing success field in response'],
        };
      }

      if (!apiResponse.success && !apiResponse.message) {
        return {
          success: false,
          errors: ['Missing error message in failed response'],
        };
      }

      // If there's a data schema, validate the data
      if (dataSchema && apiResponse.data !== undefined) {
        const dataValidation = this.validateData(apiResponse.data, dataSchema);
        if (!dataValidation.success) {
          return {
            success: false,
            errors: dataValidation.errors,
          };
        }

        return {
          success: true,
          data: dataValidation.data,
          sanitized: dataValidation.sanitized,
        };
      }

      return {
        success: true,
        data: apiResponse.data,
      };
    } catch (error) {
      return {
        success: false,
        errors: ['Response validation failed'],
      };
    }
  }

  /**
   * Validates response data against a schema
   */
  static validateData<T>(data: unknown, schema: z.ZodSchema<T>): ResponseValidationResult<T> {
    try {
      const validatedData = schema.parse(data);
      const sanitizedData = this.sanitizeData(validatedData);
      
      return {
        success: true,
        data: sanitizedData,
        sanitized: JSON.stringify(validatedData) !== JSON.stringify(sanitizedData),
      };
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map(err => `${err.path.join('.')}: ${err.message}`);
        return {
          success: false,
          errors,
        };
      }

      return {
        success: false,
        errors: ['Data validation failed'],
      };
    }
  }

  /**
   * Sanitizes response data to remove potentially dangerous content
   */
  static sanitizeData<T>(data: T): T {
    if (data === null || data === undefined) {
      return data;
    }

    if (typeof data === 'string') {
      return this.sanitizeString(data) as T;
    }

    if (Array.isArray(data)) {
      return data.map(item => this.sanitizeData(item)) as T;
    }

    if (typeof data === 'object') {
      const sanitized = {} as T;
      for (const [key, value] of Object.entries(data)) {
        (sanitized as any)[key] = this.sanitizeData(value);
      }
      return sanitized;
    }

    return data;
  }

  /**
   * Sanitizes a string by removing potentially dangerous content
   */
  private static sanitizeString(input: string): string {
    if (!input) return input;

    return input
      // Remove script tags
      .replace(/<script[^>]*>.*?<\/script>/gi, '')
      // Remove potentially dangerous HTML tags
      .replace(/<iframe[^>]*>.*?<\/iframe>/gi, '')
      .replace(/<object[^>]*>.*?<\/object>/gi, '')
      .replace(/<embed[^>]*>.*?<\/embed>/gi, '')
      // Remove javascript: URLs
      .replace(/javascript:/gi, '')
      // Remove data: URLs (except for safe image types)
      .replace(/data:(?!image\/(png|jpg|jpeg|gif|svg))/gi, '')
      // Normalize whitespace
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Validates pagination response
   */
  static validatePaginationResponse<T>(
    response: unknown,
    itemSchema: z.ZodSchema<T>
  ): ResponseValidationResult<{
    items: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const paginationSchema = z.object({
      items: z.array(itemSchema),
      total: z.number().int().min(0),
      page: z.number().int().min(1),
      limit: z.number().int().min(1),
      totalPages: z.number().int().min(0),
    });

    const result = this.validateData(response, paginationSchema);
    return result as ResponseValidationResult<{
      items: T[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>;
  }

  /**
   * Validates list response
   */
  static validateListResponse<T>(
    response: unknown,
    itemSchema: z.ZodSchema<T>
  ): ResponseValidationResult<T[]> {
    const listSchema = z.array(itemSchema);
    return this.validateData(response, listSchema);
  }

  /**
   * Validates single item response
   */
  static validateItemResponse<T>(
    response: unknown,
    itemSchema: z.ZodSchema<T>
  ): ResponseValidationResult<T> {
    return this.validateData(response, itemSchema);
  }

  /**
   * Checks if response contains sensitive data
   */
  static checkForSensitiveData(response: unknown): boolean {
    try {
      const jsonString = JSON.stringify(response).toLowerCase();
      
      const sensitivePatterns = [
        'password',
        'secret',
        'token',
        'key',
        'ssn',
        'credit',
        'card',
        'private',
        'confidential',
      ];

      return sensitivePatterns.some(pattern => jsonString.includes(pattern));
    } catch {
      return false;
    }
  }

  /**
   * Validates response size to prevent large payload attacks
   */
  static validateResponseSize(response: unknown, maxSizeBytes: number = 1024 * 1024): boolean {
    try {
      const jsonString = JSON.stringify(response);
      return jsonString.length <= maxSizeBytes;
    } catch {
      return false;
    }
  }

  /**
   * Validates error response structure
   */
  static validateErrorResponse(response: unknown): ResponseValidationResult<{
    message: string;
    errors?: Array<{
      field: string;
      message: string;
      code: string;
    }>;
    errorCount?: number;
  }> {
    const errorSchema = z.object({
      message: z.string(),
      errors: z.array(z.object({
        field: z.string(),
        message: z.string(),
        code: z.string(),
      })).optional(),
      errorCount: z.number().int().min(0).optional(),
    });

    const result = this.validateData(response, errorSchema);
    return result as ResponseValidationResult<{
      message: string;
      errors?: Array<{
        field: string;
        message: string;
        code: string;
      }>;
      errorCount?: number;
    }>;
  }

  /**
   * Validates authentication response
   */
  static validateAuthResponse(response: unknown): ResponseValidationResult<{
    user: {
      id: string;
      name: string;
      email: string;
      role: string;
    };
    token: string;
  }> {
    const authSchema = z.object({
      user: z.object({
        id: z.string(),
        name: z.string(),
        email: z.string().email(),
        role: z.string(),
      }),
      token: z.string(),
    });

    const result = this.validateData(response, authSchema);
    return result as ResponseValidationResult<{
      user: {
        id: string;
        name: string;
        email: string;
        role: string;
      };
      token: string;
    }>;
  }

  /**
   * Validates user profile response
   */
  static validateUserProfileResponse(response: unknown): ResponseValidationResult<{
    id: string;
    name: string;
    email: string;
    phone?: string;
    address?: string;
    role: string;
    createdAt: string;
    updatedAt: string;
  }> {
    const profileSchema = z.object({
      id: z.string(),
      name: z.string(),
      email: z.string().email(),
      phone: z.string().optional(),
      address: z.string().optional(),
      role: z.string(),
      createdAt: z.string(),
      updatedAt: z.string(),
    });

    const result = this.validateData(response, profileSchema);
    return result as ResponseValidationResult<{
      id: string;
      name: string;
      email: string;
      phone?: string;
      address?: string;
      role: string;
      createdAt: string;
      updatedAt: string;
    }>;
  }
}
