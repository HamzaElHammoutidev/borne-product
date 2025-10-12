package com.bizsecure.portal.module.catalog.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.common.error.ResourceNotFoundException;
import com.bizsecure.portal.module.catalog.application.dto.PriceBreakdownResponse;
import com.bizsecure.portal.module.catalog.application.dto.PriceResolutionRequest;
import com.bizsecure.portal.module.catalog.application.service.PriceResolutionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Pricing REST Controller
 * Handles price resolution with promotions and dynamic pricing rules
 * 
 * Enterprise features:
 * - Dynamic price calculation with context
 * - Promotion application
 * - Pricing rules evaluation
 * - Detailed breakdown with explain mode
 */
@RestController
@RequestMapping("/v1/catalog/pricing")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Catalog - Pricing", description = "Price resolution APIs with promotions and dynamic pricing")
public class PricingController extends BaseController {
    
    private final PriceResolutionService priceResolutionService;
    
    /**
     * Resolve product price with context
     */
    @GetMapping("/products/{productId}/price")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "Resolve product price", 
               description = "Calculate final price with promotions, pricing rules, and tax. Use explain=true for breakdown.")
    public ResponseEntity<ApiResponse<PriceBreakdownResponse>> resolvePrice(
            @Parameter(description = "Product ID") @PathVariable UUID productId,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Parameter(description = "Quantity") 
            @RequestParam(defaultValue = "1") BigDecimal quantity,
            @Parameter(description = "Customer ID") 
            @RequestParam(required = false) UUID customerId,
            @Parameter(description = "Customer segment (VIP, REGULAR, WHOLESALE)") 
            @RequestParam(required = false) String customerSegment,
            @Parameter(description = "Promo code") 
            @RequestParam(required = false) String promoCode,
            @Parameter(description = "Include tax in calculation") 
            @RequestParam(defaultValue = "true") Boolean includeTax,
            @Parameter(description = "Return detailed calculation breakdown") 
            @RequestParam(defaultValue = "false") Boolean explain) {
        try {
            log.debug("Resolving price for product: {} with quantity: {}, promoCode: {}", 
                    productId, quantity, promoCode);
            
            PriceResolutionRequest request = new PriceResolutionRequest();
            request.setProductId(productId);
            request.setBusinessId(businessId);
            request.setQuantity(quantity);
            request.setCustomerId(customerId);
            request.setCustomerSegment(customerSegment);
            request.setPromoCode(promoCode);
            request.setIncludeTax(includeTax);
            request.setExplain(explain);
            
            PriceBreakdownResponse breakdown = priceResolutionService.resolvePrice(request);
            
            log.debug("Price resolved: base={}, final={}, discounts={}", 
                    breakdown.getBasePrice(), breakdown.getFinalPrice(), breakdown.getDiscounts().size());
            
            return successResponse("Price calculated successfully", breakdown);
            
        } catch (ResourceNotFoundException e) {
            log.error("Product not found: {}", productId);
            return errorResponse("Product not found: " + e.getMessage(), 
                org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (Exception e) {
            log.error("Error resolving price for product: {}", productId, e);
            return errorResponse("Failed to resolve price: " + e.getMessage());
        }
    }
    
    /**
     * Get simple price (base price + tax)
     */
    @GetMapping("/products/{productId}/simple-price")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "Get simple price", 
               description = "Get product price with tax (no promotions or rules)")
    public ResponseEntity<ApiResponse<BigDecimal>> getSimplePrice(
            @Parameter(description = "Product ID") @PathVariable UUID productId,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Parameter(description = "Quantity") 
            @RequestParam(defaultValue = "1") BigDecimal quantity) {
        try {
            log.debug("Getting simple price for product: {} with quantity: {}", productId, quantity);
            
            BigDecimal price = priceResolutionService.getSimplePrice(productId, businessId, quantity);
            
            return successResponse("Price retrieved successfully", price);
            
        } catch (Exception e) {
            log.error("Error getting simple price for product: {}", productId, e);
            return errorResponse("Failed to get price: " + e.getMessage());
        }
    }
    
    /**
     * Preview promotion application
     */
    @GetMapping("/preview-promotion")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERADMIN', 'USER')")
    @Operation(summary = "Preview promotion", 
               description = "Preview how a promotion code would affect product price")
    public ResponseEntity<ApiResponse<PriceBreakdownResponse>> previewPromotion(
            @Parameter(description = "Product ID") @RequestParam UUID productId,
            @Parameter(description = "Promo code") @RequestParam String promoCode,
            @Parameter(description = "Business context") 
            @RequestHeader(value = "X-Business-Id", required = true) UUID businessId,
            @Parameter(description = "Quantity") 
            @RequestParam(defaultValue = "1") BigDecimal quantity) {
        try {
            log.debug("Previewing promotion: {} for product: {}", promoCode, productId);
            
            PriceResolutionRequest request = new PriceResolutionRequest();
            request.setProductId(productId);
            request.setBusinessId(businessId);
            request.setQuantity(quantity);
            request.setPromoCode(promoCode);
            request.setIncludeTax(true);
            request.setExplain(true);
            
            PriceBreakdownResponse breakdown = priceResolutionService.resolvePrice(request);
            
            return successResponse("Promotion preview calculated", breakdown);
            
        } catch (Exception e) {
            log.error("Error previewing promotion", e);
            return errorResponse("Failed to preview promotion: " + e.getMessage());
        }
    }
}

