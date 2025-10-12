import React, { useState, useCallback } from 'react';
import { Progress } from '@/components/ui/progress';
import './InvoiceFormWizard.css';

export interface InvoiceFormWizardProps {
  /**
   * Total number of steps in the wizard
   */
  totalSteps: number;
  /**
   * Current step (0-based index)
   */
  currentStep: number;
  /**
   * Whether the wizard is in a loading state
   */
  isLoading?: boolean;
  /**
   * Custom step titles
   */
  stepTitles?: string[];
  /**
   * Callback when step changes
   */
  onStepChange?: (step: number) => void;
  /**
   * Callback when wizard is completed
   */
  onComplete?: () => void;
  /**
   * Custom className for styling
   */
  className?: string;
  /**
   * Children components to render
   */
  children?: React.ReactNode;
}

export const InvoiceFormWizard: React.FC<InvoiceFormWizardProps> = ({
  totalSteps,
  currentStep,
  isLoading = false,
  stepTitles = [],
  onStepChange,
  onComplete,
  className = '',
  children,
}) => {
  const [isTransitioning, setIsTransitioning] = useState(false);

  const progressPercentage = ((currentStep + 1) / totalSteps) * 100;
  
  const handleStepChange = useCallback((newStep: number) => {
    if (newStep >= 0 && newStep < totalSteps && !isLoading) {
      setIsTransitioning(true);
      
      // Simulate transition delay for better UX
      setTimeout(() => {
        onStepChange?.(newStep);
        setIsTransitioning(false);
      }, 150);
    }
  }, [totalSteps, isLoading, onStepChange]);

  const handleNext = useCallback(() => {
    if (currentStep < totalSteps - 1) {
      handleStepChange(currentStep + 1);
    } else {
      onComplete?.();
    }
  }, [currentStep, totalSteps, handleStepChange, onComplete]);

  const handlePrevious = useCallback(() => {
    if (currentStep > 0) {
      handleStepChange(currentStep - 1);
    }
  }, [currentStep, handleStepChange]);

  const getStepTitle = (step: number): string => {
    if (stepTitles[step]) {
      return stepTitles[step];
    }
    return `Step ${step + 1}`;
  };

  const wizardClasses = [
    'invoice-form-wizard',
    isLoading && 'invoice-form-wizard--loading',
    isTransitioning && 'invoice-form-wizard--transitioning',
    className,
  ].filter(Boolean).join(' ');

  return (
    <div className={wizardClasses}>
      {/* Progress Section */}
      <div className="invoice-form-wizard__progress">
        <Progress
          value={progressPercentage}
          max={100}
          size="lg"
          variant="default"
          showPercentage={true}
          label={`Step ${currentStep + 1} of ${totalSteps}`}
          animated={true}
          aria-label={`Invoice form wizard progress: ${Math.round(progressPercentage)}% complete`}
        />
        
        {/* Step Indicators */}
        <div className="invoice-form-wizard__steps">
          {Array.from({ length: totalSteps }, (_, index) => (
            <div
              key={index}
              className={[
                'invoice-form-wizard__step',
                index === currentStep && 'invoice-form-wizard__step--active',
                index < currentStep && 'invoice-form-wizard__step--completed',
                index > currentStep && 'invoice-form-wizard__step--pending',
              ].filter(Boolean).join(' ')}
              onClick={() => handleStepChange(index)}
              role="button"
              tabIndex={0}
              aria-label={`Go to ${getStepTitle(index)}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleStepChange(index);
                }
              }}
            >
              <div className="invoice-form-wizard__step-indicator">
                {index < currentStep ? (
                  <svg
                    className="invoice-form-wizard__step-icon"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                ) : (
                  <span className="invoice-form-wizard__step-number">
                    {index + 1}
                  </span>
                )}
              </div>
              <span className="invoice-form-wizard__step-title">
                {getStepTitle(index)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Content Section */}
      <div className="invoice-form-wizard__content">
        {isLoading ? (
          <div className="invoice-form-wizard__loading">
            <div className="invoice-form-wizard__spinner" />
            <p>Processing...</p>
          </div>
        ) : (
          <div className="invoice-form-wizard__step-content">
            {children}
          </div>
        )}
      </div>

      {/* Navigation Section */}
      <div className="invoice-form-wizard__navigation">
        <button
          type="button"
          className="invoice-form-wizard__btn invoice-form-wizard__btn--secondary"
          onClick={handlePrevious}
          disabled={currentStep === 0 || isLoading}
          aria-label="Go to previous step"
        >
          Previous
        </button>
        
        <div className="invoice-form-wizard__navigation-info">
          <span className="invoice-form-wizard__step-info">
            {getStepTitle(currentStep)}
          </span>
        </div>
        
        <button
          type="button"
          className="invoice-form-wizard__btn invoice-form-wizard__btn--primary"
          onClick={handleNext}
          disabled={isLoading}
          aria-label={
            currentStep === totalSteps - 1
              ? 'Complete wizard'
              : 'Go to next step'
          }
        >
          {currentStep === totalSteps - 1 ? 'Complete' : 'Next'}
        </button>
      </div>
    </div>
  );
};

export default InvoiceFormWizard;