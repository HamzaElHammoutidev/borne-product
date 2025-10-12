import { z } from 'zod';
import { InvoiceStatus, InvoicePriority, PaymentMethod, Currency } from '@/shared/types/invoice';

/**
 * Comprehensive validation schemas for invoice management
 * Provides consistent validation across the frontend application
 */

// Common validation patterns
const invoiceNumberPattern = /^[A-Z0-9\-]+$/;
const currencyPattern = /^[A-Z]{3}$/;
const uuidPattern = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

// Base validation schemas
export const invoiceBaseSchemas = {
  invoiceNumber: z.string()
    .min(1, 'Invoice number is required')
    .max(50, 'Invoice number must not exceed 50 characters')
    .regex(invoiceNumberPattern, 'Invoice number must contain only uppercase letters, numbers, and hyphens')
    .transform(val => val.trim().toUpperCase()),

  clientId: z.string()
    .min(1, 'Client ID is required')
    .regex(uuidPattern, 'Invalid client ID format'),

  issueDate: z.string()
    .min(1, 'Issue date is required')
    .refine((date) => !isNaN(Date.parse(date)), 'Invalid issue date format')
    .refine((date) => new Date(date) <= new Date(), 'Issue date cannot be in the future'),

  dueDate: z.string()
    .optional()
    .refine((date) => !date || !isNaN(Date.parse(date)), 'Invalid due date format'),

  status: z.enum(['draft', 'sent', 'paid', 'overdue', 'cancelled', 'archived'] as const),

  priority: z.enum(['low', 'medium', 'high'] as const),

  currency: z.enum(['EUR', 'USD', 'GBP', 'CAD', 'AUD', 'CHF', 'JPY'] as const),

  amount: z.number()
    .min(0, 'Amount must be non-negative')
    .max(999999.99, 'Amount exceeds maximum allowed')
    .multipleOf(0.01, 'Amount must have at most 2 decimal places'),

  percentage: z.number()
    .min(0, 'Percentage must be non-negative')
    .max(100, 'Percentage cannot exceed 100%')
    .multipleOf(0.01, 'Percentage must have at most 2 decimal places'),

  notes: z.string()
    .optional()
    .refine((val) => !val || val.length <= 1000, 'Notes must not exceed 1000 characters')
    .transform(val => val?.trim() || ''),

  terms: z.string()
    .optional()
    .refine((val) => !val || val.length <= 500, 'Terms must not exceed 500 characters')
    .transform(val => val?.trim() || ''),

  tags: z.array(z.string())
    .optional()
    .refine((tags) => !tags || tags.length <= 10, 'Maximum 10 tags allowed')
    .refine((tags) => !tags || tags.every(tag => tag.length <= 50), 'Each tag must not exceed 50 characters'),

  paymentTerms: z.string()
    .optional()
    .refine((val) => !val || val.length <= 500, 'Payment terms must not exceed 500 characters')
    .transform(val => val?.trim() || ''),
};

// Invoice item validation schema
export const invoiceItemSchema = z.object({
  id: z.string().optional(), // Optional for new items
  productId: z.string().uuid('Invalid product ID').optional(),
  description: z.string()
    .min(1, 'Item description is required')
    .max(500, 'Description must not exceed 500 characters')
    .transform(val => val.trim()),
  quantity: z.number()
    .min(0.001, 'Quantity must be greater than 0')
    .max(999999.999, 'Quantity exceeds maximum allowed')
    .multipleOf(0.001, 'Quantity must have at most 3 decimal places'),
  unitPrice: invoiceBaseSchemas.amount,
  taxRate: invoiceBaseSchemas.percentage,
  sortOrder: z.number()
    .int('Sort order must be an integer')
    .min(0, 'Sort order must be non-negative')
    .optional()
    .default(0),
}).refine((data) => {
  // Calculate line total and VAT amount
  const lineTotal = data.quantity * data.unitPrice;
  const vatAmount = lineTotal * (data.taxRate / 100);
  
  // Validate calculated amounts are reasonable
  return lineTotal >= 0 && vatAmount >= 0;
}, {
  message: 'Invalid item calculation',
  path: ['quantity']
});

