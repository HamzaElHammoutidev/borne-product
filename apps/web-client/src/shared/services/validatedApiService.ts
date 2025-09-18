import { ValidatedHttpClient, createValidatedHttpClient } from '../validation/validatedHttpClient';
import { RequestValidator } from '../validation/requestValidator';
import { ResponseValidator } from '../validation/responseValidator';
import { validationSchemas } from '../validation/validationSchemas';
import { z } from 'zod';

/**
 * Validated API Service
 * Provides a centralized service for making validated API calls
 * Integrates request/response validation with error handling
 */

export interface ApiServiceConfig {
  baseURL: string;
  defaultHeaders?: Record<string, string>;
  timeout?: number;
  validateRequests?: boolean;
  validateResponses?: boolean;
  sanitizeData?: boolean;
  logValidationErrors?: boolean;
}

export class ValidatedApiService {
  private httpClient: ValidatedHttpClient;
  private config: ApiServiceConfig;

  constructor(config: ApiServiceConfig) {
    this.config = config;
    this.httpClient = createValidatedHttpClient({
      baseURL: config.baseURL,
      defaultHeaders: config.defaultHeaders,
      timeout: config.timeout,
      validateRequests: config.validateRequests ?? true,
      validateResponses: config.validateResponses ?? true,
      sanitizeData: config.sanitizeData ?? true,
      logValidationErrors: config.logValidationErrors ?? true,
    });
  }

  /**
   * Set authorization token
   */
  setAuthToken(token: string): void {
    this.httpClient.setAuthToken(token);
  }

  /**
   * Clear authorization token
   */
  clearAuthToken(): void {
    this.httpClient.clearAuthToken();
  }

  /**
   * Set default headers
   */
  setDefaultHeaders(headers: Record<string, string>): void {
    this.httpClient.setDefaultHeaders(headers);
  }

