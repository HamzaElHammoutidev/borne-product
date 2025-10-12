import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ArrowRight, Save, Send } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

import {
  quoteClientStepSchema,
  quoteDetailsStepSchema,
  quoteItemsStepSchema,
  quotePricingStepSchema,
  quoteReviewStepSchema,
  type QuoteClientStepData,
  type QuoteDetailsStepData,
  type QuoteItemsStepData,
  type QuotePricingStepData,
  type QuoteReviewStepData,
} from '@/shared/validation/quoteValidationSchemas';

import QuoteClientStep from './steps/QuoteClientStep';
import QuoteDetailsStep from './steps/QuoteDetailsStep';
import QuoteItemsStep from './steps/QuoteItemsStep';
import QuotePricingStep from './steps/QuotePricingStep';
import QuoteReviewStep from './steps/QuoteReviewStep';
import QuotePricingSummary from './QuotePricingSummary';

import { useQuotes } from '@/context/QuoteProvider';
import { useNumbering } from '@/context/NumberingContext';

/**
 * QuoteFormWizard
 * Enterprise-grade multi-step quote creation with progressive disclosure
 * 
 * UX Principles:
 * 1. Progressive Disclosure - Reveal sections step by step
 * 2. Contextual Validation - Validate each step before proceeding
 * 3. Guided Experience - Clear progress indicators and instructions
 * 4. State-Driven UI - Form adapts based on user input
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
    description: 'Sélectionnez le client pour ce devis',
    schema: quoteClientStepSchema,
    component: QuoteClientStep,
  },
  {
    id: 2,
    title: 'Détails',
    description: 'Dates et informations du devis',
    schema: quoteDetailsStepSchema,
    component: QuoteDetailsStep,
  },
  {
    id: 3,
    title: 'Articles',
    description: 'Ajoutez les produits et services',
    schema: quoteItemsStepSchema,
    component: QuoteItemsStep,
  },
  {
    id: 4,
    title: 'Remises',
    description: 'Appliquez des remises globales',
    schema: quotePricingStepSchema,
    component: QuotePricingStep,
  },
  {
    id: 5,
    title: 'Révision',
    description: 'Vérifiez et finalisez votre devis',
    schema: quoteReviewStepSchema,
    component: QuoteReviewStep,
  },
];

export default function QuoteFormWizard() {
  const navigate = useNavigate();
  const { createQuote } = useQuotes();
  const { generateNextNumber } = useNumbering();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Accumulated data from all steps
  const [quoteData, setQuoteData] = useState<any>({
    clientId: '',
    issueDate: new Date().toISOString().split('T')[0],
    validUntil: '',
    notes: '',
    termsConditions: '',
    items: [],
    discountPercentage: 0,
    discountAmount: 0,
    deliveryAddress: '',
    customerReference: '',
    projectName: '',
  });
  
  const currentStepConfig = STEPS[currentStep - 1];
  
  const methods = useForm({
    resolver: zodResolver(currentStepConfig.schema),
    defaultValues: quoteData,
    mode: 'onBlur', // Validate on blur for better UX
  });
  
  const { handleSubmit, reset } = methods;
  
  /**
   * Handle step navigation forward
   * Validates current step before proceeding
   */
  const handleNext = handleSubmit(async (stepData) => {
    // Merge step data into accumulated quote data
    const updatedData = { ...quoteData, ...stepData };
    setQuoteData(updatedData);
    
    if (currentStep < STEPS.length) {
      // Move to next step
      setCurrentStep(currentStep + 1);
      
      // Reset form with updated data for next step
      reset(updatedData);
    } else {
      // Final step - submit quote
      await submitQuote(updatedData);
    }
  });
  
  /**
   * Handle step navigation backward
   */
  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      reset(quoteData); // Reset to current accumulated data
    }
  };
  
  /**
   * Save quote as draft (can be called from any step)
   */
  const handleSaveDraft = async () => {
    setIsSubmitting(true);
    
    try {
      // Get current form data
      const currentData = methods.getValues();
      const draftData = { ...quoteData, ...currentData };
      
      // Generate quote number
      const numberResult = await generateNextNumber('quote');
      
      const quoteToSave = {
        ...draftData,
        quoteNumber: numberResult.number,
        status: 'DRAFT',
      };
      
      await createQuote(quoteToSave);
      
      toast.success('Brouillon enregistré', {
        description: `Devis ${numberResult.number} sauvegardé`,
      });
      
      navigate('/quotes');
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
   * Submit final quote
   */
  const submitQuote = async (finalData: any) => {
    setIsSubmitting(true);
    
    try {
      // Generate quote number atomically
      const numberResult = await generateNextNumber('quote');
      
      const quoteToCreate = {
        clientId: finalData.clientId,
        quoteNumber: numberResult.number,
        issueDate: finalData.issueDate,
        validUntil: finalData.validUntil || calculateDefaultValidUntil(finalData.issueDate),
        status: 'DRAFT',
        notes: finalData.notes || '',
        termsConditions: finalData.termsConditions || '',
        deliveryAddress: finalData.deliveryAddress || '',
        items: finalData.items.map((item: any, index: number) => ({
          productId: item.productId || null,
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          vatRate: item.vatRate || 20,
          discountPercentage: item.discountPercentage || 0,
          discountAmount: item.discountAmount || 0,
          unit: item.unit || 'pièce',
          notes: item.notes || '',
          sortOrder: index,
        })),
        discountPercentage: finalData.discountPercentage || 0,
        discountAmount: finalData.discountAmount || 0,
        currency: 'MAD',
      };
      
      const createdQuote = await createQuote(quoteToCreate);
      
      toast.success('Devis créé avec succès', {
        description: `Devis ${numberResult.number} a été créé`,
      });
      
      navigate('/quotes');
    } catch (error: any) {
      console.error('Error creating quote:', error);
      toast.error('Erreur de création', {
        description: error.message || 'Impossible de créer le devis',
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  /**
   * Calculate default validity date (30 days from issue)
   */
  const calculateDefaultValidUntil = (issueDate: string): string => {
    const issue = new Date(issueDate);
    const validUntil = new Date(issue);
    validUntil.setDate(validUntil.getDate() + 30);
    return validUntil.toISOString().split('T')[0];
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
                <CurrentStepComponent quoteData={quoteData} />
                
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
                        Créer le devis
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
      <QuotePricingSummary
        items={quoteData.items || []}
        quoteLevelDiscountPercentage={quoteData.discountPercentage}
        quoteLevelDiscountAmount={quoteData.discountAmount}
        currency="MAD"
      />
    </div>
  );
}