// Payment validation schema
export const paymentSchema = z.object({
  id: z.string().optional(), // Optional for new payments
  invoiceId: z.string().uuid('Invalid invoice ID'),
  amount: invoiceBaseSchemas.amount,
  paymentDate: z.string()
    .min(1, 'Payment date is required')
    .refine((date) => !isNaN(Date.parse(date)), 'Invalid payment date format'),
  paymentMethod: z.enum(['bank_transfer', 'credit_card', 'cash', 'check', 'paypal', 'other'] as const),
  reference: z.string()
    .optional()
    .refine((val) => !val || val.length <= 255, 'Reference must not exceed 255 characters')
    .transform(val => val?.trim() || ''),
  notes: z.string()
    .optional()
    .refine((val) => !val || val.length <= 500, 'Payment notes must not exceed 500 characters')
    .transform(val => val?.trim() || ''),
  createdBy: z.string().uuid('Invalid user ID'),
});

// Main invoice validation schemas
export const invoiceSchemas = {
  createInvoice: z.object({
    invoiceNumber: invoiceBaseSchemas.invoiceNumber,
    clientId: invoiceBaseSchemas.clientId,
    issueDate: invoiceBaseSchemas.issueDate,
    dueDate: invoiceBaseSchemas.dueDate,
    status: invoiceBaseSchemas.status.default('draft'),
    priority: invoiceBaseSchemas.priority.default('medium'),
    currency: invoiceBaseSchemas.currency.default('EUR'),
    subtotal: invoiceBaseSchemas.amount,
    totalVat: invoiceBaseSchemas.amount,
    totalAmount: invoiceBaseSchemas.amount,
    paidAmount: invoiceBaseSchemas.amount.default(0),
    items: z.array(invoiceItemSchema)
      .min(1, 'At least one item is required')
      .max(100, 'Maximum 100 items allowed'),
    paymentTerms: invoiceBaseSchemas.paymentTerms,
    notes: invoiceBaseSchemas.notes,
    terms: invoiceBaseSchemas.terms,
    tags: invoiceBaseSchemas.tags,
    quoteId: z.string().uuid('Invalid quote ID').optional(),
    quoteRef: z.string()
      .optional()
      .refine((val) => !val || val.length <= 100, 'Quote reference must not exceed 100 characters'),
    businessId: z.string().uuid('Invalid business ID'),
    enterpriseId: z.string().uuid('Invalid enterprise ID'),
    createdBy: z.string().uuid('Invalid user ID'),
  }).refine((data) => {
    // Validate financial calculations
    const calculatedSubtotal = data.items.reduce((sum, item) => 
      sum + (item.quantity * item.unitPrice), 0);
    const calculatedVat = data.items.reduce((sum, item) => 
      sum + (item.quantity * item.unitPrice * item.taxRate / 100), 0);
    const calculatedTotal = calculatedSubtotal + calculatedVat;
    
    // Allow small rounding differences (0.01)
    const subtotalDiff = Math.abs(data.subtotal - calculatedSubtotal);
    const vatDiff = Math.abs(data.totalVat - calculatedVat);
    const totalDiff = Math.abs(data.totalAmount - calculatedTotal);
    
    return subtotalDiff <= 0.01 && vatDiff <= 0.01 && totalDiff <= 0.01;
  }, {
    message: 'Financial calculations do not match item totals',
    path: ['items']
  }).refine((data) => {
    // Validate due date is after issue date
    if (data.dueDate) {
      return new Date(data.dueDate) >= new Date(data.issueDate);
    }
    return true;
  }, {
    message: 'Due date must be on or after issue date',
    path: ['dueDate']
  }),

  updateInvoice: z.object({
    invoiceNumber: invoiceBaseSchemas.invoiceNumber.optional(),
    clientId: invoiceBaseSchemas.clientId.optional(),
    issueDate: invoiceBaseSchemas.issueDate.optional(),
    dueDate: invoiceBaseSchemas.dueDate.optional(),
    status: invoiceBaseSchemas.status.optional(),
    priority: invoiceBaseSchemas.priority.optional(),
    currency: invoiceBaseSchemas.currency.optional(),
    subtotal: invoiceBaseSchemas.amount.optional(),
    totalVat: invoiceBaseSchemas.amount.optional(),
    totalAmount: invoiceBaseSchemas.amount.optional(),
    paidAmount: invoiceBaseSchemas.amount.optional(),
    items: z.array(invoiceItemSchema).optional(),
    paymentTerms: invoiceBaseSchemas.paymentTerms.optional(),
    notes: invoiceBaseSchemas.notes.optional(),
    terms: invoiceBaseSchemas.terms.optional(),
    tags: invoiceBaseSchemas.tags.optional(),
    quoteId: z.string().uuid('Invalid quote ID').optional(),
    quoteRef: z.string()
      .optional()
      .refine((val) => !val || val.length <= 100, 'Quote reference must not exceed 100 characters'),
    lastModifiedBy: z.string().uuid('Invalid user ID').optional(),
  }),

  searchFilters: z.object({
    globalSearch: z.string().optional(),
    invoiceNumber: z.string().optional(),
    clientName: z.string().optional(),
    clientEmail: z.string().optional(),
    issueDateFrom: z.string().optional(),
    issueDateTo: z.string().optional(),
    dueDateFrom: z.string().optional(),
    dueDateTo: z.string().optional(),
    createdDateFrom: z.string().optional(),
    createdDateTo: z.string().optional(),
    status: z.array(z.enum(['draft', 'sent', 'paid', 'overdue', 'cancelled', 'archived'] as const)).optional(),
    priority: z.array(z.enum(['low', 'medium', 'high'] as const)).optional(),
    amountFrom: z.number().min(0).optional(),
    amountTo: z.number().min(0).optional(),
    paidAmountFrom: z.number().min(0).optional(),
    paidAmountTo: z.number().min(0).optional(),
    remainingAmountFrom: z.number().min(0).optional(),
    remainingAmountTo: z.number().min(0).optional(),
    clientId: z.array(z.string().uuid()).optional(),
    clientTags: z.array(z.string()).optional(),
    businessId: z.string().uuid().optional(),
    enterpriseId: z.string().uuid().optional(),
    createdBy: z.array(z.string().uuid()).optional(),
    hasPayments: z.boolean().optional(),
    isOverdue: z.boolean().optional(),
    hasNotes: z.boolean().optional(),
    hasQuote: z.boolean().optional(),
    currency: z.array(z.enum(['EUR', 'USD', 'GBP', 'CAD', 'AUD', 'CHF', 'JPY'] as const)).optional(),
    sortBy: z.enum(['invoiceNumber', 'issueDate', 'dueDate', 'totalAmount', 'status', 'createdAt', 'priority'] as const).optional(),
    sortOrder: z.enum(['asc', 'desc'] as const).optional(),
    page: z.number().int().min(1).optional(),
    limit: z.number().int().min(1).max(100).optional(),
  }),

  bulkOperation: z.object({
    invoiceIds: z.array(z.string().uuid())
      .min(1, 'At least one invoice ID is required')
      .max(100, 'Maximum 100 invoices can be processed at once'),
    operation: z.enum(['mark_as_sent', 'mark_as_paid', 'archive', 'delete', 'send_reminders'] as const),
    parameters: z.record(z.any()).optional(),
  }),

  exportOptions: z.object({
    format: z.enum(['csv', 'excel', 'pdf'] as const),
    includeItems: z.boolean().default(true),
    includePayments: z.boolean().default(true),
    includeClientDetails: z.boolean().default(true),
    dateRange: z.object({
      from: z.string().refine((date) => !isNaN(Date.parse(date)), 'Invalid start date'),
      to: z.string().refine((date) => !isNaN(Date.parse(date)), 'Invalid end date'),
    }).optional(),
    statusFilter: z.array(z.enum(['draft', 'sent', 'paid', 'overdue', 'cancelled', 'archived'] as const)).optional(),
    clientFilter: z.array(z.string().uuid()).optional(),
    currency: z.enum(['EUR', 'USD', 'GBP', 'CAD', 'AUD', 'CHF', 'JPY'] as const).optional(),
  }).refine((data) => {
    // Validate date range
    if (data.dateRange) {
      return new Date(data.dateRange.from) <= new Date(data.dateRange.to);
    }
    return true;
  }, {
    message: 'Start date must be before or equal to end date',
    path: ['dateRange']
  }),
};

