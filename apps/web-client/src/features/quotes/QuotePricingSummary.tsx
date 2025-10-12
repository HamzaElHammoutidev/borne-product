import React, { useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { TrendingDown, DollarSign } from 'lucide-react';

interface QuoteItem {
  quantity: number;
  unitPrice: number;
  vatRate?: number;
  discountPercentage?: number;
  discountAmount?: number;
  description: string;
}

interface QuotePricingSummaryProps {
  items?: QuoteItem[];
  quoteLevelDiscountPercentage?: number;
  quoteLevelDiscountAmount?: number;
  currency?: string;
  className?: string;
}

/**
 * QuotePricingSummary - Sticky sidebar component
 * Displays live pricing calculations as user builds the quote
 * 
 * Features:
 * - Real-time calculation updates
 * - Line-by-line breakdown
 * - Discount visualization
 * - VAT breakdown
 * - Enterprise-grade precision (2 decimal places, HALF_UP rounding)
 */
export default function QuotePricingSummary({
  items = [],
  quoteLevelDiscountPercentage = 0,
  quoteLevelDiscountAmount = 0,
  currency = 'MAD',
  className = '',
}: QuotePricingSummaryProps) {
  
  const calculations = useMemo(() => {
    // Step 1: Calculate gross amounts per line
    const lineCalculations = items.map((item) => {
      const grossAmount = item.quantity * item.unitPrice;
      
      // Apply line-level discounts
      let lineDiscount = 0;
      if (item.discountPercentage && item.discountPercentage > 0) {
        lineDiscount += (grossAmount * item.discountPercentage) / 100;
      }
      if (item.discountAmount && item.discountAmount > 0) {
        lineDiscount += item.discountAmount;
      }
      
      const lineTotal = Math.max(0, grossAmount - lineDiscount);
      
      return {
        description: item.description,
        grossAmount,
        lineDiscount,
        lineTotal,
        vatRate: item.vatRate || 20,
      };
    });
    
    // Step 2: Calculate subtotal (sum of all line totals)
    const subtotalBeforeQuoteDiscount = lineCalculations.reduce(
      (sum, line) => sum + line.lineTotal,
      0
    );
    
    // Step 3: Apply quote-level discount
    let quoteLevelDiscount = 0;
    if (quoteLevelDiscountPercentage && quoteLevelDiscountPercentage > 0) {
      quoteLevelDiscount += (subtotalBeforeQuoteDiscount * quoteLevelDiscountPercentage) / 100;
    }
    if (quoteLevelDiscountAmount && quoteLevelDiscountAmount > 0) {
      quoteLevelDiscount += quoteLevelDiscountAmount;
    }
    
    const subtotalAfterDiscount = Math.max(0, subtotalBeforeQuoteDiscount - quoteLevelDiscount);
    
    // Step 4: Calculate VAT (proportionally adjusted for quote-level discount)
    let totalVat = 0;
    if (subtotalBeforeQuoteDiscount > 0) {
      const discountRatio = subtotalAfterDiscount / subtotalBeforeQuoteDiscount;
      
      lineCalculations.forEach((line) => {
        const proportionalLineTotal = line.lineTotal * discountRatio;
        const lineVat = (proportionalLineTotal * line.vatRate) / 100;
        totalVat += lineVat;
      });
    }
    
    // Step 5: Calculate final total
    const totalAmount = subtotalAfterDiscount + totalVat;
    
    // Calculate total discounts for display
    const totalLineDiscounts = lineCalculations.reduce(
      (sum, line) => sum + line.lineDiscount,
      0
    );
    const totalDiscounts = totalLineDiscounts + quoteLevelDiscount;
    
    return {
      lineCalculations,
      subtotalBeforeQuoteDiscount,
      quoteLevelDiscount,
      subtotalAfterDiscount,
      totalVat,
      totalAmount,
      totalLineDiscounts,
      totalDiscounts,
      itemCount: items.length,
    };
  }, [items, quoteLevelDiscountPercentage, quoteLevelDiscountAmount]);
  
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };
  
  return (
    <Card className={`w-80 sticky top-4 ${className}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Récapitulatif</CardTitle>
          <Badge variant="outline">
            {calculations.itemCount} article{calculations.itemCount > 1 ? 's' : ''}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Line items breakdown (collapsed for many items) */}
        {calculations.itemCount > 0 && calculations.itemCount <= 5 && (
          <div className="space-y-2">
            <div className="text-xs font-medium text-muted-foreground uppercase">
              Articles
            </div>
            {calculations.lineCalculations.map((line, idx) => (
              <div key={idx} className="text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground truncate max-w-[180px]">
                    {line.description}
                  </span>
                  <span className="font-medium">{formatCurrency(line.lineTotal)}</span>
                </div>
                {line.lineDiscount > 0 && (
                  <div className="flex justify-between text-xs text-orange-600">
                    <span className="flex items-center gap-1">
                      <TrendingDown className="h-3 w-3" />
                      Remise
                    </span>
                    <span>-{formatCurrency(line.lineDiscount)}</span>
                  </div>
                )}
              </div>
            ))}
            <Separator />
          </div>
        )}
        
        {/* Summary calculations */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Sous-total HT</span>
            <span className="font-medium">
              {formatCurrency(calculations.subtotalBeforeQuoteDiscount)} {currency}
            </span>
          </div>
          
          {/* Show line-level discounts if any */}
          {calculations.totalLineDiscounts > 0 && (
            <div className="flex justify-between text-sm text-orange-600">
              <span className="flex items-center gap-1">
                <TrendingDown className="h-3 w-3" />
                Remises articles
              </span>
              <span>-{formatCurrency(calculations.totalLineDiscounts)} {currency}</span>
            </div>
          )}
          
          {/* Show quote-level discount if any */}
          {calculations.quoteLevelDiscount > 0 && (
            <div className="flex justify-between text-sm text-orange-600">
              <span className="flex items-center gap-1">
                <TrendingDown className="h-3 w-3" />
                Remise globale
              </span>
              <span>-{formatCurrency(calculations.quoteLevelDiscount)} {currency}</span>
            </div>
          )}
          
          {/* Show total discount if any */}
          {calculations.totalDiscounts > 0 && (
            <>
              <Separator />
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Sous-total après remise</span>
                <span className="font-medium">
                  {formatCurrency(calculations.subtotalAfterDiscount)} {currency}
                </span>
              </div>
            </>
          )}
          
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">TVA</span>
            <span className="font-medium">
              {formatCurrency(calculations.totalVat)} {currency}
            </span>
          </div>
          
          <Separator className="my-3" />
          
          <div className="flex justify-between text-base font-bold">
            <span>Total TTC</span>
            <span className="text-primary text-lg">
              {formatCurrency(calculations.totalAmount)} {currency}
            </span>
          </div>
        </div>
        
        {/* Visual indicator if empty */}
        {calculations.itemCount === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <DollarSign className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Ajoutez des articles pour voir le récapitulatif</p>
          </div>
        )}
        
        {/* Pricing breakdown footer */}
        {calculations.itemCount > 0 && (
          <div className="mt-4 pt-4 border-t text-xs text-muted-foreground space-y-1">
            <div className="flex justify-between">
              <span>Montant brut</span>
              <span>{formatCurrency(calculations.subtotalBeforeQuoteDiscount)}</span>
            </div>
            {calculations.totalDiscounts > 0 && (
              <div className="flex justify-between text-orange-600">
                <span>Total remises</span>
                <span>-{formatCurrency(calculations.totalDiscounts)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Base taxable</span>
              <span>{formatCurrency(calculations.subtotalAfterDiscount)}</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}


