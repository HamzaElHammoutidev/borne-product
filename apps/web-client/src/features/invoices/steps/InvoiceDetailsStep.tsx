import React, { useEffect, useMemo } from 'react';
import { useFormContext } from 'react-hook-form';
import { Calendar, FileText, AlertCircle, AlertTriangle } from 'lucide-react';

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
 * InvoiceDetailsStep - Step 2 of Invoice Creation Wizard
 * 
 * Features:
 * - Date selection with validation
 * - Auto-calculate due date (30 days default)
 * - Payment terms and notes entry
 * - Real-time validation feedback
 * - Warning alerts for short payment terms
 * 
 * UX: Matches quote creation design with same colors and automatic filling
 */
export default function InvoiceDetailsStep({ invoiceData }: { invoiceData: any }) {
  const { control, watch, setValue } = useFormContext();
  
  const issueDate = watch('issueDate');
  const dueDate = watch('dueDate');
  
  // Auto-calculate dueDate if not set (30 days from issue)
  useEffect(() => {
    if (issueDate && !dueDate) {
      const issue = new Date(issueDate);
      const due = new Date(issue);
      due.setDate(due.getDate() + 30);
      
      setValue('dueDate', due.toISOString().split('T')[0]);
    }
  }, [issueDate, dueDate, setValue]);
  
  // Calculate days until payment due
  const daysUntilPayment = useMemo(() => {
    if (!issueDate || !dueDate) return null;
    
    const issue = new Date(issueDate);
    const due = new Date(dueDate);
    const diffTime = due.getTime() - issue.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays;
  }, [issueDate, dueDate]);
  
  // Check if due date is in the past (for editing scenarios)
  const isDueDatePast = useMemo(() => {
    if (!dueDate) return false;
    
    const due = new Date(dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return due < today;
  }, [dueDate]);
  
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">Détails de la facture</h2>
        <p className="text-sm text-muted-foreground">
          Définissez les dates et conditions de paiement de la facture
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
                Date de création de la facture
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={control}
          name="dueDate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Date d'échéance</FormLabel>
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
                {daysUntilPayment !== null && daysUntilPayment >= 0 ? (
                  <span className={isDueDatePast ? "text-destructive" : "text-primary"}>
                    Échéance: {daysUntilPayment} jour{daysUntilPayment > 1 ? 's' : ''}
                  </span>
                ) : (
                  'Date limite de paiement'
                )}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      
      {/* Payment terms warning - short deadline */}
      {daysUntilPayment !== null && daysUntilPayment < 7 && daysUntilPayment >= 0 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            La facture doit être payée dans moins de 7 jours. Assurez-vous que le client peut respecter cette échéance.
          </AlertDescription>
        </Alert>
      )}
      
      {/* Overdue warning */}
      {isDueDatePast && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            La date d'échéance est dans le passé. Cette facture sera immédiatement marquée comme en retard.
          </AlertDescription>
        </Alert>
      )}
      
      {/* Payment terms field */}
      <FormField
        control={control}
        name="paymentTerms"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Conditions de paiement</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Ex: Paiement à 30 jours fin de mois, virement bancaire, chèque accepté..."
                className="min-h-[100px] resize-none"
                {...field}
              />
            </FormControl>
            <FormDescription>
              Spécifiez les modalités et méthodes de paiement acceptées
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      
      {/* Notes field */}
      <FormField
        control={control}
        name="notes"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Notes internes</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Notes ou commentaires sur cette facture (visible uniquement en interne)..."
                className="min-h-[100px] resize-none"
                {...field}
              />
            </FormControl>
            <FormDescription>
              Ces notes sont pour usage interne uniquement et ne seront pas visibles sur la facture
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      
      {/* Helper text with emoji */}
      <div className="text-sm text-muted-foreground bg-muted/50 p-4 rounded-lg">
        💡 <strong>Conseil:</strong> Les factures sont généralement payables à 30 jours. 
        Adaptez l'échéance selon votre relation avec le client et vos conditions commerciales.
      </div>
    </div>
  );
}

