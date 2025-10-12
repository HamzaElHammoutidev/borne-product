# Enterprise Quoting Module - Remaining Implementation Tasks

## 📋 Status Summary
**Completed**: Backend Core (Domain, Services, API, Lifecycle) ✅  
**Remaining**: Integration, Frontend, Testing, Documentation  
**Estimated Remaining Effort**: 40% of total implementation

---

## 🎯 Task Breakdown

### Priority 1: Critical Backend Integration

#### Task 1.1: Business Settings Integration
**Status**: ⏳ Not Started  
**File**: `QuoteService.java`  
**Dependencies**: BusinessSettingsJpaRepository

**Implementation Steps**:
1. Add dependency injection in QuoteService:
   ```java
   private final BusinessSettingsJpaRepository businessSettingsRepository;
   ```

2. Update `createQuote()` method:
   ```java
   // Fetch business settings
   BusinessSettingsEntity settings = businessSettingsRepository
       .findByBusinessId(businessId)
       .orElse(null);
   
   // Set validUntil if not provided
   if (quote.getValidUntil() == null && settings != null) {
       int validityDays = settings.getQuoteValidityDays() != null 
           ? settings.getQuoteValidityDays() 
           : 30;
       quote.setValidUntil(quote.getIssueDate().plusDays(validityDays));
   }
   ```

3. Update `QuotePricingService.calculateItemPricing()`:
   ```java
   // Use default VAT from settings if product has no VAT rate
   if (item.getVatRate() == null || item.getVatRate() == 0) {
       BusinessSettingsEntity settings = businessSettingsRepository
           .findByBusinessId(businessId)
           .orElse(null);
       int defaultVat = (settings != null && settings.getDefaultVatRate() != null)
           ? settings.getDefaultVatRate()
           : 20;
       item.setVatRate(defaultVat);
   }
   ```

**Files to Modify**:
- `QuoteService.java` - Add settings lookup in createQuote
- `QuotePricingService.java` - Add settings lookup for default VAT
- Both services need `BusinessSettingsJpaRepository` injected

---

#### Task 1.2: QuoteToInvoiceConverter Enhancement
**Status**: ⏳ Not Started  
**File**: `QuoteToInvoiceConverter.java`  
**Location**: `com.bizsecure.portal.module.invoice.application.service.QuoteToInvoiceConverter`

**Implementation Steps**:
1. Add dependency injection:
   ```java
   private final AtomicNumberingService numberingService;
   private final QuoteService quoteService;
   private final QuoteRepository quoteRepository;
   ```

2. Update conversion method:
   ```java
   @Transactional
   public InvoiceResponse convertQuoteToInvoice(UUID quoteId, UUID businessId, UUID userId) {
       // Fetch quote
       Quote quote = quoteRepository.findByIdAndBusinessId(quoteId, businessId)
           .orElseThrow(() -> new ResourceNotFoundException("Quote", quoteId.toString()));
       
       // Validate quote can be converted
       if (!quote.canBeConvertedToInvoice()) {
           throw new IllegalStateException(
               "Quote must be ACCEPTED and not expired to convert to invoice");
       }
       
       if (quote.getConvertedToInvoice()) {
           throw new IllegalStateException(
               "Quote has already been converted to invoice: " + quote.getInvoiceId());
       }
       
       // Generate invoice number atomically
       String invoiceNumber = numberingService.getNextNumber(
           businessId,
           NumberingSequence.SequenceType.INVOICE,
           null
       );
       
       // Create invoice from quote
       CreateInvoiceRequest invoiceRequest = new CreateInvoiceRequest();
       invoiceRequest.setClientId(quote.getClientId());
       invoiceRequest.setInvoiceNumber(invoiceNumber);
       invoiceRequest.setIssueDate(LocalDate.now());
       
       // Copy payment terms from business settings
       BusinessSettingsEntity settings = businessSettingsRepository
           .findByBusinessId(businessId)
           .orElse(null);
       if (settings != null && settings.getInvoicePaymentTerms() != null) {
           invoiceRequest.setDueDate(
               LocalDate.now().plusDays(settings.getInvoicePaymentTerms()));
       }
       
       // Copy quote data
       invoiceRequest.setNotes(quote.getNotes());
       invoiceRequest.setTerms(quote.getTermsConditions());
       
       // Copy quote items
       List<CreateInvoiceItemRequest> items = quote.getItems().stream()
           .map(this::mapQuoteItemToInvoiceItem)
           .collect(Collectors.toList());
       invoiceRequest.setItems(items);
       
       // Create invoice
       Invoice invoice = invoiceService.createInvoice(businessId, invoiceRequest);
       
       // Mark quote as converted
       quote.markAsConvertedToInvoice(invoice.getId(), userId);
       quoteRepository.save(quote);
       
       log.info("Quote {} converted to invoice {}", quoteId, invoice.getId());
       
       return invoiceMapper.toResponse(invoice);
   }
   
   private CreateInvoiceItemRequest mapQuoteItemToInvoiceItem(QuoteItem quoteItem) {
       CreateInvoiceItemRequest item = new CreateInvoiceItemRequest();
       item.setProductId(quoteItem.getProductId());
       item.setDescription(quoteItem.getDescription());
       item.setQuantity(quoteItem.getQuantity());
       item.setUnitPrice(quoteItem.getUnitPrice());
       item.setVatRate(quoteItem.getVatRate());
       item.setDiscountAmount(quoteItem.getDiscountAmount());
       item.setDiscountPercentage(quoteItem.getDiscountPercentage());
       item.setSortOrder(quoteItem.getSortOrder());
       return item;
   }
   ```

