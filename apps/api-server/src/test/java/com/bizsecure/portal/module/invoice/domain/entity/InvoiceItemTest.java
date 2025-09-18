package com.bizsecure.portal.module.invoice.domain.entity;

import com.bizsecure.portal.module.invoice.domain.valueobject.Money;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class InvoiceItemTest {

    private UUID productId;
    private String description;
    private BigDecimal quantity;
    private Money unitPrice;
    private int vatRate;

    @BeforeEach
    void setUp() {
        productId = UUID.randomUUID();
        description = "Test Service";
        quantity = new BigDecimal("10");
        unitPrice = new Money(new BigDecimal("100.00"));
        vatRate = 20;
    }

    @Test
    void shouldCreateInvoiceItemWithValidData() {
        InvoiceItem item = new InvoiceItem(productId, description, quantity, unitPrice, vatRate);

        assertNotNull(item);
        assertEquals(productId, item.getProductId());
        assertEquals(description, item.getDescription());
        assertEquals(quantity, item.getQuantity());
        assertEquals(unitPrice, item.getUnitPrice());
        assertEquals(vatRate, item.getVatRate());
    }

    @Test
    void shouldCalculateSubtotal() {
        InvoiceItem item = new InvoiceItem(productId, description, quantity, unitPrice, vatRate);
        
        Money expectedSubtotal = unitPrice.multiply(quantity);
        assertEquals(expectedSubtotal, item.getSubtotal());
    }

    @Test
    void shouldCalculateVatAmount() {
        InvoiceItem item = new InvoiceItem(productId, description, quantity, unitPrice, vatRate);
        
        Money subtotal = item.getSubtotal();
        Money expectedVatAmount = subtotal.percentage(vatRate);
        assertEquals(expectedVatAmount, item.getVatAmount());
    }

    @Test
    void shouldCalculateLineTotal() {
        InvoiceItem item = new InvoiceItem(productId, description, quantity, unitPrice, vatRate);
        
        Money expectedLineTotal = item.getSubtotal().add(item.getVatAmount());
        assertEquals(expectedLineTotal, item.getLineTotal());
    }

    @Test
    void shouldUpdateQuantity() {
        InvoiceItem item = new InvoiceItem(productId, description, quantity, unitPrice, vatRate);
        Money originalLineTotal = item.getLineTotal();
        
        BigDecimal newQuantity = new BigDecimal("15");
        item.updateQuantity(newQuantity);
        
        assertEquals(newQuantity, item.getQuantity());
        assertNotEquals(originalLineTotal, item.getLineTotal());
        assertTrue(item.getLineTotal().getAmount().compareTo(originalLineTotal.getAmount()) > 0);
    }

    @Test
    void shouldUpdateUnitPrice() {
        InvoiceItem item = new InvoiceItem(productId, description, quantity, unitPrice, vatRate);
        Money originalLineTotal = item.getLineTotal();
        
        Money newUnitPrice = new Money(new BigDecimal("150.00"));
        item.updateUnitPrice(newUnitPrice);
        
        assertEquals(newUnitPrice, item.getUnitPrice());
        assertNotEquals(originalLineTotal, item.getLineTotal());
        assertTrue(item.getLineTotal().getAmount().compareTo(originalLineTotal.getAmount()) > 0);
    }

    @Test
    void shouldUpdateVatRate() {
        InvoiceItem item = new InvoiceItem(productId, description, quantity, unitPrice, vatRate);
        Money originalLineTotal = item.getLineTotal();
        
        int newVatRate = 25;
        item.updateVatRate(newVatRate);
        
        assertEquals(newVatRate, item.getVatRate());
        assertNotEquals(originalLineTotal, item.getLineTotal());
        assertTrue(item.getLineTotal().getAmount().compareTo(originalLineTotal.getAmount()) > 0);
    }

    @Test
    void shouldValidateDescription() {
        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceItem(productId, null, quantity, unitPrice, vatRate);
        });

        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceItem(productId, "", quantity, unitPrice, vatRate);
        });

        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceItem(productId, "   ", quantity, unitPrice, vatRate);
        });
    }

    @Test
    void shouldValidateDescriptionLength() {
        String longDescription = "a".repeat(501);
        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceItem(productId, longDescription, quantity, unitPrice, vatRate);
        });
    }

    @Test
    void shouldValidateQuantity() {
        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceItem(productId, description, null, unitPrice, vatRate);
        });

        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceItem(productId, description, BigDecimal.ZERO, unitPrice, vatRate);
        });

        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceItem(productId, description, new BigDecimal("-1"), unitPrice, vatRate);
        });
    }

    @Test
    void shouldValidateQuantityDecimalPlaces() {
        BigDecimal invalidQuantity = new BigDecimal("10.1234"); // More than 3 decimal places
        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceItem(productId, description, invalidQuantity, unitPrice, vatRate);
        });
    }

    @Test
    void shouldValidateUnitPrice() {
        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceItem(productId, description, quantity, null, vatRate);
        });

        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceItem(productId, description, quantity, new Money(new BigDecimal("-1")), vatRate);
        });
    }

    @Test
    void shouldValidateVatRate() {
        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceItem(productId, description, quantity, unitPrice, -1);
        });

        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceItem(productId, description, quantity, unitPrice, 101);
        });
    }

    @Test
    void shouldHandleZeroVatRate() {
        InvoiceItem item = new InvoiceItem(productId, description, quantity, unitPrice, 0);
        
        assertEquals(0, item.getVatRate());
        assertEquals(Money.zero(), item.getVatAmount());
        assertEquals(item.getSubtotal(), item.getLineTotal());
    }

    @Test
    void shouldHandleHighVatRate() {
        InvoiceItem item = new InvoiceItem(productId, description, quantity, unitPrice, 100);
        
        assertEquals(100, item.getVatRate());
        assertEquals(item.getSubtotal(), item.getVatAmount());
        assertEquals(item.getSubtotal().multiply(2), item.getLineTotal());
    }

    @Test
    void shouldCreateItemWithoutProductId() {
        InvoiceItem item = new InvoiceItem(null, description, quantity, unitPrice, vatRate);
        
        assertNull(item.getProductId());
        assertEquals(description, item.getDescription());
        assertEquals(quantity, item.getQuantity());
        assertEquals(unitPrice, item.getUnitPrice());
        assertEquals(vatRate, item.getVatRate());
    }

    @Test
    void shouldCalculateCorrectlyWithDecimalQuantity() {
        BigDecimal decimalQuantity = new BigDecimal("2.5");
        InvoiceItem item = new InvoiceItem(productId, description, decimalQuantity, unitPrice, vatRate);
        
        Money expectedSubtotal = unitPrice.multiply(decimalQuantity);
        assertEquals(expectedSubtotal, item.getSubtotal());
        
        Money expectedVatAmount = expectedSubtotal.percentage(vatRate);
        assertEquals(expectedVatAmount, item.getVatAmount());
        
        Money expectedLineTotal = expectedSubtotal.add(expectedVatAmount);
        assertEquals(expectedLineTotal, item.getLineTotal());
    }
}
