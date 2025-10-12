import React, { useMemo } from 'react';
import { useFormContext } from 'react-hook-form';
import { Percent, DollarSign, TrendingDown, Truck, AlertCircle } from 'lucide-react';

import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

/**
 * InvoiceAdjustmentsStep - Step 4 of Invoice Creation Wizard
 * 
 * Features:
 * - Global discount (percentage or fixed amount)
 * - Shipping/handling fees
 * - Real-time preview of adjustments
 * - Warning when discount exceeds subtotal
 * - Mutual exclusion of percentage vs fixed discount
 * 
 * UX: Matches quote creation with same orange warning colors
 */
export default function InvoiceAdjustmentsStep({ invoiceData }: { invoiceData: any }) {
  const { control, watch } = useFormContext();
  
  const discountPercentage = watch('discountPercentage') || 0;
  const discountAmount = watch('discountAmount') || 0;
  const shippingFee = watch('shippingFee') || 0;
  const items = watch('items') || [];
  
  // Calculate subtotal from items
  const subtotal = useMemo(() => {
    return items.reduce((sum: number, item: any) => {
      const itemTotal = (item.quantity || 0) * (item.unitPrice || 0);
      return sum + itemTotal;
    }, 0);
  }, [items]);
  
  // Calculate discount amount
  const calculatedDiscount = useMemo(() => {
    if (discountPercentage > 0) {
      return (subtotal * discountPercentage) / 100;
    }
    return discountAmount;
  }, [subtotal, discountPercentage, discountAmount]);
  
  // Warning: both discount types used
  const hasBothDiscounts = discountPercentage > 0 && discountAmount > 0;
  
  // Warning: discount exceeds subtotal
  const discountExceedsSubtotal = calculatedDiscount > subtotal;
  
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">Ajustements globaux</h2>
        <p className="text-sm text-muted-foreground">
          Appliquez des remises globales ou ajoutez des frais supplémentaires
        </p>
      </div>
      
      {/* Discount section */}
      <Card className="border-orange-200 bg-orange-50/50">
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-orange-700">
              <TrendingDown className="h-5 w-5" />
              <h3 className="font-semibold">Remise globale</h3>
            </div>
            
            <p className="text-sm text-muted-foreground">
              Choisissez un type de remise: pourcentage OU montant fixe (pas les deux)
            </p>
            
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={control}
                name="discountPercentage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Remise en %</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Percent className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          className="pl-10"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          disabled={discountAmount > 0}
                        />
                      </div>
                    </FormControl>
                    <FormDescription>
                      % du sous-total HT
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={control}
                name="discountAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Remise fixe</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          className="pl-10"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          disabled={discountPercentage > 0}
                        />
                      </div>
                    </FormControl>
                    <FormDescription>
                      Montant en MAD
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            {/* Discount preview */}
            {calculatedDiscount > 0 && !discountExceedsSubtotal && (
              <div className="flex justify-between items-center text-sm bg-white rounded p-3 border border-orange-200">
                <span className="text-muted-foreground">Remise appliquée:</span>
                <span className="font-semibold text-orange-700">
                  -{calculatedDiscount.toFixed(2)} MAD
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      
      {/* Warning: both discount types */}
      {hasBothDiscounts && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Utilisez uniquement un type de remise (pourcentage OU montant fixe), pas les deux en même temps.
          </AlertDescription>
        </Alert>
      )}
      
      {/* Warning: discount exceeds subtotal */}
      {discountExceedsSubtotal && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            La remise ({calculatedDiscount.toFixed(2)} MAD) dépasse le sous-total ({subtotal.toFixed(2)} MAD). 
            Réduisez la remise.
          </AlertDescription>
        </Alert>
      )}
      
      <Separator />
      
      {/* Shipping/Additional fees section */}
      <Card className="border-blue-200 bg-blue-50/50">
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-blue-700">
              <Truck className="h-5 w-5" />
              <h3 className="font-semibold">Frais supplémentaires</h3>
            </div>
            
            <FormField
              control={control}
              name="shippingFee"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Frais de livraison / manutention</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        className="pl-10"
                        placeholder="0.00"
                        {...field}
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                      />
                    </div>
                  </FormControl>
                  <FormDescription>
                    Frais additionnels à ajouter au total (en MAD)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {/* Shipping fee preview */}
            {shippingFee > 0 && (
              <div className="flex justify-between items-center text-sm bg-white rounded p-3 border border-blue-200">
                <span className="text-muted-foreground">Frais ajoutés:</span>
                <span className="font-semibold text-blue-700">
                  +{shippingFee.toFixed(2)} MAD
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      
      {/* Helper text with emoji */}
      <div className="text-sm text-muted-foreground bg-muted/50 p-4 rounded-lg">
        💡 <strong>Astuce:</strong> Les remises globales s'appliquent après les remises sur articles individuels. 
        Les frais de livraison sont ajoutés au total HT avant le calcul de la TVA.
      </div>
    </div>
  );
}

