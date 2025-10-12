import React from 'react';
import InvoiceFormWizard from './InvoiceFormWizard';

/**
 * Example usage of the InvoiceFormWizard component
 * This demonstrates how to use the wizard with the progress component
 */
const InvoiceFormWizardExample: React.FC = () => {
  const [currentStep, setCurrentStep] = React.useState(0);
  const totalSteps = 4;

  const stepTitles = [
    'Customer Information',
    'Invoice Details',
    'Items & Pricing',
    'Review & Submit'
  ];

  const handleStepChange = (step: number) => {
    setCurrentStep(step);
  };

  const handleComplete = () => {
    alert('Invoice form completed!');
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <h1>Invoice Form Wizard Example</h1>
      <p>This example demonstrates the InvoiceFormWizard component with the progress component.</p>
      
      <InvoiceFormWizard
        totalSteps={totalSteps}
        currentStep={currentStep}
        stepTitles={stepTitles}
        onStepChange={handleStepChange}
        onComplete={handleComplete}
        isLoading={false}
      >
        <div style={{ padding: '1rem' }}>
          <h3>{stepTitles[currentStep]}</h3>
          <p>This is the content for step {currentStep + 1} of {totalSteps}.</p>
          
          {currentStep === 0 && (
            <div>
              <h4>Customer Information</h4>
              <p>Enter customer details here...</p>
            </div>
          )}
          
          {currentStep === 1 && (
            <div>
              <h4>Invoice Details</h4>
              <p>Enter invoice information here...</p>
            </div>
          )}
          
          {currentStep === 2 && (
            <div>
              <h4>Items & Pricing</h4>
              <p>Add items and set pricing here...</p>
            </div>
          )}
          
          {currentStep === 3 && (
            <div>
              <h4>Review & Submit</h4>
              <p>Review all information before submitting...</p>
            </div>
          )}
        </div>
      </InvoiceFormWizard>
    </div>
  );
};

export default InvoiceFormWizardExample;