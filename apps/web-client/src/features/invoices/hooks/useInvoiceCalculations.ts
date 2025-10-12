import { useMemo, useCallback } from 'react';
import { InvoiceItem } from '@/shared/types/invoice';

/**
 * Invoice Calculations Hook
 * 
 * Provides real-time calculations for invoices:
 * - Line item totals (quantity × unit price)
 * - VAT calculations per line and total
 * - Subtotal, total VAT, and grand total
 * - Due date calculation based on payment terms
 * - Remaining amount for partially paid invoices
 * 
 * Morocco VAT rates: 0%, 7%, 10%, 14%, 20% (standard)
 * 
 * @author BizSecure Engineering Team
 */

export interface InvoiceLineItem {
  id?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate: number; // Percentage: 0, 7, 10, 14, 20
  productId?: string;
}

export interface InvoiceCalculationResult {
  // Line item calculations
  lineItems: Array<{
    id?: string;
    description: string;
    quantity: number;
    unitPrice: number;
    vatRate: number;
    subtotal: number;
    vatAmount: number;
    total: number;
  }>;
  
  // Overall totals
  subtotal: number;
  totalVat: number;
  totalAmount: number;
  
  // VAT breakdown by rate
  vatBreakdown: {
    rate: number;
    amount: number;
    base: number;
  }[];
  
  // Payment calculations
  paidAmount?: number;
  remainingAmount?: number;
  isFullyPaid?: boolean;
}

export interface PaymentTermsCalculation {
  issueDate: Date;
  paymentTermDays: number;
  dueDate: Date;
  paymentTermText: string;
}

/**
 * Hook for invoice calculations
 */
