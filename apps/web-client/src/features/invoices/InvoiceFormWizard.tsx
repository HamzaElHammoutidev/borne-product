import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ArrowRight, Save, Send } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

import {
  invoiceClientStepSchema,
  invoiceDetailsStepSchema,
  invoiceItemsStepSchema,
  invoiceAdjustmentsStepSchema,
  invoiceReviewStepSchema,
  type InvoiceClientStepData,
  type InvoiceDetailsStepData,
  type InvoiceItemsStepData,
  type InvoiceAdjustmentsStepData,
  type InvoiceReviewStepData,
} from '@/shared/validation/invoiceValidationSchemas';

import InvoiceClientStep from './steps/InvoiceClientStep';
import InvoiceDetailsStep from './steps/InvoiceDetailsStep';
import InvoiceItemsStep from './steps/InvoiceItemsStep';
import InvoiceAdjustmentsStep from './steps/InvoiceAdjustmentsStep';
import InvoiceReviewStep from './steps/InvoiceReviewStep';
import InvoicePricingSummary from './InvoicePricingSummary';

import { useInvoice } from '@/context/InvoiceProvider';
import { useNumbering } from '@/context/NumberingContext';

/**
 * InvoiceFormWizard
 * Enterprise-grade multi-step invoice creation with progressive disclosure
 * 
 * UX Principles:
 * 1. Progressive Disclosure - Reveal sections step by step
 * 2. Contextual Validation - Validate each step before proceeding
 * 3. Guided Experience - Clear progress indicators and instructions
 * 4. State-Driven UI - Form adapts based on user input
 * 5. Auto-fill Features - Smart defaults and data fetching
 * 
 * Design: Matches quote creation exactly with same colors, warnings, and layout
 * 
 * @version 1.0
 */

interface WizardStep {
  id: number;
  title: string;
  description: string;
  schema: any;
  component: React.ComponentType<any>;
}

const STEPS: WizardStep[] = [
  {
    id: 1,
    title: 'Client',
    description: 'Sélectionnez le client pour cette facture',
    schema: invoiceClientStepSchema,
    component: InvoiceClientStep,
  },
  {
    id: 2,
    title: 'Détails',
    description: 'Dates et conditions de paiement',
    schema: invoiceDetailsStepSchema,
    component: InvoiceDetailsStep,
  },
  {
    id: 3,
    title: 'Articles',
    description: 'Ajoutez les produits et services',
    schema: invoiceItemsStepSchema,
    component: InvoiceItemsStep,
  },
  {
    id: 4,
    title: 'Ajustements',
    description: 'Remises et frais supplémentaires',
    schema: invoiceAdjustmentsStepSchema,
    component: InvoiceAdjustmentsStep,
  },
  {
    id: 5,
    title: 'Révision',
    description: 'Vérifiez et finalisez votre facture',
    schema: invoiceReviewStepSchema,
    component: InvoiceReviewStep,
  },
];

