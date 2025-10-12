package com.bizsecure.portal.common.validation;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.DisplayName;
import static org.junit.jupiter.api.Assertions.*;

import java.math.BigDecimal;
import java.util.List;

@DisplayName("ValidationService Tests")
class ValidationServiceTest {

    private ValidationService validationService;

    @BeforeEach
    void setUp() {
        validationService = new ValidationService();
    }

    @Test
    @DisplayName("Should validate valid email")
    void shouldValidateValidEmail() {
        ValidationService.ValidationResult result = validationService.validateEmail("test@example.com", "email");
        
        assertTrue(result.isValid());
        assertFalse(result.hasErrors());
    }

    @Test
    @DisplayName("Should reject invalid email")
    void shouldRejectInvalidEmail() {
        ValidationService.ValidationResult result = validationService.validateEmail("invalid-email", "email");
        
        assertFalse(result.isValid());
        assertTrue(result.hasErrors());
        assertEquals(1, result.getErrors().size());
        assertEquals("INVALID_FORMAT", result.getErrors().get(0).getCode());
    }

    @Test
    @DisplayName("Should reject null email")
    void shouldRejectNullEmail() {
        ValidationService.ValidationResult result = validationService.validateEmail(null, "email");
        
        assertFalse(result.isValid());
        assertTrue(result.hasErrors());
        assertEquals(1, result.getErrors().size());
        assertEquals("REQUIRED", result.getErrors().get(0).getCode());
    }

    @Test
    @DisplayName("Should reject email that is too long")
    void shouldRejectEmailThatIsTooLong() {
        String longEmail = "a".repeat(250) + "@example.com";
        ValidationService.ValidationResult result = validationService.validateEmail(longEmail, "email");
        
        assertFalse(result.isValid());
        assertTrue(result.hasErrors());
        assertEquals(1, result.getErrors().size());
        assertEquals("TOO_LONG", result.getErrors().get(0).getCode());
    }

    @Test
    @DisplayName("Should validate strong password")
    void shouldValidateStrongPassword() {
        ValidationService.ValidationResult result = validationService.validatePassword("StrongPass123!", "password");
        
        assertTrue(result.isValid());
        assertFalse(result.hasErrors());
    }

    @Test
    @DisplayName("Should reject weak password")
    void shouldRejectWeakPassword() {
        ValidationService.ValidationResult result = validationService.validatePassword("weak", "password");
        
        assertFalse(result.isValid());
        assertTrue(result.hasErrors());
        assertEquals(2, result.getErrors().size());
        // Should have both TOO_SHORT and WEAK_PASSWORD errors
        assertTrue(result.getErrors().stream().anyMatch(e -> "TOO_SHORT".equals(e.getCode())));
        assertTrue(result.getErrors().stream().anyMatch(e -> "WEAK_PASSWORD".equals(e.getCode())));
    }

    @Test
    @DisplayName("Should reject password without special character")
    void shouldRejectPasswordWithoutSpecialCharacter() {
        ValidationService.ValidationResult result = validationService.validatePassword("StrongPass123", "password");
        
        assertFalse(result.isValid());
        assertTrue(result.hasErrors());
        assertEquals(1, result.getErrors().size());
        assertEquals("WEAK_PASSWORD", result.getErrors().get(0).getCode());
    }

    @Test
    @DisplayName("Should validate valid name")
    void shouldValidateValidName() {
        ValidationService.ValidationResult result = validationService.validateName("John Doe", "name");
        
        assertTrue(result.isValid());
        assertFalse(result.hasErrors());
    }

    @Test
    @DisplayName("Should validate name with special characters")
    void shouldValidateNameWithSpecialCharacters() {
        ValidationService.ValidationResult result = validationService.validateName("Jean-Pierre O'Connor", "name");
        
        assertTrue(result.isValid());
        assertFalse(result.hasErrors());
    }

    @Test
    @DisplayName("Should reject name with invalid characters")
    void shouldRejectNameWithInvalidCharacters() {
        ValidationService.ValidationResult result = validationService.validateName("John123", "name");
        
        assertFalse(result.isValid());
        assertTrue(result.hasErrors());
        assertEquals(1, result.getErrors().size());
        assertEquals("INVALID_CHARACTERS", result.getErrors().get(0).getCode());
    }

    @Test
    @DisplayName("Should validate valid phone number")
    void shouldValidateValidPhoneNumber() {
        ValidationService.ValidationResult result = validationService.validatePhone("+1234567890", "phone");
        
        assertTrue(result.isValid());
        assertFalse(result.hasErrors());
    }

