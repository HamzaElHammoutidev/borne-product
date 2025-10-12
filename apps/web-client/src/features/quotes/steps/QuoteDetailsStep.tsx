import React, { useEffect, useMemo } from 'react';
import { useFormContext } from 'react-hook-form';
import { Calendar, FileText, AlertCircle } from 'lucide-react';

import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';

/**
 * QuoteDetailsStep - Step 2 of Quote Creation Wizard
 * 
 * Features:
 * - Date selection with validation
 * - Auto-calculate validity date (30 days default)
 * - Notes and terms entry
 * - Real-time validation feedback
 */
export default function QuoteDetailsStep({ quoteData }: { quoteData: any }) {
  const { control, watch, setValue } = useFormContext();
  
  const issueDate = watch('issueDate');
  const validUntil = watch('validUntil');
  
  // Auto-calculate validUntil if not set (30 days from issue)
  useEffect(() => {
    if (issueDate && !validUntil) {
      const issue = new Date(issueDate);
      const validity = new Date(issue);
      validity.setDate(validity.getDate() + 30);
      
      setValue('validUntil', validity.toISOString().split('T')[0]);
    }
  }, [issueDate, validUntil, setValue]);
  
  // Calculate days until expiration
  const daysUntilExpiration = useMemo(() => {
    if (!issueDate || !validUntil) return null;
    
    const issue = new Date(issueDate);
    const valid = new Date(validUntil);
    const diffTime = valid.getTime() - issue.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays;
  }, [issueDate, validUntil]);
  
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">Détails du devis</h2>
        <p className="text-sm text-muted-foreground">
          Définissez les dates et informations générales du devis
        </p>
      </div>
      
      {/* Date fields */}
      <div className="grid grid-cols-2 gap-4">
        <FormField
          control={control}
          name="issueDate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Date d'émission *</FormLabel>
              <FormControl>
                <div className="relative">
                  <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="date"
                    className="pl-10"
                    {...field}
                  />
                </div>
              </FormControl>
              <FormDescription>
                Date de création du devis
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={control}
          name="validUntil"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Valide jusqu'au</FormLabel>
              <FormControl>
                <div className="relative">
                  <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="date"
                    className="pl-10"
                    {...field}
                  />
                </div>
              </FormControl>
              <FormDescription>
                {daysUntilExpiration !== null && daysUntilExpiration >= 0 ? (
                  <span className="text-primary">
                    Validité: {daysUntilExpiration} jour{daysUntilExpiration > 1 ? 's' : ''}
                  </span>
                ) : (
                  'Date de fin de validité du devis'
                )}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      
      {/* Validity warning */}
      {daysUntilExpiration !== null && daysUntilExpiration < 7 && daysUntilExpiration >= 0 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Le devis expirera dans moins de 7 jours. Considérez une période de validité plus longue.
          </AlertDescription>
        </Alert>
      )}
      
      {/* Notes field */}
      <FormField
        control={control}
        name="notes"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Notes internes</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Notes ou commentaires sur ce devis (visible uniquement en interne)..."
                className="min-h-[100px] resize-none"
                {...field}
              />
            </FormControl>
            <FormDescription>
              Ces notes sont pour usage interne uniquement
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      
      {/* Terms and conditions */}
      <FormField
        control={control}
        name="termsConditions"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Conditions générales</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Conditions générales de vente, modalités de paiement, garanties..."
                className="min-h-[120px] resize-none"
                {...field}
              />
            </FormControl>
            <FormDescription>
              Ces conditions seront visibles sur le devis
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      
      {/* Helper text */}
      <div className="text-sm text-muted-foreground bg-muted/50 p-4 rounded-lg">
        💡 <strong>Conseil:</strong> Les devis sont généralement valables 30 jours. 
        Vous pouvez ajuster cette durée selon vos besoins commerciaux.
      </div>
    </div>
  );
}

