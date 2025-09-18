import { describe, it, expect } from 'vitest';
import { validationSchemas } from '../validationSchemas';

describe('Validation Schemas', () => {
  describe('Base Schemas', () => {
    describe('email', () => {
      it('should validate valid email', () => {
        const result = validationSchemas.base.email.safeParse('test@example.com');
        expect(result.success).toBe(true);
      });

      it('should reject invalid email', () => {
        const result = validationSchemas.base.email.safeParse('invalid-email');
        expect(result.success).toBe(false);
      });

      it('should transform email to lowercase', () => {
        const result = validationSchemas.base.email.parse('TEST@EXAMPLE.COM');
        expect(result).toBe('test@example.com');
      });

      it('should reject email that is too long', () => {
        const longEmail = 'a'.repeat(250) + '@example.com';
        const result = validationSchemas.base.email.safeParse(longEmail);
        expect(result.success).toBe(false);
      });
    });

    describe('password', () => {
      it('should validate strong password', () => {
        const result = validationSchemas.base.password.safeParse('StrongPass123!');
        expect(result.success).toBe(true);
      });

      it('should reject weak password', () => {
        const result = validationSchemas.base.password.safeParse('weak');
        expect(result.success).toBe(false);
      });

      it('should reject password without special character', () => {
        const result = validationSchemas.base.password.safeParse('StrongPass123');
        expect(result.success).toBe(false);
      });

      it('should reject password that is too long', () => {
        const longPassword = 'A'.repeat(130);
        const result = validationSchemas.base.password.safeParse(longPassword);
        expect(result.success).toBe(false);
      });
    });

    describe('name', () => {
      it('should validate valid name', () => {
        const result = validationSchemas.base.name.safeParse('John Doe');
        expect(result.success).toBe(true);
      });

      it('should validate name with special characters', () => {
        const result = validationSchemas.base.name.safeParse("Jean-Pierre O'Connor");
        expect(result.success).toBe(true);
      });

      it('should reject name with numbers', () => {
        const result = validationSchemas.base.name.safeParse('John123');
        expect(result.success).toBe(false);
      });

      it('should normalize whitespace', () => {
        const result = validationSchemas.base.name.parse('  John   Doe  ');
        expect(result).toBe('John Doe');
      });
    });

    describe('phone', () => {
      it('should validate valid phone number', () => {
        const result = validationSchemas.base.phone.safeParse('+1234567890');
        expect(result.success).toBe(true);
      });

      it('should validate phone with spaces and dashes', () => {
        const result = validationSchemas.base.phone.safeParse('+1 (234) 567-890');
        expect(result.success).toBe(true);
      });

      it('should reject invalid phone number', () => {
        const result = validationSchemas.base.phone.safeParse('abc123');
        expect(result.success).toBe(false);
      });

      it('should handle empty phone as optional', () => {
        const result = validationSchemas.base.phone.safeParse('');
        expect(result.success).toBe(true);
      });
    });

    describe('price', () => {
      it('should validate valid price', () => {
        const result = validationSchemas.base.price.safeParse(99.99);
        expect(result.success).toBe(true);
      });

      it('should reject negative price', () => {
        const result = validationSchemas.base.price.safeParse(-10);
        expect(result.success).toBe(false);
      });

      it('should reject price that is too high', () => {
        const result = validationSchemas.base.price.safeParse(1000000);
        expect(result.success).toBe(false);
      });
    });
  });

  describe('Authentication Schemas', () => {
    describe('login', () => {
      it('should validate valid login data', () => {
        const result = validationSchemas.auth.login.safeParse({
          email: 'test@example.com',
          password: 'password123',
          rememberMe: true,
        });
        expect(result.success).toBe(true);
      });

      it('should reject login without email', () => {
        const result = validationSchemas.auth.login.safeParse({
          password: 'password123',
        });
        expect(result.success).toBe(false);
      });
    });

    describe('register', () => {
      it('should validate valid registration data', () => {
        const result = validationSchemas.auth.register.safeParse({
          name: 'John Doe',
          email: 'test@example.com',
          password: 'StrongPass123!',
          confirmPassword: 'StrongPass123!',
          businessName: 'Test Business',
        });
        expect(result.success).toBe(true);
      });

      it('should reject registration with mismatched passwords', () => {
        const result = validationSchemas.auth.register.safeParse({
          name: 'John Doe',
          email: 'test@example.com',
          password: 'StrongPass123!',
          confirmPassword: 'DifferentPass123!',
          businessName: 'Test Business',
        });
        expect(result.success).toBe(false);
      });
    });
  });

  describe('Client Schemas', () => {
    describe('createClient', () => {
      it('should validate valid client data', () => {
        const result = validationSchemas.client.createClient.safeParse({
          name: 'Test Client',
          email: 'client@example.com',
          phone: '+1234567890',
          address: '123 Main St',
          ice: 'ICE123456789',
          rc: 'RC123456789',
        });
        expect(result.success).toBe(true);
      });

      it('should reject client without name', () => {
        const result = validationSchemas.client.createClient.safeParse({
          email: 'client@example.com',
          phone: '+1234567890',
        });
        expect(result.success).toBe(false);
      });
    });
  });

  describe('Product Schemas', () => {
    describe('createProduct', () => {
      it('should validate valid product data', () => {
        const result = validationSchemas.product.createProduct.safeParse({
          name: 'Test Product',
          description: 'A test product',
          price: 99.99,
          vatRate: 20,
          unit: 'piece',
          category: 'Electronics',
          sku: 'SKU123',
        });
        expect(result.success).toBe(true);
      });

      it('should reject product without required fields', () => {
        const result = validationSchemas.product.createProduct.safeParse({
          name: 'Test Product',
          price: 99.99,
        });
        expect(result.success).toBe(false);
      });
    });
  });

  describe('Quote Schemas', () => {
    describe('createQuote', () => {
      it('should validate valid quote data', () => {
        const result = validationSchemas.quote.createQuote.safeParse({
          clientId: '550e8400-e29b-41d4-a716-446655440000',
          title: 'Test Quote',
          description: 'A test quote',
          validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
          items: [
            {
              productId: '550e8400-e29b-41d4-a716-446655440001',
              quantity: 2,
              unitPrice: 99.99,
              discount: 10,
            },
          ],
        });
        expect(result.success).toBe(true);
      });

      it('should reject quote without items', () => {
        const result = validationSchemas.quote.createQuote.safeParse({
          clientId: '550e8400-e29b-41d4-a716-446655440000',
          title: 'Test Quote',
          items: [],
        });
        expect(result.success).toBe(false);
      });
    });
  });

  describe('Business Schemas', () => {
    describe('updateBusiness', () => {
      it('should validate valid business data', () => {
        const result = validationSchemas.business.updateBusiness.safeParse({
          name: 'Test Business',
          address: '123 Business St',
          phone: '+1234567890',
          email: 'business@example.com',
          website: 'https://example.com',
          taxId: 'TAX123456789',
          ice: 'ICE123456789',
          rc: 'RC123456789',
          logo: 'logo.png',
        });
        expect(result.success).toBe(true);
      });

      it('should reject business with invalid URL', () => {
        const result = validationSchemas.business.updateBusiness.safeParse({
          name: 'Test Business',
          website: 'invalid-url',
        });
        expect(result.success).toBe(false);
      });
    });
  });

  describe('Search Schemas', () => {
    describe('clientSearch', () => {
      it('should validate valid search parameters', () => {
        const result = validationSchemas.search.clientSearch.safeParse({
          query: 'test client',
          page: 1,
          limit: 20,
          sortBy: 'name',
          sortOrder: 'asc',
        });
        expect(result.success).toBe(true);
      });

      it('should use default values', () => {
        const result = validationSchemas.search.clientSearch.parse({});
        expect(result.page).toBe(1);
        expect(result.limit).toBe(20);
        expect(result.sortBy).toBe('name');
        expect(result.sortOrder).toBe('asc');
      });
    });
  });
});

