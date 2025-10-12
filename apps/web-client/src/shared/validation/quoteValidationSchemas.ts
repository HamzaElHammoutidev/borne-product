import { z } from 'zod';

/**
 * Enterprise-grade validation schemas for Quote module
 * Implements progressive disclosure validation with real-time feedback
 * 
 * @version 1.0
 * @author BizSecure Frontend Team
 */

// =============================================================================
// STEP 1: Client Selection
// =============================================================================

export const quoteClientStepSchema = z.object({
  clientId: z.string()
    .uuid('Invalid client ID format')
    .min(1, 'Please select a client'),
});

export type QuoteClientStepData = z.infer<typeof quoteClientStepSchema>;

// =============================================================================
// STEP 2: Quote Details
// =============================================================================

export const quoteDetailsStepSchema = z.object({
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
  
  validUntil: z.string()
    .optional()
    .refine((date) => !date || !isNaN(Date.parse(date)), {
      message: 'Invalid validity date format',
    }),
  
  notes: z.string()
    .max(2000, 'Notes cannot exceed 2000 characters')
    .optional(),
  
  termsConditions: z.string()
    .max(2000, 'Terms and conditions cannot exceed 2000 characters')
    .optional(),
}).refine((data) => {
  if (!data.validUntil || !data.issueDate) return true;
  
  const issueDate = new Date(data.issueDate);
  const validUntil = new Date(data.validUntil);
  
  return validUntil > issueDate;
}, {
  message: 'Valid until date must be after issue date',
  path: ['validUntil'],
});

export type QuoteDetailsStepData = z.infer<typeof quoteDetailsStepSchema>;

// =============================================================================
// STEP 3: Line Items
// =============================================================================

export const quoteItemSchema = z.object({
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
  
  vatRate: z.number()
    .int('VAT rate must be a whole number')
    .min(0, 'VAT rate cannot be negative')
    .max(100, 'VAT rate cannot exceed 100%')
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

export const quoteItemsStepSchema = z.object({
  items: z.array(quoteItemSchema)
    .min(1, 'At least one item is required')
    .max(100, 'Maximum 100 items allowed per quote'),
});

export type QuoteItemData = z.infer<typeof quoteItemSchema>;
export type QuoteItemsStepData = z.infer<typeof quoteItemsStepSchema>;

// =============================================================================
// STEP 4: Quote-Level Pricing (Discounts)
// =============================================================================

export const quotePricingStepSchema = z.object({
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
}).refine((data) => {
  // Ensure only one discount type is used at a time
  const hasPercentage = data.discountPercentage && data.discountPercentage > 0;
  const hasAmount = data.discountAmount && data.discountAmount > 0;
  return !hasPercentage || !hasAmount;
}, {
  message: 'Please use either percentage or fixed amount discount, not both',
  path: ['discountAmount'],
});

export type QuotePricingStepData = z.infer<typeof quotePricingStepSchema>;

// =============================================================================
// STEP 5: Review & Finalize
// =============================================================================

export const quoteReviewStepSchema = z.object({
  deliveryAddress: z.string()
    .max(500, 'Delivery address cannot exceed 500 characters')
    .optional(),
  
  customerReference: z.string()
    .max(100, 'Customer reference cannot exceed 100 characters')
    .optional(),
  
  projectName: z.string()
    .max(255, 'Project name cannot exceed 255 characters')
    .optional(),
});

export type QuoteReviewStepData = z.infer<typeof quoteReviewStepSchema>;

// =============================================================================
// Complete Quote Schema (All Steps Combined)
// =============================================================================

export const completeQuoteSchema = quoteClientStepSchema
  .merge(quoteDetailsStepSchema)
  .merge(quoteItemsStepSchema)
  .merge(quotePricingStepSchema)
  .merge(quoteReviewStepSchema);

export type CompleteQuoteData = z.infer<typeof completeQuoteSchema>;

// =============================================================================
// Validation Helper Functions
// =============================================================================

/**
 * Validate date range (issue date must be before valid until)
 */
export function validateDateRange(issueDate: string, validUntil?: string): boolean {
  if (!validUntil) return true;
  
  const issue = new Date(issueDate);
  const valid = new Date(validUntil);
  
  return valid > issue;
}

/**
 * Calculate default valid until date (30 days from issue date)
 */
export function calculateDefaultValidUntil(issueDate: string, validityDays: number = 30): string {
  const issue = new Date(issueDate);
  const validUntil = new Date(issue);
  validUntil.setDate(validUntil.getDate() + validityDays);
  
  return validUntil.toISOString().split('T')[0];
}

/**
 * Validate total discount doesn't exceed subtotal
 */
export function validateTotalDiscount(
  subtotal: number,
  discountPercentage?: number,
  discountAmount?: number
): { valid: boolean; message?: string } {
  let totalDiscount = 0;
  
  if (discountPercentage && discountPercentage > 0) {
    totalDiscount += (subtotal * discountPercentage) / 100;
  }
  
  if (discountAmount && discountAmount > 0) {
    totalDiscount += discountAmount;
  }
  
  if (totalDiscount > subtotal) {
    return {
      valid: false,
      message: 'Total discount cannot exceed subtotal amount',
    };
  }
  
  return { valid: true };
}

// =============================================================================
// Business Rules Validation
// =============================================================================

/**
 * Validate quote can be sent
 */
export const canSendQuoteSchema = completeQuoteSchema.refine(
  (data) => data.items && data.items.length > 0,
  { message: 'Quote must have at least one item to be sent' }
).refine(
  (data) => !!data.validUntil,
  { message: 'Quote must have a validity date to be sent', path: ['validUntil'] }
);

/**
 * Status transition validation
 */
export const quoteStatusTransitionSchema = z.object({
  from: z.enum(['DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED']),
  to: z.enum(['DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED']),
}).refine((data) => {
  const validTransitions: Record<string, string[]> = {
    DRAFT: ['SENT', 'CANCELLED'],
    SENT: ['ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED'],
    ACCEPTED: ['CANCELLED'],
    REJECTED: [],
    EXPIRED: [],
    CANCELLED: [],
  };
  
  return validTransitions[data.from]?.includes(data.to) ?? false;
}, {
  message: 'Invalid status transition',
  path: ['to'],
});

// =============================================================================
// Error Messages (i18n ready)
// =============================================================================

export const quoteValidationMessages = {
  clientRequired: 'Please select a client',
  issueDateRequired: 'Issue date is required',
  issueDateFuture: 'Issue date cannot be in the future',
  validUntilAfterIssue: 'Valid until date must be after issue date',
  itemsRequired: 'At least one item is required',
  descriptionRequired: 'Item description is required',
  quantityPositive: 'Quantity must be greater than 0',
  priceNonNegative: 'Price cannot be negative',
  vatRateRange: 'VAT rate must be between 0 and 100',
  discountExceedsSubtotal: 'Discount cannot exceed subtotal',
  invalidStatusTransition: 'This status change is not allowed',
};

export default {
  quoteClientStepSchema,
  quoteDetailsStepSchema,
  quoteItemSchema,
  quoteItemsStepSchema,
  quotePricingStepSchema,
  quoteReviewStepSchema,
  completeQuoteSchema,
  canSendQuoteSchema,
  quoteStatusTransitionSchema,
  quoteValidationMessages,
};


