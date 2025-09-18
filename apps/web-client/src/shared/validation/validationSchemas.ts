import { z } from 'zod';

/**
 * Comprehensive validation schemas for enterprise-level data validation
 * Provides consistent validation across the frontend application
 */

// Common validation patterns
const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const phonePattern = /^[+]?[0-9\s\-\(\)]{7,20}$/;
const strongPasswordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
const namePattern = /^[a-zA-ZÀ-ÿ\s\-'\.]+$/;
const businessIdentifierPattern = /^[A-Z0-9\-]{2,50}$/;
const urlPattern = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/;
const uuidPattern = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

// Base validation schemas
export const baseSchemas = {
  email: z.string()
    .min(1, 'Email is required')
    .max(255, 'Email must not exceed 255 characters')
    .regex(emailPattern, 'Please enter a valid email address')
    .transform(email => email.trim().toLowerCase()),

  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must not exceed 128 characters')
    .regex(strongPasswordPattern, 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),

  name: z.string()
    .min(2, 'Name must be at least 2 characters')
    .max(255, 'Name must not exceed 255 characters')
    .regex(namePattern, 'Name can only contain letters, spaces, hyphens, apostrophes, and periods')
    .transform(name => name.trim().replace(/\s+/g, ' ')),

  phone: z.string()
    .regex(phonePattern, 'Please enter a valid phone number')
    .max(20, 'Phone number must not exceed 20 characters')
    .optional()
    .or(z.literal(''))
    .transform(phone => phone ? phone.trim().replace(/\s+/g, ' ') : ''),

  uuid: z.string()
    .min(1, 'ID is required')
    .regex(uuidPattern, 'Invalid ID format'),

  price: z.number()
    .min(0.01, 'Price must be greater than 0')
    .max(999999.99, 'Price must not exceed 999,999.99'),

  quantity: z.number()
    .int('Quantity must be a whole number')
    .min(0, 'Quantity must be non-negative'),

  percentage: z.number()
    .min(0, 'Percentage must be non-negative')
    .max(100, 'Percentage must not exceed 100'),

  url: z.string()
    .regex(urlPattern, 'Please enter a valid URL')
    .max(500, 'URL must not exceed 500 characters')
    .optional()
    .or(z.literal('')),

  businessIdentifier: z.string()
    .regex(businessIdentifierPattern, 'Business identifier must contain only uppercase letters, numbers, and hyphens')
    .max(50, 'Business identifier must not exceed 50 characters')
    .optional()
    .or(z.literal('')),

  address: z.string()
    .max(500, 'Address must not exceed 500 characters')
    .optional()
    .or(z.literal(''))
    .transform(addr => addr ? addr.trim().replace(/\s+/g, ' ') : ''),
};

// Authentication schemas
export const authSchemas = {
  login: z.object({
    email: baseSchemas.email,
    password: z.string().min(1, 'Password is required'),
    rememberMe: z.boolean().optional().default(false),
  }),

  register: z.object({
    name: baseSchemas.name,
    email: baseSchemas.email,
    password: baseSchemas.password,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    businessName: z.string()
      .min(2, 'Business name must be at least 2 characters')
      .max(255, 'Business name must not exceed 255 characters')
      .optional()
      .or(z.literal('')),
  }).refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  }),

  forgotPassword: z.object({
    email: baseSchemas.email,
  }),

  resetPassword: z.object({
    token: z.string().min(1, 'Reset token is required'),
    password: baseSchemas.password,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  }).refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  }),

  changePassword: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: baseSchemas.password,
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  }).refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  }),
};

// Profile schemas
export const profileSchemas = {
  updateProfile: z.object({
    name: baseSchemas.name,
    email: baseSchemas.email,
    phone: baseSchemas.phone,
    address: baseSchemas.address,
  }),

  changePassword: authSchemas.changePassword,
};

// Client schemas
export const clientSchemas = {
  createClient: z.object({
    name: baseSchemas.name,
    email: baseSchemas.email.optional().or(z.literal('')),
    phone: baseSchemas.phone,
    address: baseSchemas.address,
    ice: baseSchemas.businessIdentifier,
    rc: baseSchemas.businessIdentifier,
  }),

  updateClient: z.object({
    name: baseSchemas.name,
    email: baseSchemas.email.optional().or(z.literal('')),
    phone: baseSchemas.phone,
    address: baseSchemas.address,
    ice: baseSchemas.businessIdentifier,
    rc: baseSchemas.businessIdentifier,
  }),
};

// Product schemas
const createProductSchema = z.object({
  name: baseSchemas.name,
  description: z.string()
    .max(1000, 'Description must not exceed 1000 characters')
    .optional()
    .or(z.literal('')),
  price: baseSchemas.price,
  vatRate: baseSchemas.percentage,
  unit: z.string()
    .min(1, 'Unit is required')
    .max(20, 'Unit must not exceed 20 characters'),
  category: z.string()
    .min(1, 'Category is required')
    .max(100, 'Category must not exceed 100 characters'),
  sku: z.string()
    .max(50, 'SKU must not exceed 50 characters')
    .optional()
    .or(z.literal('')),
});