export const useInvoiceCalculations = () => {
  
  /**
   * Calculate line item totals
   */
  const calculateLineItem = useCallback((item: InvoiceLineItem) => {
    const quantity = item.quantity || 0;
    const unitPrice = item.unitPrice || 0;
    const vatRate = item.vatRate || 20; // Default to Morocco standard rate
    
    const subtotal = quantity * unitPrice;
    const vatAmount = (subtotal * vatRate) / 100;
    const total = subtotal + vatAmount;
    
    return {
      ...item,
      subtotal: Number(subtotal.toFixed(2)),
      vatAmount: Number(vatAmount.toFixed(2)),
      total: Number(total.toFixed(2)),
    };
  }, []);
  
  /**
   * Calculate invoice totals from line items
   */
  const calculateInvoiceTotals = useCallback((items: InvoiceLineItem[]): InvoiceCalculationResult => {
    if (!items || items.length === 0) {
      return {
        lineItems: [],
        subtotal: 0,
        totalVat: 0,
        totalAmount: 0,
        vatBreakdown: [],
      };
    }
    
    // Calculate each line item
    const calculatedLineItems = items.map(calculateLineItem);
    
    // Calculate overall totals
    const subtotal = calculatedLineItems.reduce((sum, item) => sum + item.subtotal, 0);
    const totalVat = calculatedLineItems.reduce((sum, item) => sum + item.vatAmount, 0);
    const totalAmount = subtotal + totalVat;
    
    // Calculate VAT breakdown by rate
    const vatByRate = new Map<number, { base: number; amount: number }>();
    
    calculatedLineItems.forEach((item) => {
      const existing = vatByRate.get(item.vatRate) || { base: 0, amount: 0 };
      vatByRate.set(item.vatRate, {
        base: existing.base + item.subtotal,
        amount: existing.amount + item.vatAmount,
      });
    });
    
    const vatBreakdown = Array.from(vatByRate.entries())
      .map(([rate, { base, amount }]) => ({
        rate,
        base: Number(base.toFixed(2)),
        amount: Number(amount.toFixed(2)),
      }))
      .sort((a, b) => b.rate - a.rate); // Sort by rate descending
    
    return {
      lineItems: calculatedLineItems,
      subtotal: Number(subtotal.toFixed(2)),
      totalVat: Number(totalVat.toFixed(2)),
      totalAmount: Number(totalAmount.toFixed(2)),
      vatBreakdown,
    };
  }, [calculateLineItem]);
  
  /**
   * Calculate payment information
   */
  const calculatePaymentInfo = useCallback(
    (totalAmount: number, paidAmount: number = 0) => {
      const remaining = totalAmount - paidAmount;
      const isFullyPaid = remaining <= 0;
      
      return {
        paidAmount: Number(paidAmount.toFixed(2)),
        remainingAmount: Number(remaining.toFixed(2)),
        isFullyPaid,
        paymentPercentage: totalAmount > 0 ? (paidAmount / totalAmount) * 100 : 0,
      };
    },
    []
  );
  
  /**
   * Calculate due date from payment terms
   */
  const calculateDueDate = useCallback(
    (issueDate: Date | string, paymentTermDays: number): PaymentTermsCalculation => {
      const issue = typeof issueDate === 'string' ? new Date(issueDate) : issueDate;
      const due = new Date(issue);
      due.setDate(due.getDate() + paymentTermDays);
      
      // Format payment term text
      let paymentTermText = '';
      if (paymentTermDays === 0) {
        paymentTermText = 'Due on Receipt';
      } else if (paymentTermDays === 7) {
        paymentTermText = 'NET 7';
      } else if (paymentTermDays === 15) {
        paymentTermText = 'NET 15';
      } else if (paymentTermDays === 30) {
        paymentTermText = 'NET 30';
      } else if (paymentTermDays === 60) {
        paymentTermText = 'NET 60 (Morocco B2B Standard)';
      } else if (paymentTermDays === 90) {
        paymentTermText = 'NET 90';
      } else {
        paymentTermText = `NET ${paymentTermDays}`;
      }
      
      return {
        issueDate: issue,
        paymentTermDays,
        dueDate: due,
        paymentTermText,
      };
    },
    []
  );
  
  /**
   * Parse payment term text to days
   */
  const parsePaymentTerms = useCallback((paymentTermText: string): number => {
    if (!paymentTermText) return 60; // Default Morocco B2B
    
    const normalized = paymentTermText.toUpperCase().replace(/\s+/g, '');
    
    if (normalized === 'IMMEDIATE' || normalized === 'DUEONRECEIPT') {
      return 0;
    }
    
    // Extract number from NET format
    const match = normalized.match(/NET(\d+)/);
    if (match) {
      return parseInt(match[1], 10);
    }
    
    // Try parsing as plain number
    const number = parseInt(normalized, 10);
    if (!isNaN(number)) {
      return number;
    }
    
    return 60; // Default fallback
  }, []);
  
  /**
   * Validate VAT rate against Morocco standards
   */
  const isValidMoroccoVATRate = useCallback((rate: number): boolean => {
    const validRates = [0, 7, 10, 14, 20];
    return validRates.includes(rate);
  }, []);
  
  /**
   * Get Morocco VAT rate options
   */
  const getMoroccoVATRates = useMemo(() => {
    return [
      { value: 0, label: '0% - Exempt', description: 'VAT exempt items' },
      { value: 7, label: '7% - Reduced', description: 'Reduced rate (certain goods)' },
      { value: 10, label: '10% - Reduced', description: 'Reduced rate (tourism, restaurants)' },
      { value: 14, label: '14% - Reduced', description: 'Reduced rate (transport, energy)' },
      { value: 20, label: '20% - Standard', description: 'Standard rate (default)' },
    ];
  }, []);
  
  /**
   * Get Morocco payment term options
   */
  const getMoroccoPaymentTerms = useMemo(() => {
    return [
      { value: 0, label: 'Due on Receipt', description: 'Immediate payment' },
      { value: 7, label: 'NET 7', description: '7 days' },
      { value: 15, label: 'NET 15', description: '15 days' },
      { value: 30, label: 'NET 30', description: '30 days (B2C standard)' },
      { value: 60, label: 'NET 60', description: '60 days (Morocco B2B standard)', isDefault: true },
      { value: 90, label: 'NET 90', description: '90 days (Government/NGO)' },
    ];
  }, []);
  
  /**
   * Format currency (MAD - Moroccan Dirham)
   */
  const formatCurrency = useCallback((amount: number, currency: string = 'MAD'): string => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  }, []);
  
  return {
    // Calculation functions
    calculateLineItem,
    calculateInvoiceTotals,
    calculatePaymentInfo,
    calculateDueDate,
    parsePaymentTerms,
    
    // Validation
    isValidMoroccoVATRate,
    
    // Options
    getMoroccoVATRates,
    getMoroccoPaymentTerms,
    
    // Formatting
    formatCurrency,
  };
};

export default useInvoiceCalculations;