    @Test
    @DisplayName("Should validate phone number with spaces and dashes")
    void shouldValidatePhoneNumberWithSpacesAndDashes() {
        ValidationService.ValidationResult result = validationService.validatePhone("+1 (234) 567-890", "phone");
        
        assertTrue(result.isValid());
        assertFalse(result.hasErrors());
    }

    @Test
    @DisplayName("Should reject invalid phone number")
    void shouldRejectInvalidPhoneNumber() {
        ValidationService.ValidationResult result = validationService.validatePhone("abc123", "phone");
        
        assertFalse(result.isValid());
        assertTrue(result.hasErrors());
        assertEquals(1, result.getErrors().size());
        assertEquals("INVALID_FORMAT", result.getErrors().get(0).getCode());
    }

    @Test
    @DisplayName("Should validate valid price")
    void shouldValidateValidPrice() {
        ValidationService.ValidationResult result = validationService.validatePrice(new BigDecimal("99.99"), "price");
        
        assertTrue(result.isValid());
        assertFalse(result.hasErrors());
    }

    @Test
    @DisplayName("Should reject negative price")
    void shouldRejectNegativePrice() {
        ValidationService.ValidationResult result = validationService.validatePrice(new BigDecimal("-10.00"), "price");
        
        assertFalse(result.isValid());
        assertTrue(result.hasErrors());
        assertEquals(1, result.getErrors().size());
        assertEquals("INVALID_VALUE", result.getErrors().get(0).getCode());
    }

    @Test
    @DisplayName("Should reject price that is too high")
    void shouldRejectPriceThatIsTooHigh() {
        ValidationService.ValidationResult result = validationService.validatePrice(new BigDecimal("1000000.00"), "price");
        
        assertFalse(result.isValid());
        assertTrue(result.hasErrors());
        assertEquals(1, result.getErrors().size());
        assertEquals("TOO_HIGH", result.getErrors().get(0).getCode());
    }

    @Test
    @DisplayName("Should validate valid business identifier")
    void shouldValidateValidBusinessIdentifier() {
        ValidationService.ValidationResult result = validationService.validateBusinessIdentifier("ICE123456789", "ice");
        
        assertTrue(result.isValid());
        assertFalse(result.hasErrors());
    }

    @Test
    @DisplayName("Should reject business identifier with lowercase letters")
    void shouldRejectBusinessIdentifierWithLowercaseLetters() {
        ValidationService.ValidationResult result = validationService.validateBusinessIdentifier("ice123456789", "ice");
        
        assertFalse(result.isValid());
        assertTrue(result.hasErrors());
        assertEquals(1, result.getErrors().size());
        assertEquals("INVALID_FORMAT", result.getErrors().get(0).getCode());
    }

    @Test
    @DisplayName("Should validate valid UUID")
    void shouldValidateValidUUID() {
        ValidationService.ValidationResult result = validationService.validateUUID("550e8400-e29b-41d4-a716-446655440000", "id");
        
        assertTrue(result.isValid());
        assertFalse(result.hasErrors());
    }

    @Test
    @DisplayName("Should reject invalid UUID")
    void shouldRejectInvalidUUID() {
        ValidationService.ValidationResult result = validationService.validateUUID("invalid-uuid", "id");
        
        assertFalse(result.isValid());
        assertTrue(result.hasErrors());
        assertEquals(1, result.getErrors().size());
        assertEquals("INVALID_FORMAT", result.getErrors().get(0).getCode());
    }

    @Test
    @DisplayName("Should sanitize string input")
    void shouldSanitizeStringInput() {
        String input = "  Hello   World  ";
        String result = validationService.sanitizeString(input);
        
        assertEquals("Hello World", result);
    }

    @Test
    @DisplayName("Should sanitize email input")
    void shouldSanitizeEmailInput() {
        String input = "  TEST@EXAMPLE.COM  ";
        String result = validationService.sanitizeEmail(input);
        
        assertEquals("test@example.com", result);
    }

    @Test
    @DisplayName("Should sanitize phone input")
    void shouldSanitizePhoneInput() {
        String input = "  +1  234  567  890  ";
        String result = validationService.sanitizePhone(input);
        
        assertEquals("+1 234 567 890", result);
    }

    @Test
    @DisplayName("Should handle null input gracefully")
    void shouldHandleNullInputGracefully() {
        assertNull(validationService.sanitizeString(null));
        assertNull(validationService.sanitizeEmail(null));
        assertNull(validationService.sanitizePhone(null));
    }
}