  // Authentication endpoints
  async login(credentials: any) {
    return this.httpClient.post(
      '/auth/login',
      credentials,
      validationSchemas.auth.login,
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          user: z.object({
            id: z.string(),
            name: z.string(),
            email: z.string().email(),
            role: z.string(),
          }),
          token: z.string(),
        }),
      })
    );
  }

  async register(userData: any) {
    return this.httpClient.post(
      '/auth/register',
      userData,
      validationSchemas.auth.register,
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          user: z.object({
            id: z.string(),
            name: z.string(),
            email: z.string().email(),
            role: z.string(),
          }),
          token: z.string(),
        }),
      })
    );
  }

  async forgotPassword(request: any) {
    return this.httpClient.post(
      '/auth/forgot-password',
      request,
      validationSchemas.auth.forgotPassword,
      z.object({
        success: z.boolean(),
        message: z.string(),
      })
    );
  }

  async resetPassword(request: any) {
    return this.httpClient.post(
      '/auth/reset-password',
      request,
      validationSchemas.auth.resetPassword,
      z.object({
        success: z.boolean(),
        message: z.string(),
      })
    );
  }

  // Profile endpoints
  async getProfile() {
    return this.httpClient.get(
      '/users/profile',
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          user: validationSchemas.profile.updateProfile.extend({
            id: z.string(),
            role: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
        }),
      })
    );
  }

  async updateProfile(profileData: any) {
    return this.httpClient.patch(
      '/users/profile',
      profileData,
      validationSchemas.profile.updateProfile,
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          user: validationSchemas.profile.updateProfile.extend({
            id: z.string(),
            role: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
        }),
      })
    );
  }

  async changePassword(passwordData: any) {
    return this.httpClient.patch(
      '/users/change-password',
      passwordData,
      validationSchemas.auth.changePassword,
      z.object({
        success: z.boolean(),
        message: z.string(),
      })
    );
  }

  // Client endpoints
  async getClients(filters?: any) {
    return this.httpClient.get(
      '/clients',
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          clients: z.array(validationSchemas.client.createClient.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          })),
          total: z.number(),
          page: z.number(),
          limit: z.number(),
          totalPages: z.number(),
        }),
      })
    );
  }

  async getClient(clientId: string) {
    return this.httpClient.get(
      `/clients/${clientId}`,
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          client: validationSchemas.client.createClient.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
        }),
      })
    );
  }

  async createClient(clientData: any) {
    return this.httpClient.post(
      '/clients',
      clientData,
      validationSchemas.client.createClient,
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          client: validationSchemas.client.createClient.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
        }),
      })
    );
  }

  async updateClient(clientId: string, clientData: any) {
    return this.httpClient.put(
      `/clients/${clientId}`,
      clientData,
      validationSchemas.client.updateClient,
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          client: validationSchemas.client.updateClient.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
        }),
      })
    );
  }

  async deleteClient(clientId: string) {
    return this.httpClient.delete(
      `/clients/${clientId}`,
      z.object({
        success: z.boolean(),
        message: z.string(),
      })
    );
  }

  // Product endpoints
  async getProducts(filters?: any) {
    return this.httpClient.get(
      '/products',
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          products: z.array(validationSchemas.product.createProduct.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          })),
          total: z.number(),
          page: z.number(),
          limit: z.number(),
          totalPages: z.number(),
        }),
      })
    );
  }

  async getProduct(productId: string) {
    return this.httpClient.get(
      `/products/${productId}`,
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          product: validationSchemas.product.createProduct.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
        }),
      })
    );
  }

  async createProduct(productData: any) {
    return this.httpClient.post(
      '/products',
      productData,
      validationSchemas.product.createProduct,
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          product: validationSchemas.product.createProduct.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
        }),
      })
    );
  }

  async updateProduct(productId: string, productData: any) {
    return this.httpClient.put(
      `/products/${productId}`,
      productData,
      validationSchemas.product.updateProduct,
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          product: validationSchemas.product.updateProduct.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
        }),
      })
    );
  }

  async deleteProduct(productId: string) {
    return this.httpClient.delete(
      `/products/${productId}`,
      z.object({
        success: z.boolean(),
        message: z.string(),
      })
    );
  }

  // Quote endpoints
  async getQuotes(filters?: any) {
    return this.httpClient.get(
      '/quotes',
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          quotes: z.array(validationSchemas.quote.createQuote.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          })),
          total: z.number(),
          page: z.number(),
          limit: z.number(),
          totalPages: z.number(),
        }),
      })
    );
  }

  async getQuote(quoteId: string) {
    return this.httpClient.get(
      `/quotes/${quoteId}`,
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          quote: validationSchemas.quote.createQuote.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
        }),
      })
    );
  }

  async createQuote(quoteData: any) {
    return this.httpClient.post(
      '/quotes',
      quoteData,
      validationSchemas.quote.createQuote,
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          quote: validationSchemas.quote.createQuote.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
        }),
      })
    );
  }

  async updateQuote(quoteId: string, quoteData: any) {
    return this.httpClient.put(
      `/quotes/${quoteId}`,
      quoteData,
      validationSchemas.quote.updateQuote,
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          quote: validationSchemas.quote.updateQuote.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
        }),
      })
    );
  }

  async deleteQuote(quoteId: string) {
    return this.httpClient.delete(
      `/quotes/${quoteId}`,
      z.object({
        success: z.boolean(),
        message: z.string(),
      })
    );
  }

  // Invoice endpoints
  async getInvoices(filters?: any) {
    return this.httpClient.get(
      '/invoices',
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          invoices: z.array(validationSchemas.invoice.createInvoice.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          })),
          total: z.number(),
          page: z.number(),
          limit: z.number(),
          totalPages: z.number(),
        }),
      })
    );
  }

  async getInvoice(invoiceId: string) {
    return this.httpClient.get(
      `/invoices/${invoiceId}`,
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          invoice: validationSchemas.invoice.createInvoice.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
        }),
      })
    );
  }

  async createInvoice(invoiceData: any) {
    return this.httpClient.post(
      '/invoices',
      invoiceData,
      validationSchemas.invoice.createInvoice,
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          invoice: validationSchemas.invoice.createInvoice.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
        }),
      })
    );
  }

  async updateInvoice(invoiceId: string, invoiceData: any) {
    return this.httpClient.put(
      `/invoices/${invoiceId}`,
      invoiceData,
      validationSchemas.invoice.updateInvoice,
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          invoice: validationSchemas.invoice.updateInvoice.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
        }),
      })
    );
  }

  async deleteInvoice(invoiceId: string) {
    return this.httpClient.delete(
      `/invoices/${invoiceId}`,
      z.object({
        success: z.boolean(),
        message: z.string(),
      })
    );
  }

  // Business settings endpoints
  async getBusinessSettings() {
    return this.httpClient.get(
      '/business/settings',
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          settings: validationSchemas.business.updateBusiness.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
        }),
      })
    );
  }

  async updateBusinessSettings(settingsData: any) {
    return this.httpClient.patch(
      '/business/settings',
      settingsData,
      validationSchemas.business.updateBusiness,
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          settings: validationSchemas.business.updateBusiness.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
        }),
      })
    );
  }

  async getNumberingSettings() {
    return this.httpClient.get(
      '/business/numbering',
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          settings: validationSchemas.business.numberingSettings.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
        }),
      })
    );
  }

  async updateNumberingSettings(settingsData: any) {
    return this.httpClient.patch(
      '/business/numbering',
      settingsData,
      validationSchemas.business.numberingSettings,
      z.object({
        success: z.boolean(),
        message: z.string(),
        data: z.object({
          settings: validationSchemas.business.numberingSettings.extend({
            id: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
        }),
      })
    );
  }

  // Generic methods for custom endpoints
  async get<T>(url: string, responseSchema?: z.ZodSchema<T>): Promise<T> {
    return this.httpClient.get(url, responseSchema);
  }

  async post<T>(url: string, data?: any, requestSchema?: z.ZodSchema, responseSchema?: z.ZodSchema<T>): Promise<T> {
    return this.httpClient.post(url, data, requestSchema, responseSchema);
  }

  async put<T>(url: string, data?: any, requestSchema?: z.ZodSchema, responseSchema?: z.ZodSchema<T>): Promise<T> {
    return this.httpClient.put(url, data, requestSchema, responseSchema);
  }

  async patch<T>(url: string, data?: any, requestSchema?: z.ZodSchema, responseSchema?: z.ZodSchema<T>): Promise<T> {
    return this.httpClient.patch(url, data, requestSchema, responseSchema);
  }

  async delete<T>(url: string, responseSchema?: z.ZodSchema<T>): Promise<T> {
    return this.httpClient.delete(url, responseSchema);
  }
}

// Create default instance
export const validatedApiService = new ValidatedApiService({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api',
  validateRequests: true,
  validateResponses: true,
  sanitizeData: true,
  logValidationErrors: true,
});