// Status transition validation
export const statusTransitionSchema = z.object({
  from: invoiceBaseSchemas.status,
  to: invoiceBaseSchemas.status,
}).refine((data) => {
  const validTransitions: Record<InvoiceStatus, InvoiceStatus[]> = {
    draft: ['sent', 'cancelled'],
    sent: ['paid', 'overdue', 'cancelled'],
    paid: ['archived'],
    overdue: ['paid', 'cancelled'],
    cancelled: ['archived'],
    archived: []
  };
  
  return validTransitions[data.from].includes(data.to);
}, {
  message: 'Invalid status transition',
  path: ['to']
});

// Business rules validation
export const businessRulesSchema = {
  validateDueDateAfterIssueDate: (issueDate: string, dueDate: string) => {
    return new Date(dueDate) >= new Date(issueDate);
  },
  
  validateTotalAmountCalculation: (items: any[]) => {
    const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    const vat = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice * item.taxRate / 100), 0);
    return {
      subtotal: Math.round(subtotal * 100) / 100,
      totalVat: Math.round(vat * 100) / 100,
      totalAmount: Math.round((subtotal + vat) * 100) / 100
    };
  },
  
  validateInvoiceNumberUniqueness: async (invoiceNumber: string, businessId: string, excludeId?: string) => {
    // This would typically call an API to check uniqueness
    // For now, we'll return a placeholder
    return true;
  },
  
  validateOverdueStatus: (dueDate: string, status: InvoiceStatus) => {
    if (status === 'paid' || status === 'cancelled' || status === 'archived') {
      return false;
    }
    return new Date(dueDate) < new Date();
  }
};