export const productSchemas = {
  createProduct: createProductSchema,
  updateProduct: createProductSchema,
};

// Quote schemas
const createQuoteSchema = z.object({
  clientId: baseSchemas.uuid,
  title: z.string()
    .min(1, 'Title is required')
    .max(255, 'Title must not exceed 255 characters'),
  description: z.string()
    .max(1000, 'Description must not exceed 1000 characters')
    .optional()
    .or(z.literal('')),
  validUntil: z.date()
    .min(new Date(), 'Valid until date must be in the future')
    .optional(),
  items: z.array(z.object({
    productId: baseSchemas.uuid,
    quantity: baseSchemas.quantity,
    unitPrice: baseSchemas.price,
    discount: baseSchemas.percentage.optional().default(0),
  })).min(1, 'At least one item is required'),
});

export const quoteSchemas = {
  createQuote: createQuoteSchema,
  updateQuote: createQuoteSchema,
};

// Invoice schemas
const createInvoiceSchema = z.object({
  clientId: baseSchemas.uuid,
  quoteId: baseSchemas.uuid.optional(),
  title: z.string()
    .min(1, 'Title is required')
    .max(255, 'Title must not exceed 255 characters'),
  description: z.string()
    .max(1000, 'Description must not exceed 1000 characters')
    .optional()
    .or(z.literal('')),
  dueDate: z.date()
    .min(new Date(), 'Due date must be in the future')
    .optional(),
  items: z.array(z.object({
    productId: baseSchemas.uuid,
    quantity: baseSchemas.quantity,
    unitPrice: baseSchemas.price,
    discount: baseSchemas.percentage.optional().default(0),
  })).min(1, 'At least one item is required'),
});

export const invoiceSchemas = {
  createInvoice: createInvoiceSchema,
  updateInvoice: createInvoiceSchema,
};

// Business settings schemas
export const businessSchemas = {
  updateBusiness: z.object({
    name: baseSchemas.name,
    address: baseSchemas.address,
    phone: baseSchemas.phone,
    email: baseSchemas.email.optional().or(z.literal('')),
    website: baseSchemas.url,
    taxId: baseSchemas.businessIdentifier,
    ice: baseSchemas.businessIdentifier,
    rc: baseSchemas.businessIdentifier,
    logo: z.string().optional().or(z.literal('')),
  }),

  numberingSettings: z.object({
    quotePrefix: z.string()
      .min(1, 'Quote prefix is required')
      .max(10, 'Prefix must not exceed 10 characters'),
    invoicePrefix: z.string()
      .min(1, 'Invoice prefix is required')
      .max(10, 'Prefix must not exceed 10 characters'),
    quoteStartNumber: baseSchemas.quantity.min(1, 'Start number must be at least 1'),
    invoiceStartNumber: baseSchemas.quantity.min(1, 'Start number must be at least 1'),
    quoteFormat: z.string()
      .min(1, 'Quote format is required')
      .max(50, 'Format must not exceed 50 characters'),
    invoiceFormat: z.string()
      .min(1, 'Invoice format is required')
      .max(50, 'Format must not exceed 50 characters'),
  }),
};

// Search and filter schemas
export const searchSchemas = {
  clientSearch: z.object({
    query: z.string().max(255, 'Search query must not exceed 255 characters').optional(),
    page: z.number().int().min(1).default(1),
    limit: z.number().int().min(1).max(100).default(20),
    sortBy: z.enum(['name', 'email', 'createdAt']).default('name'),
    sortOrder: z.enum(['asc', 'desc']).default('asc'),
  }),

  productSearch: z.object({
    query: z.string().max(255, 'Search query must not exceed 255 characters').optional(),
    category: z.string().max(100, 'Category must not exceed 100 characters').optional(),
    page: z.number().int().min(1).default(1),
    limit: z.number().int().min(1).max(100).default(20),
    sortBy: z.enum(['name', 'price', 'createdAt']).default('name'),
    sortOrder: z.enum(['asc', 'desc']).default('asc'),
  }),
};

// Export all schemas
export const validationSchemas = {
  base: baseSchemas,
  auth: authSchemas,
  profile: profileSchemas,
  client: clientSchemas,
  product: productSchemas,
  quote: quoteSchemas,
  invoice: invoiceSchemas,
  business: businessSchemas,
  search: searchSchemas,
};

// Utility functions
export const validateField = <T>(schema: z.ZodSchema<T>, value: unknown): { success: boolean; error?: string } => {
  try {
    schema.parse(value);
    return { success: true };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.errors[0]?.message };
    }
    return { success: false, error: 'Validation failed' };
  }
};

export const sanitizeInput = (input: string): string => {
  if (!input) return '';
  
  return input
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/<script[^>]*>.*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, '');
};

export const validateAndSanitize = <T>(schema: z.ZodSchema<T>, data: unknown): { success: boolean; data?: T; errors?: string[] } => {
  try {
    const result = schema.parse(data);
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors = error.errors.map(err => err.message);
      return { success: false, errors };
    }
    return { success: false, errors: ['Validation failed'] };
  }
};