export default function InvoiceFormWizard() {
  const navigate = useNavigate();
  const { createInvoice } = useInvoice();
  const { generateNextNumber } = useNumbering();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Accumulated data from all steps
  const [invoiceData, setInvoiceData] = useState<any>({
    clientId: '',
    issueDate: new Date().toISOString().split('T')[0],
    dueDate: '',
    notes: '',
    paymentTerms: '',
    items: [],
    discountPercentage: 0,
    discountAmount: 0,
    shippingFee: 0,
    deliveryAddress: '',
    customerReference: '',
    projectName: '',
    internalNotes: '',
  });
  
  const currentStepConfig = STEPS[currentStep - 1];
  
  const methods = useForm({
    resolver: zodResolver(currentStepConfig.schema),
    defaultValues: invoiceData,
    mode: 'onBlur', // Validate on blur for better UX
  });
  
  const { handleSubmit, reset } = methods;
  
  /**
   * Handle step navigation forward
   * Validates current step before proceeding
   */
  const handleNext = handleSubmit(async (stepData) => {
    // Merge step data into accumulated invoice data
    const updatedData = { ...invoiceData, ...stepData };
    setInvoiceData(updatedData);
    
    if (currentStep < STEPS.length) {
      // Move to next step
      setCurrentStep(currentStep + 1);
      
      // Reset form with updated data for next step
      reset(updatedData);
    } else {
      // Final step - submit invoice
      await submitInvoice(updatedData);
    }
  });
  
  /**
   * Handle step navigation backward
   */
  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      reset(invoiceData); // Reset to current accumulated data
    }
  };
  
  /**
   * Save invoice as draft (can be called from any step)
   */
  const handleSaveDraft = async () => {
    setIsSubmitting(true);
    
    try {
      // Get current form data
      const currentData = methods.getValues();
      const draftData = { ...invoiceData, ...currentData };
      
      // Generate invoice number
      const numberResult = await generateNextNumber('invoice');
      
      const invoiceToSave = {
        ...draftData,
        invoiceNumber: numberResult.number,
        number: numberResult.number,
        status: 'draft',
        date: draftData.issueDate,
      };
      
      await createInvoice(invoiceToSave);
      
      toast.success('Brouillon enregistré', {
        description: `Facture ${numberResult.number} sauvegardée`,
      });
      
      navigate('/invoices');
    } catch (error: any) {
      console.error('Error saving draft:', error);
      toast.error('Erreur', {
        description: error.message || 'Impossible de sauvegarder le brouillon',
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  /**
   * Submit final invoice
   */
  const submitInvoice = async (finalData: any) => {
    setIsSubmitting(true);
    
    try {
      // Generate invoice number atomically
      const numberResult = await generateNextNumber('invoice');
      
      const invoiceToCreate = {
        clientId: finalData.clientId,
        invoiceNumber: numberResult.number,
        number: numberResult.number,
        issueDate: finalData.issueDate,
        date: finalData.issueDate,
        dueDate: finalData.dueDate || calculateDefaultDueDate(finalData.issueDate),
        status: 'draft',
        notes: finalData.notes || '',
        paymentTerms: finalData.paymentTerms || '',
        customerReference: finalData.customerReference || '',
        projectName: finalData.projectName || '',
        deliveryAddress: finalData.deliveryAddress || '',
        internalNotes: finalData.internalNotes || '',
        items: finalData.items.map((item: any, index: number) => ({
          productId: item.productId || null,
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          taxRate: item.taxRate || 20,
          discountPercentage: item.discountPercentage || 0,
          discountAmount: item.discountAmount || 0,
          unit: item.unit || 'pièce',
          notes: item.notes || '',
          sortOrder: index,
        })),
        discountPercentage: finalData.discountPercentage || 0,
        discountAmount: finalData.discountAmount || 0,
        shippingFee: finalData.shippingFee || 0,
        currency: 'MAD',
      };
      
      await createInvoice(invoiceToCreate);
      
      toast.success('Facture créée avec succès', {
        description: `Facture ${numberResult.number} a été créée`,
      });
      
      navigate('/invoices');
    } catch (error: any) {
      console.error('Error creating invoice:', error);
      toast.error('Erreur de création', {
        description: error.message || 'Impossible de créer la facture',
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  /**
   * Calculate default due date (30 days from issue)
   */
  const calculateDefaultDueDate = (issueDate: string): string => {
    const issue = new Date(issueDate);
    const dueDate = new Date(issue);
    dueDate.setDate(dueDate.getDate() + 30);
    return dueDate.toISOString().split('T')[0];
  };
  
  /**
   * Calculate progress percentage
   */
  const progressPercentage = (currentStep / STEPS.length) * 100;
  
  const CurrentStepComponent = currentStepConfig.component;
  
  return (
    <div className="flex gap-6 max-w-7xl mx-auto">
      {/* Main form area */}
      <div className="flex-1 space-y-6">
        {/* Progress indicator */}
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-semibold text-lg">
                    Étape {currentStep} sur {STEPS.length}: {currentStepConfig.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {currentStepConfig.description}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-primary">
                    {currentStep}/{STEPS.length}
                  </div>
                </div>
              </div>
              
              <Progress value={progressPercentage} className="h-2" />
              
              {/* Step dots */}
              <div className="flex justify-between">
                {STEPS.map((step) => (
                  <div
                    key={step.id}
                    className="flex flex-col items-center flex-1"
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                        step.id < currentStep
                          ? 'bg-primary text-primary-foreground'
                          : step.id === currentStep
                          ? 'bg-primary text-primary-foreground ring-4 ring-primary/20'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {step.id < currentStep ? '✓' : step.id}
                    </div>
                    <div
                      className={`text-xs mt-1 ${
                        step.id === currentStep
                          ? 'font-medium text-primary'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {step.title}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Step content */}
        <Card>
          <CardContent className="pt-6">
            <FormProvider {...methods}>
              <form onSubmit={handleNext}>
                <CurrentStepComponent invoiceData={invoiceData} />
                
                {/* Navigation buttons */}
                <div className="flex justify-between mt-8 pt-6 border-t">
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleBack}
                      disabled={currentStep === 1 || isSubmitting}
                    >
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Précédent
                    </Button>
                    
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={handleSaveDraft}
                      disabled={isSubmitting}
                    >
                      <Save className="mr-2 h-4 w-4" />
                      Enregistrer brouillon
                    </Button>
                  </div>
                  
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                  >
                    {currentStep === STEPS.length ? (
                      <>
                        <Send className="mr-2 h-4 w-4" />
                        Créer la facture
                      </>
                    ) : (
                      <>
                        Suivant
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </FormProvider>
          </CardContent>
        </Card>
      </div>
      
      {/* Pricing summary sidebar (sticky) */}
      <InvoicePricingSummary
        items={invoiceData.items || []}
        invoiceLevelDiscountPercentage={invoiceData.discountPercentage}
        invoiceLevelDiscountAmount={invoiceData.discountAmount}
        shippingFee={invoiceData.shippingFee}
        currency="MAD"
      />
    </div>
  );
}

