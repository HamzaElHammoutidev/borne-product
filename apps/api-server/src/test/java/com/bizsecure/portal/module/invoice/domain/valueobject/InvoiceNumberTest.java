package com.bizsecure.portal.module.invoice.domain.valueobject;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class InvoiceNumberTest {

    @Test
    void shouldCreateInvoiceNumberWithValidValue() {
        InvoiceNumber invoiceNumber = new InvoiceNumber("INV-2024-001");
        
        assertNotNull(invoiceNumber);
        assertEquals("INV-2024-001", invoiceNumber.getValue());
    }

    @Test
    void shouldTrimWhitespace() {
        InvoiceNumber invoiceNumber = new InvoiceNumber("  INV-2024-001  ");
        
        assertEquals("INV-2024-001", invoiceNumber.getValue());
    }

    @Test
    void shouldValidateNullValue() {
        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceNumber(null);
        });
    }

    @Test
    void shouldValidateEmptyValue() {
        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceNumber("");
        });
    }

    @Test
    void shouldValidateWhitespaceOnlyValue() {
        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceNumber("   ");
        });
    }

    @Test
    void shouldValidateMaxLength() {
        String longValue = "A".repeat(51); // 51 characters, exceeds max of 50
        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceNumber(longValue);
        });
    }

    @Test
    void shouldAllowMaxLength() {
        String maxValue = "A".repeat(50); // Exactly 50 characters
        InvoiceNumber invoiceNumber = new InvoiceNumber(maxValue);
        
        assertEquals(maxValue, invoiceNumber.getValue());
    }

    @Test
    void shouldValidatePattern() {
        // Valid patterns
        assertDoesNotThrow(() -> new InvoiceNumber("INV-2024-001"));
        assertDoesNotThrow(() -> new InvoiceNumber("INV001"));
        assertDoesNotThrow(() -> new InvoiceNumber("2024-001"));
        assertDoesNotThrow(() -> new InvoiceNumber("ABC123"));
        assertDoesNotThrow(() -> new InvoiceNumber("123"));
        assertDoesNotThrow(() -> new InvoiceNumber("ABC"));
        
        // Invalid patterns
        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceNumber("inv-2024-001"); // lowercase
        });
        
        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceNumber("INV_2024_001"); // underscore
        });
        
        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceNumber("INV 2024 001"); // space
        });
        
        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceNumber("INV.2024.001"); // dot
        });
        
        assertThrows(IllegalArgumentException.class, () -> {
            new InvoiceNumber("INV@2024@001"); // special character
        });
    }

    @Test
    void shouldDetectSequentialNumbers() {
        assertTrue(new InvoiceNumber("INV-2024-001").isSequential());
        assertTrue(new InvoiceNumber("INV001").isSequential());
        assertTrue(new InvoiceNumber("2024-001").isSequential());
        assertTrue(new InvoiceNumber("123").isSequential());
        assertTrue(new InvoiceNumber("ABC123").isSequential());
        assertTrue(new InvoiceNumber("123ABC").isSequential());
        
        assertFalse(new InvoiceNumber("INV").isSequential());
        assertFalse(new InvoiceNumber("ABC").isSequential());
        assertFalse(new InvoiceNumber("INV-ABC").isSequential());
    }

    @Test
    void shouldExtractPrefix() {
        assertEquals("INV-", new InvoiceNumber("INV-2024-001").getPrefix());
        assertEquals("INV", new InvoiceNumber("INV001").getPrefix());
        assertEquals("", new InvoiceNumber("2024-001").getPrefix());
        assertEquals("", new InvoiceNumber("123").getPrefix());
        assertEquals("ABC", new InvoiceNumber("ABC123").getPrefix());
        assertEquals("", new InvoiceNumber("123ABC").getPrefix());
    }

    @Test
    void shouldExtractSuffix() {
        assertEquals("", new InvoiceNumber("INV-2024-001").getSuffix());
        assertEquals("", new InvoiceNumber("INV001").getSuffix());
        assertEquals("", new InvoiceNumber("2024-001").getSuffix());
        assertEquals("", new InvoiceNumber("123").getSuffix());
        assertEquals("", new InvoiceNumber("ABC123").getSuffix());
        assertEquals("ABC", new InvoiceNumber("123ABC").getSuffix());
    }

    @Test
    void shouldExtractNumericPart() {
        assertEquals(Integer.valueOf(1), new InvoiceNumber("INV-2024-001").getNumericPart());
        assertEquals(Integer.valueOf(1), new InvoiceNumber("INV001").getNumericPart());
        assertEquals(Integer.valueOf(1), new InvoiceNumber("2024-001").getNumericPart());
        assertEquals(Integer.valueOf(123), new InvoiceNumber("123").getNumericPart());
        assertEquals(Integer.valueOf(123), new InvoiceNumber("ABC123").getNumericPart());
        assertEquals(Integer.valueOf(123), new InvoiceNumber("123ABC").getNumericPart());
        assertEquals(Integer.valueOf(2024), new InvoiceNumber("INV-2024-001").getNumericPart());
    }

    @Test
    void shouldReturnNullForNonSequentialNumbers() {
        assertNull(new InvoiceNumber("INV").getNumericPart());
        assertNull(new InvoiceNumber("ABC").getNumericPart());
        assertNull(new InvoiceNumber("INV-ABC").getNumericPart());
    }

    @Test
    void shouldHandleMultipleNumbers() {
        // Should return the first number found
        assertEquals(Integer.valueOf(2024), new InvoiceNumber("INV-2024-001").getNumericPart());
        assertEquals(Integer.valueOf(1), new InvoiceNumber("INV-2024-001").getNumericPart());
    }

    @Test
    void shouldBeEqualForSameValue() {
        InvoiceNumber number1 = new InvoiceNumber("INV-2024-001");
        InvoiceNumber number2 = new InvoiceNumber("INV-2024-001");
        
        assertEquals(number1, number2);
        assertEquals(number1.hashCode(), number2.hashCode());
    }

    @Test
    void shouldNotBeEqualForDifferentValues() {
        InvoiceNumber number1 = new InvoiceNumber("INV-2024-001");
        InvoiceNumber number2 = new InvoiceNumber("INV-2024-002");
        
        assertNotEquals(number1, number2);
    }

    @Test
    void shouldNotBeEqualWithNull() {
        InvoiceNumber number = new InvoiceNumber("INV-2024-001");
        
        assertNotEquals(number, null);
    }

    @Test
    void shouldNotBeEqualWithDifferentType() {
        InvoiceNumber number = new InvoiceNumber("INV-2024-001");
        
        assertNotEquals(number, "INV-2024-001");
    }

    @Test
    void shouldReturnValueAsString() {
        InvoiceNumber number = new InvoiceNumber("INV-2024-001");
        
        assertEquals("INV-2024-001", number.toString());
    }
}