// Type exports for use in components
export type CreateInvoiceFormData = z.infer<typeof invoiceSchemas.createInvoice>;
export type UpdateInvoiceFormData = z.infer<typeof invoiceSchemas.updateInvoice>;
export type InvoiceSearchFiltersData = z.infer<typeof invoiceSchemas.searchFilters>;
export type BulkOperationData = z.infer<typeof invoiceSchemas.bulkOperation>;
export type ExportOptionsData = z.infer<typeof invoiceSchemas.exportOptions>;
export type InvoiceItemFormData = z.infer<typeof invoiceItemSchema>;
export type PaymentFormData = z.infer<typeof paymentSchema>;
export type StatusTransitionData = z.infer<typeof statusTransitionSchema>;

// =============================================================================
// PROGRESSIVE WIZARD VALIDATION SCHEMAS
// Enterprise-grade step-by-step invoice creation validation
// =============================================================================

// =============================================================================
// STEP 1: Client Selection
// =============================================================================

export const invoiceClientStepSchema = z.object({
  clientId: z.string()
    .uuid('Invalid client ID format')
    .min(1, 'Please select a client'),
});

export type InvoiceClientStepData = z.infer<typeof invoiceClientStepSchema>;

// =============================================================================
// STEP 2: Invoice Details
// =============================================================================