3. Add controller endpoint in InvoiceController:
   ```java
   @PostMapping("/convert-from-quote/{quoteId}")
   @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
   @Operation(summary = "Convert quote to invoice")
   public ResponseEntity<ApiResponse<InvoiceResponse>> convertFromQuote(
           @PathVariable UUID quoteId) {
       UUID businessId = securityUtils.getCurrentUserBusinessId();
       UUID userId = securityUtils.getCurrentUserId();
       InvoiceResponse invoice = quoteToInvoiceConverter.convertQuoteToInvoice(
           quoteId, businessId, userId);
       return createdResponse("Quote converted to invoice successfully", invoice);
   }
   ```

**Files to Modify**:
- `QuoteToInvoiceConverter.java` - Implement conversion logic
- `InvoiceController.java` - Add conversion endpoint
- Test atomic conversion with rollback on failure

---

### Priority 2: Frontend Implementation

#### Task 2.1: Validation Schemas
**Status**: ⏳ Not Started  
**File**: `bizsecure-portal/apps/web-client/src/shared/validation/quoteValidationSchemas.ts`

**Implementation**:
```typescript
import { z } from 'zod';

// Client selection step
export const quoteClientStepSchema = z.object({
  clientId: z.string().uuid('Invalid client ID'),
});

// Quote details step
export const quoteDetailsStepSchema = z.object({
  issueDate: z.string().refine((date) => !isNaN(Date.parse(date)), {
    message: 'Invalid issue date',
  }),
  validUntil: z.string().optional().refine(
    (date) => !date || !isNaN(Date.parse(date)),
    { message: 'Invalid validity date' }
  ),
}).refine(
  (data) => {
    if (!data.validUntil) return true;
    return new Date(data.validUntil) > new Date(data.issueDate);
  },
  {
    message: 'Valid until date must be after issue date',
    path: ['validUntil'],
  }
);

// Line items step
export const quoteItemSchema = z.object({
  productId: z.string().uuid().optional(),
  description: z.string().min(1, 'Description is required'),
  quantity: z.number().positive('Quantity must be positive'),
  unitPrice: z.number().min(0, 'Price must be non-negative'),
  vatRate: z.number().min(0).max(100),
  discountPercentage: z.number().min(0).max(100).optional(),
  discountAmount: z.number().min(0).optional(),
});

export const quoteItemsStepSchema = z.object({
  items: z.array(quoteItemSchema).min(1, 'At least one item is required'),
});

// Pricing step
export const quotePricingStepSchema = z.object({
  discountPercentage: z.number().min(0).max(100).optional(),
  discountAmount: z.number().min(0).optional(),
});

// Review step
export const quoteReviewStepSchema = z.object({
  notes: z.string().optional(),
  termsConditions: z.string().optional(),
});

// Complete quote schema
export const completeQuoteSchema = quoteClientStepSchema
  .merge(quoteDetailsStepSchema)
  .merge(quoteItemsStepSchema)
  .merge(quotePricingStepSchema)
  .merge(quoteReviewStepSchema);
```

---

#### Task 2.2: QuoteFormWizard Component
**Status**: ⏳ Not Started  
**File**: `bizsecure-portal/apps/web-client/src/features/quotes/QuoteFormWizard.tsx`

