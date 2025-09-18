import { z } from 'zod';
import { validationSchemas } from './validationSchemas';

/**
 * Request validation service for frontend API calls
 * Validates data before sending to backend to prevent invalid requests
 */

export interface ValidationResult<T = any> {
  success: boolean;
  data?: T;
  errors?: ValidationError[];
}

export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

export class RequestValidator {
  /**
   * Validates authentication requests
   */
  static validateLoginRequest(data: unknown): ValidationResult {
    return this.validate(data, validationSchemas.auth.login);
  }

  static validateRegisterRequest(data: unknown): ValidationResult {
    return this.validate(data, validationSchemas.auth.register);
  }

  static validateForgotPasswordRequest(data: unknown): ValidationResult {
    return this.validate(data, validationSchemas.auth.forgotPassword);
  }

  static validateResetPasswordRequest(data: unknown): ValidationResult {
    return this.validate(data, validationSchemas.auth.resetPassword);
  }

  static validateChangePasswordRequest(data: unknown): ValidationResult {
    return this.validate(data, validationSchemas.auth.changePassword);
  }

  /**
   * Validates profile requests
   */
  static validateUpdateProfileRequest(data: unknown): ValidationResult {
    return this.validate(data, validationSchemas.profile.updateProfile);
  }

  /**
   * Validates client requests
   */
  static validateCreateClientRequest(data: unknown): ValidationResult {
    return this.validate(data, validationSchemas.client.createClient);
  }

  static validateUpdateClientRequest(data: unknown): ValidationResult {
    return this.validate(data, validationSchemas.client.updateClient);
  }

  /**
   * Validates product requests
   */
  static validateCreateProductRequest(data: unknown): ValidationResult {
    return this.validate(data, validationSchemas.product.createProduct);
  }

  static validateUpdateProductRequest(data: unknown): ValidationResult {
    return this.validate(data, validationSchemas.product.updateProduct);
  }

  /**
   * Validates quote requests
   */
  static validateCreateQuoteRequest(data: unknown): ValidationResult {
    return this.validate(data, validationSchemas.quote.createQuote);
  }

  static validateUpdateQuoteRequest(data: unknown): ValidationResult {
    return this.validate(data, validationSchemas.quote.updateQuote);
  }

  /**
   * Validates invoice requests
   */
  static validateCreateInvoiceRequest(data: unknown): ValidationResult {
    return this.validate(data, validationSchemas.invoice.createInvoice);
  }

  static validateUpdateInvoiceRequest(data: unknown): ValidationResult {
    return this.validate(data, validationSchemas.invoice.updateInvoice);
  }

  /**
   * Validates business settings requests
   */
  static validateUpdateBusinessRequest(data: unknown): ValidationResult {
    return this.validate(data, validationSchemas.business.updateBusiness);
  }

  static validateNumberingSettingsRequest(data: unknown): ValidationResult {
    return this.validate(data, validationSchemas.business.numberingSettings);
  }

  /**
   * Validates search requests
   */
  static validateClientSearchRequest(data: unknown): ValidationResult {
    return this.validate(data, validationSchemas.search.clientSearch);
  }

  static validateProductSearchRequest(data: unknown): ValidationResult {
    return this.validate(data, validationSchemas.search.productSearch);
  }

  /**
   * Generic validation method
   */
  private static validate<T>(data: unknown, schema: z.ZodSchema<T>): ValidationResult<T> {
    try {
      const validatedData = schema.parse(data);
      return {
        success: true,
        data: validatedData,
      };
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors: ValidationError[] = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
          code: err.code,
        }));

        return {
          success: false,
          errors,
        };
      }

      return {
        success: false,
        errors: [{
          field: 'general',
          message: 'Validation failed',
          code: 'VALIDATION_ERROR',
        }],
      };
    }
  }

  /**
   * Validates individual fields
   */
  static validateField(fieldName: string, value: unknown, schema: z.ZodSchema): ValidationResult {
    try {
      const validatedValue = schema.parse(value);
      return {
        success: true,
        data: validatedValue,
      };
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors: ValidationError[] = error.errors.map(err => ({
          field: fieldName,
          message: err.message,
          code: err.code,
        }));

        return {
          success: false,
          errors,
        };
      }

      return {
        success: false,
        errors: [{
          field: fieldName,
          message: 'Validation failed',
          code: 'VALIDATION_ERROR',
        }],
      };
    }
  }

  /**
   * Sanitizes input data
   */
  static sanitizeInput(input: string): string {
    if (!input) return '';
    
    return input
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/<script[^>]*>.*?<\/script>/gi, '')
      .replace(/<[^>]+>/g, '');
  }

  /**
   * Sanitizes object data recursively
   */
  static sanitizeObject<T extends Record<string, any>>(obj: T): T {
    const sanitized = { ...obj };
    
    for (const key in sanitized) {
      if (typeof sanitized[key] === 'string') {
        sanitized[key] = this.sanitizeInput(sanitized[key]);
      } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
        sanitized[key] = this.sanitizeObject(sanitized[key]);
      }
    }
    
    return sanitized;
  }

  /**
   * Validates and sanitizes data in one step
   */
  static validateAndSanitize<T>(data: unknown, schema: z.ZodSchema<T>): ValidationResult<T> {
    // First sanitize if it's an object
    let sanitizedData = data;
    if (typeof data === 'object' && data !== null) {
      sanitizedData = this.sanitizeObject(data as Record<string, any>);
    } else if (typeof data === 'string') {
      sanitizedData = this.sanitizeInput(data);
    }

    // Then validate
    return this.validate(sanitizedData, schema);
  }

  /**
   * Checks if a value is a valid UUID
   */
  static isValidUUID(value: string): boolean {
    const uuidPattern = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    return uuidPattern.test(value);
  }

  /**
   * Checks if a value is a valid email
   */
  static isValidEmail(value: string): boolean {
    const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailPattern.test(value);
  }

  /**
   * Checks if a value is a valid phone number
   */
  static isValidPhone(value: string): boolean {
    const phonePattern = /^[+]?[0-9\s\-\(\)]{7,20}$/;
    return phonePattern.test(value);
  }

  /**
   * Checks if a value is a valid URL
   */
  static isValidUrl(value: string): boolean {
    try {
      new URL(value);
      return true;
    } catch {
      return false;
    }
  }
}

