package com.bizsecure.portal.module.invoice.domain.valueobject;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

class MoneyTest {

    @Test
    void shouldCreateMoneyWithBigDecimal() {
        Money money = new Money(new BigDecimal("100.50"));
        
        assertNotNull(money);
        assertEquals(new BigDecimal("100.50"), money.getAmount());
        assertEquals("MAD", money.getCurrency());
    }

    @Test
    void shouldCreateMoneyWithBigDecimalAndCurrency() {
        Money money = new Money(new BigDecimal("100.50"), "USD");
        
        assertNotNull(money);
        assertEquals(new BigDecimal("100.50"), money.getAmount());
        assertEquals("USD", money.getCurrency());
    }

    @Test
    void shouldCreateMoneyWithDouble() {
        Money money = new Money(100.50);
        
        assertNotNull(money);
        assertEquals(new BigDecimal("100.50"), money.getAmount());
        assertEquals("MAD", money.getCurrency());
    }

    @Test
    void shouldCreateMoneyWithDoubleAndCurrency() {
        Money money = new Money(100.50, "USD");
        
        assertNotNull(money);
        assertEquals(new BigDecimal("100.50"), money.getAmount());
        assertEquals("USD", money.getCurrency());
    }

    @Test
    void shouldValidateNullAmount() {
        assertThrows(IllegalArgumentException.class, () -> {
            new Money((BigDecimal) null);
        });
    }

    @Test
    void shouldValidateNullCurrency() {
        assertThrows(IllegalArgumentException.class, () -> {
            new Money(new BigDecimal("100.50"), null);
        });
    }

    @Test
    void shouldValidateEmptyCurrency() {
        assertThrows(IllegalArgumentException.class, () -> {
            new Money(new BigDecimal("100.50"), "");
        });
    }

    @Test
    void shouldValidateWhitespaceCurrency() {
        assertThrows(IllegalArgumentException.class, () -> {
            new Money(new BigDecimal("100.50"), "   ");
        });
    }

    @Test
    void shouldTrimAndUpperCaseCurrency() {
        Money money = new Money(new BigDecimal("100.50"), "  usd  ");
        
        assertEquals("USD", money.getCurrency());
    }

    @Test
    void shouldRoundAmountToTwoDecimalPlaces() {
        Money money = new Money(new BigDecimal("100.555"));
        
        assertEquals(new BigDecimal("100.56"), money.getAmount());
    }

    @Test
    void shouldIdentifyZeroAmount() {
        Money zeroMoney = Money.zero();
        Money positiveMoney = new Money(new BigDecimal("100.50"));
        Money negativeMoney = new Money(new BigDecimal("-100.50"));
        
        assertTrue(zeroMoney.isZero());
        assertFalse(positiveMoney.isZero());
        assertFalse(negativeMoney.isZero());
    }

    @Test
    void shouldIdentifyPositiveAmount() {
        Money zeroMoney = Money.zero();
        Money positiveMoney = new Money(new BigDecimal("100.50"));
        Money negativeMoney = new Money(new BigDecimal("-100.50"));
        
        assertFalse(zeroMoney.isPositive());
        assertTrue(positiveMoney.isPositive());
        assertFalse(negativeMoney.isPositive());
    }

    @Test
    void shouldIdentifyNegativeAmount() {
        Money zeroMoney = Money.zero();
        Money positiveMoney = new Money(new BigDecimal("100.50"));
        Money negativeMoney = new Money(new BigDecimal("-100.50"));
        
        assertFalse(zeroMoney.isNegative());
        assertFalse(positiveMoney.isNegative());
        assertTrue(negativeMoney.isNegative());
    }

    @Test
    void shouldAddMoney() {
        Money money1 = new Money(new BigDecimal("100.50"));
        Money money2 = new Money(new BigDecimal("50.25"));
        
        Money result = money1.add(money2);
        
        assertEquals(new BigDecimal("150.75"), result.getAmount());
        assertEquals("MAD", result.getCurrency());
    }

    @Test
    void shouldSubtractMoney() {
        Money money1 = new Money(new BigDecimal("100.50"));
        Money money2 = new Money(new BigDecimal("50.25"));
        
        Money result = money1.subtract(money2);
        
        assertEquals(new BigDecimal("50.25"), result.getAmount());
        assertEquals("MAD", result.getCurrency());
    }

    @Test
    void shouldMultiplyByBigDecimal() {
        Money money = new Money(new BigDecimal("100.50"));
        
        Money result = money.multiply(new BigDecimal("2.5"));
        
        assertEquals(new BigDecimal("251.25"), result.getAmount());
    }

    @Test
    void shouldMultiplyByDouble() {
        Money money = new Money(new BigDecimal("100.50"));
        
        Money result = money.multiply(2.5);
        
        assertEquals(new BigDecimal("251.25"), result.getAmount());
    }