**Component Structure**:
```typescript
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { 
  quoteClientStepSchema, 
  quoteDetailsStepSchema,
  quoteItemsStepSchema,
  quotePricingStepSchema,
  quoteReviewStepSchema 
} from '@/shared/validation/quoteValidationSchemas';

// Step components (to be created)
import QuoteClientStep from './steps/QuoteClientStep';
import QuoteDetailsStep from './steps/QuoteDetailsStep';
import QuoteItemsStep from './steps/QuoteItemsStep';
import QuotePricingStep from './steps/QuotePricingStep';
import QuoteReviewStep from './steps/QuoteReviewStep';

// Pricing summary sidebar
import QuotePricingSummary from './QuotePricingSummary';

const STEPS = [
  { id: 1, title: 'Client', schema: quoteClientStepSchema },
  { id: 2, title: 'Details', schema: quoteDetailsStepSchema },
  { id: 3, title: 'Items', schema: quoteItemsStepSchema },
  { id: 4, title: 'Pricing', schema: quotePricingStepSchema },
  { id: 5, title: 'Review', schema: quoteReviewStepSchema },
];

export default function QuoteFormWizard() {
  const [currentStep, setCurrentStep] = useState(1);
  const [quoteData, setQuoteData] = useState({});
  
  const form = useForm({
    resolver: zodResolver(STEPS[currentStep - 1].schema),
    defaultValues: quoteData,
  });
  
  const handleNext = async (data) => {
    setQuoteData({ ...quoteData, ...data });
    if (currentStep < STEPS.length) {
      setCurrentStep(currentStep + 1);
    } else {
      // Submit quote
      await submitQuote({ ...quoteData, ...data });
    }
  };
  
  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };
  
  const renderStep = () => {
    switch (currentStep) {
      case 1: return <QuoteClientStep form={form} />;
      case 2: return <QuoteDetailsStep form={form} />;
      case 3: return <QuoteItemsStep form={form} />;
      case 4: return <QuotePricingStep form={form} />;
      case 5: return <QuoteReviewStep form={form} data={quoteData} />;
      default: return null;
    }
  };
  
  return (
    <div className="flex gap-6">
      {/* Main form area */}
      <div className="flex-1">
        {/* Progress indicator */}
        <div className="mb-6">
          <div className="flex justify-between">
            {STEPS.map((step) => (
              <div 
                key={step.id}
                className={`flex-1 ${
                  step.id === currentStep ? 'text-primary' : 'text-muted'
                }`}
              >
                <div className="text-sm">{step.title}</div>
                <div className="h-1 bg-primary mt-2" 
                     style={{ width: step.id <= currentStep ? '100%' : '0%' }}
                />
              </div>
            ))}
          </div>
        </div>
        
        {/* Step content */}
        <form onSubmit={form.handleSubmit(handleNext)}>
          {renderStep()}
          
          {/* Navigation buttons */}
          <div className="flex justify-between mt-6">
            <Button 
              type="button" 
              variant="outline" 
              onClick={handleBack}
              disabled={currentStep === 1}
            >
              Back
            </Button>
            <Button type="submit">
              {currentStep === STEPS.length ? 'Create Quote' : 'Next'}
            </Button>
          </div>
        </form>
      </div>
      
      {/* Pricing summary sidebar (sticky) */}
      <QuotePricingSummary data={quoteData} />
    </div>
  );
}
```

---

#### Task 2.3: QuotePricingSummary Component
**Status**: ⏳ Not Started  
**File**: `bizsecure-portal/apps/web-client/src/features/quotes/QuotePricingSummary.tsx`

