package com.bizsecure.portal.module.invoice.application.service;

import com.bizsecure.portal.module.invoice.domain.entity.Invoice;
import com.bizsecure.portal.module.invoice.domain.entity.InvoiceItem;
import com.bizsecure.portal.entity.ProductType;
import com.bizsecure.portal.entity.StockMovement;
import com.bizsecure.portal.module.product.application.service.ProductService;
import com.bizsecure.portal.module.product.application.dto.ProductResponse;
import com.bizsecure.portal.module.product.application.dto.UpdateProductRequest;
import com.bizsecure.portal.repository.StockMovementRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Service for managing stock integration with invoices
 * Handles stock validation, decrement, and restoration
 */
@Service
@Transactional
public class InvoiceStockService {
    
    private static final Logger logger = LoggerFactory.getLogger(InvoiceStockService.class);
    
    @Autowired
    private ProductService productService;
    
    @Autowired
    private StockMovementRepository stockMovementRepository;
    
    /**
     * Validate stock availability for invoice items
     */
    public void validateStockAvailability(Invoice invoice) {
        logger.info("Validating stock availability for invoice {}", invoice.getId());
        
        List<String> validationErrors = new ArrayList<>();
        
        for (InvoiceItem item : invoice.getItems()) {
            if (item.getProductId() != null) {
                try {
                    ProductResponse product = productService.getProductById(item.getProductId());
                    
                    // Check if product requires stock management
                    if (product.getType() == ProductType.PRODUCT) {
                        // Check if sufficient stock is available
                        if (product.getStockQuantity() < item.getQuantity().intValue()) {
                            validationErrors.add(
                                String.format("Insufficient stock for product %s. Required: %s, Available: %d", 
                                            product.getName(), 
                                            item.getQuantity(), 
                                            product.getStockQuantity()));
                        }
                        
                        logger.debug("Stock validation passed for product {}: {} available, {} required", 
                                   product.getName(), product.getStockQuantity(), item.getQuantity());
                    }
                } catch (Exception e) {
                    logger.error("Error validating stock for product {}: {}", item.getProductId(), e.getMessage());
                    validationErrors.add("Error validating stock for product: " + e.getMessage());
                }
            }
        }
        
        if (!validationErrors.isEmpty()) {
            String errorMessage = String.join("; ", validationErrors);
            logger.error("Stock validation failed for invoice {}: {}", invoice.getId(), errorMessage);
            throw new IllegalStateException("Stock validation failed: " + errorMessage);
        }
        
        logger.info("Stock validation completed successfully for invoice {}", invoice.getId());
    }
    
    /**
     * Decrement stock when invoice is validated/paid
     */
    public void decrementStockForInvoice(Invoice invoice, UUID userId) {
        logger.info("Decrementing stock for invoice {}", invoice.getId());
        
        for (InvoiceItem item : invoice.getItems()) {
            if (item.getProductId() != null) {
                try {
                    ProductResponse product = productService.getProductById(item.getProductId());
                    
                    // Only decrement stock for products (not services)
                    if (product.getType() == ProductType.PRODUCT) {
                        int quantityToDecrement = item.getQuantity().intValue();
                        int currentStock = product.getStockQuantity();
                        int newStock = currentStock - quantityToDecrement;
                        
                        // Update product stock
                        UpdateProductRequest updateRequest = new UpdateProductRequest();
                        updateRequest.setStockQuantity(newStock);
                        productService.updateProduct(product.getId(), updateRequest);
                        
                        // Record stock movement
                        recordStockMovement(
                            product, 
                            StockMovement.MovementType.SALE, 
                            quantityToDecrement, 
                            currentStock, 
                            newStock, 
                            invoice.getInvoiceNumber().toString(), 
                            "Invoice sale", 
                            userId
                        );
                        
                        logger.info("Decremented stock for product {}: {} -> {} (decremented {})", 
                                   product.getName(), currentStock, newStock, quantityToDecrement);
                    }
                } catch (Exception e) {
                    logger.error("Error decrementing stock for product {}: {}", item.getProductId(), e.getMessage());
                    throw new RuntimeException("Failed to decrement stock: " + e.getMessage(), e);
                }
            }
        }
        
        logger.info("Successfully decremented stock for invoice {}", invoice.getId());
    }
    
    /**
     * Restore stock when invoice is cancelled or credit note is created
     */
    public void restoreStockForInvoice(Invoice invoice, UUID userId, String reason) {
        logger.info("Restoring stock for invoice {}: {}", invoice.getId(), reason);
        
        for (InvoiceItem item : invoice.getItems()) {
            if (item.getProductId() != null) {
                try {
                    ProductResponse product = productService.getProductById(item.getProductId());
                    
                    // Only restore stock for products (not services)
                    if (product.getType() == ProductType.PRODUCT) {
                        int quantityToRestore = item.getQuantity().intValue();
                        int currentStock = product.getStockQuantity();
                        int newStock = currentStock + quantityToRestore;
                        
                        // Update product stock
                        UpdateProductRequest updateRequest = new UpdateProductRequest();
                        updateRequest.setStockQuantity(newStock);
                        productService.updateProduct(product.getId(), updateRequest);
                        
                        // Record stock movement
                        StockMovement.MovementType movementType = 
                            "credit_note".equals(reason) ? StockMovement.MovementType.RETURN_CUSTOMER : 
                            StockMovement.MovementType.ADJUSTMENT_IN;
                        
                        recordStockMovement(
                            product, 
                            movementType, 
                            quantityToRestore, 
                            currentStock, 
                            newStock, 
                            invoice.getInvoiceNumber().toString(), 
                            reason, 
                            userId
                        );
                        
                        logger.info("Restored stock for product {}: {} -> {} (restored {})", 
                                   product.getName(), currentStock, newStock, quantityToRestore);
                    }
                } catch (Exception e) {
                    logger.error("Error restoring stock for product {}: {}", item.getProductId(), e.getMessage());
                    throw new RuntimeException("Failed to restore stock: " + e.getMessage(), e);
                }
            }
        }
        
        logger.info("Successfully restored stock for invoice {}", invoice.getId());
    }
    