export const invoiceDetailsStepSchema = z.object({
  issueDate: z.string()
    .min(1, 'Issue date is required')
    .refine((date) => !isNaN(Date.parse(date)), {
      message: 'Invalid date format',
    })
    .refine((date) => {
      const issueDate = new Date(date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return issueDate <= today;
    }, {
      message: 'Issue date cannot be in the future',
    }),
  
  dueDate: z.string()
    .optional()
    .refine((date) => !date || !isNaN(Date.parse(date)), {
      message: 'Invalid due date format',
    }),
  
  notes: z.string()
    .max(2000, 'Notes cannot exceed 2000 characters')
    .optional(),
  
  paymentTerms: z.string()
    .max(500, 'Payment terms cannot exceed 500 characters')
    .optional(),
}).refine((data) => {
  if (!data.dueDate || !data.issueDate) return true;
  
  const issueDate = new Date(data.issueDate);
  const dueDate = new Date(data.dueDate);
  
  return dueDate >= issueDate;
}, {
  message: 'Due date must be on or after issue date',
  path: ['dueDate'],
});

export type InvoiceDetailsStepData = z.infer<typeof invoiceDetailsStepSchema>;

// =============================================================================
// STEP 3: Line Items
// =============================================================================

export const invoiceLineItemSchema = z.object({
  id: z.string().optional(),
  productId: z.string().uuid().optional(),
  description: z.string()
    .min(1, 'Description is required')
    .max(500, 'Description cannot exceed 500 characters'),
  
  quantity: z.number()
    .positive('Quantity must be greater than 0')
    .max(999999, 'Quantity too large'),
  
  unitPrice: z.number()
    .min(0, 'Unit price cannot be negative')
    .max(999999.99, 'Unit price too large'),
  
  taxRate: z.number()
    .int('Tax rate must be a whole number')
    .min(0, 'Tax rate cannot be negative')
    .max(100, 'Tax rate cannot exceed 100%')
    .default(20),
  
  discountPercentage: z.number()
    .min(0, 'Discount percentage cannot be negative')
    .max(100, 'Discount percentage cannot exceed 100%')
    .optional()
    .default(0),
  
  discountAmount: z.number()
    .min(0, 'Discount amount cannot be negative')
    .optional()
    .default(0),
  
  unit: z.string()
    .max(200, 'Unit cannot exceed 200 characters')
    .optional()
    .default('pièce'),
  
  notes: z.string()
    .max(1000, 'Notes cannot exceed 1000 characters')
    .optional(),
  
  sortOrder: z.number().int().min(0).optional().default(0),
});

export const invoiceItemsStepSchema = z.object({
  items: z.array(invoiceLineItemSchema)
    .min(1, 'At least one item is required')
    .max(100, 'Maximum 100 items allowed per invoice'),
});

export type InvoiceLineItemData = z.infer<typeof invoiceLineItemSchema>;
export type InvoiceItemsStepData = z.infer<typeof invoiceItemsStepSchema>;

// =============================================================================
// STEP 4: Invoice-Level Adjustments (Discounts/Fees)
// =============================================================================

export const invoiceAdjustmentsStepSchema = z.object({
  discountPercentage: z.number()
    .min(0, 'Discount percentage cannot be negative')
    .max(100, 'Discount percentage cannot exceed 100%')
    .optional()
    .default(0),
  
  discountAmount: z.number()
    .min(0, 'Discount amount cannot be negative')
    .max(999999.99, 'Discount amount too large')
    .optional()
    .default(0),
  
  shippingFee: z.number()
    .min(0, 'Shipping fee cannot be negative')
    .max(999999.99, 'Shipping fee too large')
    .optional()
    .default(0),
}).refine((data) => {
  // Ensure only one discount type is used at a time
  const hasPercentage = data.discountPercentage && data.discountPercentage > 0;
  const hasAmount = data.discountAmount && data.discountAmount > 0;
  return !hasPercentage || !hasAmount;
}, {
  message: 'Please use either percentage or fixed amount discount, not both',
  path: ['discountAmount'],
});

export type InvoiceAdjustmentsStepData = z.infer<typeof invoiceAdjustmentsStepSchema>;

// =============================================================================
// STEP 5: Review & Finalize
// =============================================================================

export const invoiceReviewStepSchema = z.object({
  customerReference: z.string()
    .max(100, 'Customer reference cannot exceed 100 characters')
    .optional(),
  
  projectName: z.string()
    .max(255, 'Project name cannot exceed 255 characters')
    .optional(),
  
  deliveryAddress: z.string()
    .max(500, 'Delivery address cannot exceed 500 characters')
    .optional(),
  
  internalNotes: z.string()
    .max(1000, 'Internal notes cannot exceed 1000 characters')
    .optional(),
});

export type InvoiceReviewStepData = z.infer<typeof invoiceReviewStepSchema>;

// =============================================================================
// Complete Invoice Wizard Schema (All Steps Combined)
// =============================================================================

export const completeInvoiceWizardSchema = invoiceClientStepSchema
  .merge(invoiceDetailsStepSchema)
  .merge(invoiceItemsStepSchema)
  .merge(invoiceAdjustmentsStepSchema)
  .merge(invoiceReviewStepSchema);

export type CompleteInvoiceWizardData = z.infer<typeof completeInvoiceWizardSchema>;

// =============================================================================
// Wizard-Specific Validation Helper Functions
// =============================================================================

/**
 * Calculate default due date (30 days from issue date)
 */
export function calculateDefaultDueDate(issueDate: string, paymentTermDays: number = 30): string {
  const issue = new Date(issueDate);
  const dueDate = new Date(issue);
  dueDate.setDate(dueDate.getDate() + paymentTermDays);
  
  return dueDate.toISOString().split('T')[0];
}

/**
 * Validate date range (issue date must be before due date)
 */
export function validateInvoiceDateRange(issueDate: string, dueDate?: string): boolean {
  if (!dueDate) return true;
  
  const issue = new Date(issueDate);
  const due = new Date(dueDate);
  
  return due >= issue;
}

/**
 * Check if invoice is overdue based on due date
 */
export function isInvoiceOverdue(dueDate: string): boolean {
  const due = new Date(dueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  return due < today;
}

/**
 * Calculate days until due (negative if overdue)
 */
export function calculateDaysUntilDue(dueDate: string): number {
  const due = new Date(dueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const diffTime = due.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  return diffDays;
}

// =============================================================================
// Wizard Error Messages (i18n ready)
// =============================================================================

export const invoiceWizardValidationMessages = {
  clientRequired: 'Please select a client',
  issueDateRequired: 'Issue date is required',
  issueDateFuture: 'Issue date cannot be in the future',
  dueDateBeforeIssue: 'Due date must be on or after issue date',
  itemsRequired: 'At least one item is required',
  descriptionRequired: 'Item description is required',
  quantityPositive: 'Quantity must be greater than 0',
  priceNonNegative: 'Price cannot be negative',
  taxRateRange: 'Tax rate must be between 0 and 100',
  discountExceedsSubtotal: 'Discount cannot exceed subtotal',
  dueDateTooSoon: 'Due date is very soon, consider extending payment terms',
};