**Implementation**:
```typescript
import React, { useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

interface QuotePricingSummaryProps {
  data: {
    items?: Array<{
      quantity: number;
      unitPrice: number;
      vatRate?: number;
      discountPercentage?: number;
      discountAmount?: number;
    }>;
    discountPercentage?: number;
    discountAmount?: number;
  };
}

export default function QuotePricingSummary({ data }: QuotePricingSummaryProps) {
  const calculations = useMemo(() => {
    if (!data.items || data.items.length === 0) {
      return { subtotal: 0, discount: 0, vat: 0, total: 0 };
    }
    
    // Calculate line totals
    let subtotal = 0;
    data.items.forEach(item => {
      let lineTotal = item.quantity * item.unitPrice;
      
      // Apply item-level discounts
      if (item.discountPercentage) {
        lineTotal -= (lineTotal * item.discountPercentage) / 100;
      }
      if (item.discountAmount) {
        lineTotal -= item.discountAmount;
      }
      
      subtotal += Math.max(0, lineTotal);
    });
    
    // Apply quote-level discount
    let discount = 0;
    if (data.discountPercentage) {
      discount += (subtotal * data.discountPercentage) / 100;
    }
    if (data.discountAmount) {
      discount += data.discountAmount;
    }
    
    const discountedSubtotal = Math.max(0, subtotal - discount);
    
    // Calculate VAT
    let vat = 0;
    data.items.forEach(item => {
      const itemVat = item.vatRate || 20;
      let lineTotal = item.quantity * item.unitPrice;
      
      // Apply item discounts
      if (item.discountPercentage) {
        lineTotal -= (lineTotal * item.discountPercentage) / 100;
      }
      if (item.discountAmount) {
        lineTotal -= item.discountAmount;
      }
      
      // Proportional adjustment for quote discount
      if (subtotal > 0) {
        lineTotal = lineTotal * (discountedSubtotal / subtotal);
      }
      
      vat += (lineTotal * itemVat) / 100;
    });
    
    const total = discountedSubtotal + vat;
    
    return { subtotal: discountedSubtotal, discount, vat, total };
  }, [data]);
  
  return (
    <Card className="w-80 sticky top-4">
      <CardHeader>
        <CardTitle>Pricing Summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex justify-between">
          <span>Subtotal:</span>
          <span>{calculations.subtotal.toFixed(2)} MAD</span>
        </div>
        {calculations.discount > 0 && (
          <div className="flex justify-between text-red-600">
            <span>Discount:</span>
            <span>-{calculations.discount.toFixed(2)} MAD</span>
          </div>
        )}
        <div className="flex justify-between">
          <span>VAT:</span>
          <span>{calculations.vat.toFixed(2)} MAD</span>
        </div>
        <div className="flex justify-between font-bold text-lg border-t pt-2">
          <span>Total:</span>
          <span>{calculations.total.toFixed(2)} MAD</span>
        </div>
      </CardContent>
    </Card>
  );
}
```

---

### Priority 3: Testing & Documentation

#### Task 3.1: Backend Unit Tests
**Files to Create**:
1. `QuotePricingServiceTest.java`
2. `QuoteStatusServiceTest.java`
3. `QuoteExpirationSchedulerTest.java`
4. `QuoteTest.java` (domain entity tests)

**Test Coverage Required**:
- ✅ Pricing calculations (with/without discounts)
- ✅ State transitions (valid/invalid)
- ✅ Expiration logic
- ✅ Tenant isolation
- ✅ Optimistic locking

#### Task 3.2: Integration Tests
**Files to Create**:
1. `QuoteControllerIntegrationTest.java`
2. `QuoteToInvoiceConverterIntegrationTest.java`

**Test Scenarios**:
- Complete quote lifecycle (create → send → accept → convert)
- Idempotency (retry same create request)
- Concurrent updates (optimistic locking)
- Authorization (RBAC)

#### Task 3.3: Documentation
**Files to Create**:
1. `QUOTING_ARCHITECTURE.md` - Mermaid diagrams
2. `QUOTING_API_EXAMPLES.md` - API usage examples
3. Update OpenAPI annotations in QuoteController

**Diagrams Needed**:
- Quote lifecycle state machine
- Pricing calculation flow
- Quote-to-invoice conversion flow

---

## 🔧 Quick Reference

### Service Dependencies
```
QuoteService depends on:
- QuoteRepository
- QuoteItemRepository
- ClientRepositoryPort
- SecurityUtils
- WebSocketService
- AtomicNumberingService ✅
- QuotePricingService ✅
- QuoteStatusService ✅
```

### API Endpoints Summary
```
POST   /quotes              - Create quote
GET    /quotes/{id}         - Get quote
PUT    /quotes/{id}         - Update quote
DELETE /quotes/{id}         - Delete quote
GET    /quotes              - List quotes
POST   /quotes/search       - Search quotes
GET    /quotes/stats        - Statistics
POST   /quotes/{id}/send    - Send quote ✅
POST   /quotes/{id}/accept  - Accept quote ✅
POST   /quotes/{id}/reject  - Reject quote ✅
POST   /quotes/{id}/cancel  - Cancel quote ✅
POST   /invoices/convert-from-quote/{quoteId} - Convert ⏳
```

---

## 📊 Implementation Checklist

### Backend ✅ (100%)
- [x] Domain entities enhanced
- [x] Service layer complete
- [x] API endpoints implemented
- [x] Repository methods added
- [x] Lifecycle management
- [x] Expiration scheduler

### Integration ⏳ (33%)
- [ ] Business settings integration
- [x] Numbering service integration
- [ ] Quote-to-invoice converter

### Frontend ⏳ (0%)
- [ ] Validation schemas
- [ ] Form wizard
- [ ] Step components
- [ ] Pricing summary
- [ ] State-driven UI

### Testing ⏳ (0%)
- [ ] Unit tests
- [ ] Integration tests
- [ ] E2E tests

### Documentation ⏳ (0%)
- [ ] Architecture diagrams
- [ ] API examples
- [ ] OpenAPI enhancement

---

**Total Progress**: 60% Complete