    /**
     * Check if invoice can be validated (stock check)
     */
    public boolean canValidateInvoice(Invoice invoice) {
        try {
            validateStockAvailability(invoice);
            return true;
        } catch (Exception e) {
            logger.warn("Invoice {} cannot be validated due to stock issues: {}", invoice.getId(), e.getMessage());
            return false;
        }
    }
    
    /**
     * Get stock impact summary for an invoice
     */
    public StockImpactSummary getStockImpactSummary(Invoice invoice) {
        List<StockImpactItem> impactItems = new ArrayList<>();
        int totalProductsAffected = 0;
        int totalQuantityToDecrement = 0;
        
        for (InvoiceItem item : invoice.getItems()) {
            if (item.getProductId() != null) {
                try {
                    ProductResponse product = productService.getProductById(item.getProductId());
                    
                    if (product.getType() == ProductType.PRODUCT) {
                        int quantityToDecrement = item.getQuantity().intValue();
                        int currentStock = product.getStockQuantity();
                        int newStock = currentStock - quantityToDecrement;
                        boolean sufficientStock = currentStock >= quantityToDecrement;
                        
                        impactItems.add(new StockImpactItem(
                            product.getId(),
                            product.getName(),
                            quantityToDecrement,
                            currentStock,
                            newStock,
                            sufficientStock
                        ));
                        
                        totalProductsAffected++;
                        totalQuantityToDecrement += quantityToDecrement;
                    }
                } catch (Exception e) {
                    logger.error("Error getting stock impact for product {}: {}", item.getProductId(), e.getMessage());
                }
            }
        }
        
        boolean canValidate = impactItems.stream().allMatch(StockImpactItem::isSufficientStock);
        
        return new StockImpactSummary(
            invoice.getId(),
            totalProductsAffected,
            totalQuantityToDecrement,
            canValidate,
            impactItems
        );
    }
    
    /**
     * Record stock movement
     */
    private void recordStockMovement(ProductResponse product, StockMovement.MovementType movementType, 
                                   int quantity, int previousQuantity, int newQuantity, 
                                   String reference, String notes, UUID userId) {
        try {
            StockMovement stockMovement = new StockMovement();
            stockMovement.setBusinessId(product.getBusinessId());
            stockMovement.setProductId(product.getId());
            stockMovement.setMovementType(movementType);
            stockMovement.setQuantity(BigDecimal.valueOf(quantity));
            stockMovement.setPreviousQuantity(BigDecimal.valueOf(previousQuantity));
            stockMovement.setNewQuantity(BigDecimal.valueOf(newQuantity));
            stockMovement.setReference(reference);
            stockMovement.setNotes(notes);
            stockMovement.setMovementDate(LocalDateTime.now());
            stockMovement.setUserId(userId);
            
            stockMovementRepository.save(stockMovement);
            
            logger.debug("Recorded stock movement for product {}: {} {} ({} -> {})", 
                        product.getName(), movementType.getDisplayName(), quantity, previousQuantity, newQuantity);
        } catch (Exception e) {
            logger.error("Error recording stock movement for product {}: {}", product.getId(), e.getMessage());
            // Don't throw exception here as stock has already been updated
        }
    }
    
    /**
     * Stock impact item data class
     */
    public static class StockImpactItem {
        private final UUID productId;
        private final String productName;
        private final int quantityToDecrement;
        private final int currentStock;
        private final int newStock;
        private final boolean sufficientStock;
        
        public StockImpactItem(UUID productId, String productName, int quantityToDecrement, 
                             int currentStock, int newStock, boolean sufficientStock) {
            this.productId = productId;
            this.productName = productName;
            this.quantityToDecrement = quantityToDecrement;
            this.currentStock = currentStock;
            this.newStock = newStock;
            this.sufficientStock = sufficientStock;
        }
        
        // Getters
        public UUID getProductId() { return productId; }
        public String getProductName() { return productName; }
        public int getQuantityToDecrement() { return quantityToDecrement; }
        public int getCurrentStock() { return currentStock; }
        public int getNewStock() { return newStock; }
        public boolean isSufficientStock() { return sufficientStock; }
    }
    
    /**
     * Stock impact summary data class
     */
    public static class StockImpactSummary {
        private final UUID invoiceId;
        private final int totalProductsAffected;
        private final int totalQuantityToDecrement;
        private final boolean canValidate;
        private final List<StockImpactItem> impactItems;
        
        public StockImpactSummary(UUID invoiceId, int totalProductsAffected, int totalQuantityToDecrement, 
                                boolean canValidate, List<StockImpactItem> impactItems) {
            this.invoiceId = invoiceId;
            this.totalProductsAffected = totalProductsAffected;
            this.totalQuantityToDecrement = totalQuantityToDecrement;
            this.canValidate = canValidate;
            this.impactItems = impactItems;
        }
        
        // Getters
        public UUID getInvoiceId() { return invoiceId; }
        public int getTotalProductsAffected() { return totalProductsAffected; }
        public int getTotalQuantityToDecrement() { return totalQuantityToDecrement; }
        public boolean isCanValidate() { return canValidate; }
        public List<StockImpactItem> getImpactItems() { return impactItems; }
    }
}