    @Test
    void shouldDivideByBigDecimal() {
        Money money = new Money(new BigDecimal("100.50"));
        
        Money result = money.divide(new BigDecimal("2"));
        
        assertEquals(new BigDecimal("50.25"), result.getAmount());
    }

    @Test
    void shouldDivideByDouble() {
        Money money = new Money(new BigDecimal("100.50"));
        
        Money result = money.divide(2.0);
        
        assertEquals(new BigDecimal("50.25"), result.getAmount());
    }

    @Test
    void shouldCalculatePercentage() {
        Money money = new Money(new BigDecimal("100.00"));
        
        Money result = money.percentage(new BigDecimal("20"));
        
        assertEquals(new BigDecimal("20.00"), result.getAmount());
    }

    @Test
    void shouldCalculatePercentageWithDouble() {
        Money money = new Money(new BigDecimal("100.00"));
        
        Money result = money.percentage(20.0);
        
        assertEquals(new BigDecimal("20.00"), result.getAmount());
    }

    @Test
    void shouldValidateSameCurrencyForOperations() {
        Money madMoney = new Money(new BigDecimal("100.50"), "MAD");
        Money usdMoney = new Money(new BigDecimal("50.25"), "USD");
        
        assertThrows(IllegalArgumentException.class, () -> {
            madMoney.add(usdMoney);
        });
        
        assertThrows(IllegalArgumentException.class, () -> {
            madMoney.subtract(usdMoney);
        });
    }

    @Test
    void shouldValidateNullMultiplier() {
        Money money = new Money(new BigDecimal("100.50"));
        
        assertThrows(IllegalArgumentException.class, () -> {
            money.multiply((BigDecimal) null);
        });
    }

    @Test
    void shouldValidateNullDivisor() {
        Money money = new Money(new BigDecimal("100.50"));
        
        assertThrows(IllegalArgumentException.class, () -> {
            money.divide((BigDecimal) null);
        });
    }

    @Test
    void shouldValidateZeroDivisor() {
        Money money = new Money(new BigDecimal("100.50"));
        
        assertThrows(IllegalArgumentException.class, () -> {
            money.divide(BigDecimal.ZERO);
        });
    }

    @Test
    void shouldValidateNullPercentage() {
        Money money = new Money(new BigDecimal("100.50"));
        
        assertThrows(IllegalArgumentException.class, () -> {
            money.percentage((BigDecimal) null);
        });
    }

    @Test
    void shouldCreateZeroMoney() {
        Money zeroMoney = Money.zero();
        
        assertTrue(zeroMoney.isZero());
        assertEquals("MAD", zeroMoney.getCurrency());
    }

    @Test
    void shouldCreateZeroMoneyWithCurrency() {
        Money zeroMoney = Money.zero("USD");
        
        assertTrue(zeroMoney.isZero());
        assertEquals("USD", zeroMoney.getCurrency());
    }

    @Test
    void shouldBeEqualForSameAmountAndCurrency() {
        Money money1 = new Money(new BigDecimal("100.50"), "MAD");
        Money money2 = new Money(new BigDecimal("100.50"), "MAD");
        
        assertEquals(money1, money2);
        assertEquals(money1.hashCode(), money2.hashCode());
    }

    @Test
    void shouldNotBeEqualForDifferentAmount() {
        Money money1 = new Money(new BigDecimal("100.50"), "MAD");
        Money money2 = new Money(new BigDecimal("100.51"), "MAD");
        
        assertNotEquals(money1, money2);
    }

    @Test
    void shouldNotBeEqualForDifferentCurrency() {
        Money money1 = new Money(new BigDecimal("100.50"), "MAD");
        Money money2 = new Money(new BigDecimal("100.50"), "USD");
        
        assertNotEquals(money1, money2);
    }

    @Test
    void shouldNotBeEqualWithNull() {
        Money money = new Money(new BigDecimal("100.50"));
        
        assertNotEquals(money, null);
    }

    @Test
    void shouldNotBeEqualWithDifferentType() {
        Money money = new Money(new BigDecimal("100.50"));
        
        assertNotEquals(money, "100.50 MAD");
    }

    @Test
    void shouldReturnFormattedString() {
        Money money = new Money(new BigDecimal("100.50"), "MAD");
        
        assertEquals("100.50 MAD", money.toString());
    }

    @Test
    void shouldHandlePrecisionCorrectly() {
        Money money1 = new Money(new BigDecimal("100.555"));
        Money money2 = new Money(new BigDecimal("50.444"));
        
        Money result = money1.add(money2);
        
        assertEquals(new BigDecimal("151.00"), result.getAmount());
    }
}
