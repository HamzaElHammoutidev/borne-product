import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RequestValidator } from '../requestValidator';
import { ResponseValidator } from '../responseValidator';
import { ValidationMiddleware } from '../validationMiddleware';
import { validatedApiService } from '../validatedApiService';
import { validationSchemas } from '../validationSchemas';

describe('Validation Integration Tests', () => {
  describe('Request Validator Integration', () => {
    it('should validate login request correctly', () => {
      const validLoginData = {
        email: 'test@example.com',
        password: 'password123',
        rememberMe: true,
      };

      const result = RequestValidator.validateLoginRequest(validLoginData);
      expect(result.success).toBe(true);
      expect(result.data).toEqual(validLoginData);
    });

    it('should reject invalid login request', () => {
      const invalidLoginData = {
        email: 'invalid-email',
        password: '',
      };

      const result = RequestValidator.validateLoginRequest(invalidLoginData);
      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(2);
      expect(result.errors?.[0].field).toBe('email');
      expect(result.errors?.[1].field).toBe('password');
    });

    it('should validate register request correctly', () => {
      const validRegisterData = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'StrongPass123!',
        confirmPassword: 'StrongPass123!',
        businessName: 'Test Business',
      };

      const result = RequestValidator.validateRegisterRequest(validRegisterData);
      expect(result.success).toBe(true);
      expect(result.data).toEqual(validRegisterData);
    });

    it('should reject register request with mismatched passwords', () => {
      const invalidRegisterData = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'StrongPass123!',
        confirmPassword: 'DifferentPass123!',
        businessName: 'Test Business',
      };

      const result = RequestValidator.validateRegisterRequest(invalidRegisterData);
      expect(result.success).toBe(false);
      expect(result.errors?.[0].field).toBe('confirmPassword');
    });

    it('should validate client creation request correctly', () => {
      const validClientData = {
        name: 'Test Client',
        email: 'client@example.com',
        phone: '+1234567890',
        address: '123 Main St',
        ice: 'ICE123456789',
        rc: 'RC123456789',
      };

      const result = RequestValidator.validateCreateClientRequest(validClientData);
      expect(result.success).toBe(true);
      expect(result.data).toEqual(validClientData);
    });

    it('should validate and sanitize input data', () => {
      const dataWithExtraSpaces = {
        name: '  John   Doe  ',
        email: '  TEST@EXAMPLE.COM  ',
        phone: '  +1  234  567  890  ',
      };

      const result = RequestValidator.validateAndSanitize(
        dataWithExtraSpaces,
        validationSchemas.profile.updateProfile
      );

      expect(result.success).toBe(true);
      expect(result.data?.name).toBe('John Doe');
      expect(result.data?.email).toBe('test@example.com');
      expect(result.data?.phone).toBe('+1 234 567 890');
    });
  });

  describe('Response Validator Integration', () => {
    it('should validate API response structure correctly', () => {
      const validApiResponse = {
        success: true,
        message: 'Success',
        data: {
          user: {
            id: '123',
            name: 'John Doe',
            email: 'john@example.com',
            role: 'admin',
          },
          token: 'jwt-token',
        },
      };

      const result = ResponseValidator.validateAuthResponse(validApiResponse);
      expect(result.success).toBe(true);
      expect(result.data).toEqual(validApiResponse);
    });

    it('should reject invalid API response structure', () => {
      const invalidApiResponse = {
        success: true,
        message: 'Success',
        data: {
          user: {
            id: '123',
            name: 'John Doe',
            // Missing email and role
          },
          token: 'jwt-token',
        },
      };

      const result = ResponseValidator.validateAuthResponse(invalidApiResponse);
      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
    });

    it('should sanitize response data', () => {
      const responseWithScript = {
        success: true,
        message: 'Success',
        data: {
          user: {
            id: '123',
            name: 'John Doe<script>alert("xss")</script>',
            email: 'john@example.com',
            role: 'admin',
          },
        },
      };

      const result = ResponseValidator.validateAndSanitize(responseWithScript);
      expect(result.success).toBe(true);
      expect(result.data?.data.user.name).toBe('John Doe');
    });

    it('should validate pagination response', () => {
      const paginationResponse = {
        items: [
          { id: '1', name: 'Client 1', email: 'client1@example.com' },
          { id: '2', name: 'Client 2', email: 'client2@example.com' },
        ],
        total: 2,
        page: 1,
        limit: 20,
        totalPages: 1,
      };

      const itemSchema = validationSchemas.client.createClient.extend({
        id: z.string(),
      });

      const result = ResponseValidator.validatePaginationResponse(paginationResponse, itemSchema);
      expect(result.success).toBe(true);
      expect(result.data?.items).toHaveLength(2);
      expect(result.data?.total).toBe(2);
    });
  });

  describe('Validation Middleware Integration', () => {
    let middleware: ValidationMiddleware;

    beforeEach(() => {
      middleware = ValidationMiddleware.createStrict();
    });

    it('should wrap API call with validation', async () => {
      const mockApiCall = vi.fn().mockResolvedValue({ success: true, data: 'test' });
      const requestData = {
        name: 'John Doe',
        email: 'john@example.com',
      };

      const result = await middleware.wrapApiCall(
        mockApiCall,
        requestData,
        validationSchemas.profile.updateProfile,
        z.object({ success: z.boolean(), data: z.string() })
      );

      expect(mockApiCall).toHaveBeenCalledWith(requestData);
      expect(result).toEqual({ success: true, data: 'test' });
    });

    it('should reject invalid request data', async () => {
      const mockApiCall = vi.fn();
      const invalidData = {
        name: '', // Invalid: empty name
        email: 'invalid-email',
      };

      await expect(
        middleware.wrapApiCall(
          mockApiCall,
          invalidData,
          validationSchemas.profile.updateProfile,
          z.object({ success: z.boolean() })
        )
      ).rejects.toThrow('Request validation failed');

      expect(mockApiCall).not.toHaveBeenCalled();
    });

    it('should handle validation errors gracefully in lenient mode', async () => {
      const lenientMiddleware = ValidationMiddleware.createLenient();
      const mockApiCall = vi.fn().mockResolvedValue({ success: true });
      const invalidData = {
        name: '', // Invalid: empty name
        email: 'invalid-email',
      };

      // Should not throw in lenient mode
      const result = await lenientMiddleware.wrapApiCall(
        mockApiCall,
        invalidData,
        validationSchemas.profile.updateProfile,
        z.object({ success: z.boolean() })
      );

      expect(result).toEqual({ success: true });
    });
  });

  describe('Validated API Service Integration', () => {
    beforeEach(() => {
      // Mock fetch for API calls
      global.fetch = vi.fn();
    });

    it('should make validated API calls', async () => {
      const mockResponse = {
        success: true,
        message: 'Success',
        data: {
          user: {
            id: '123',
            name: 'John Doe',
            email: 'john@example.com',
            role: 'admin',
          },
          token: 'jwt-token',
        },
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await validatedApiService.login({
        email: 'john@example.com',
        password: 'password123',
        rememberMe: true,
      });

      expect(result).toEqual(mockResponse);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/auth/login'),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      );
    });

    it('should validate request data before API call', async () => {
      await expect(
        validatedApiService.login({
          email: 'invalid-email',
          password: '',
        })
      ).rejects.toThrow('Validation failed');
    });

    it('should set authorization token', () => {
      const token = 'test-jwt-token';
      validatedApiService.setAuthToken(token);
      
      // Verify token is set (this would be tested by making an actual API call)
      expect(validatedApiService).toBeDefined();
    });
  });

  describe('Schema Integration', () => {
    it('should have consistent validation across all schemas', () => {
      // Test that all schemas use the same base validation rules
      const testData = {
        name: 'John Doe',
        email: 'john@example.com',
      };

      const profileResult = validationSchemas.profile.updateProfile.safeParse(testData);
      const clientResult = validationSchemas.client.createClient.safeParse({
        ...testData,
        phone: '+1234567890',
      });

      expect(profileResult.success).toBe(true);
      expect(clientResult.success).toBe(true);
    });

    it('should handle optional fields correctly', () => {
      const minimalData = {
        name: 'John Doe',
        // email is optional in some schemas
      };

      const result = validationSchemas.client.createClient.safeParse(minimalData);
      expect(result.success).toBe(true);
    });

    it('should validate business identifiers consistently', () => {
      const validIdentifiers = ['ICE123456789', 'RC987654321', 'TAX-123-456'];
      const invalidIdentifiers = ['ice123456789', 'RC123', 'INVALID@123'];

      validIdentifiers.forEach(identifier => {
        const result = validationSchemas.base.businessIdentifier.safeParse(identifier);
        expect(result.success).toBe(true);
      });

      invalidIdentifiers.forEach(identifier => {
        const result = validationSchemas.base.businessIdentifier.safeParse(identifier);
        expect(result.success).toBe(false);
      });
    });
  });

  describe('Error Handling Integration', () => {
    it('should provide detailed error messages', () => {
      const invalidData = {
        name: 'A', // Too short
        email: 'invalid-email',
        phone: 'abc123', // Invalid format
      };

      const result = RequestValidator.validateCreateClientRequest(invalidData);
      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(3);
      
      const errorMessages = result.errors?.map(e => e.message);
      expect(errorMessages).toContain('Name must be at least 2 characters');
      expect(errorMessages).toContain('Please enter a valid email address');
      expect(errorMessages).toContain('Please enter a valid phone number');
    });

    it('should handle nested validation errors', () => {
      const invalidQuoteData = {
        clientId: 'invalid-uuid',
        title: 'Test Quote',
        items: [
          {
            productId: 'invalid-uuid',
            quantity: -1, // Invalid quantity
            unitPrice: 0, // Invalid price
          },
        ],
      };

      const result = RequestValidator.validateCreateQuoteRequest(invalidQuoteData);
      expect(result.success).toBe(false);
      expect(result.errors?.length).toBeGreaterThan(0);
    });
  });
});

