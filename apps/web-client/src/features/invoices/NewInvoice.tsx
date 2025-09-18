import React, { useState, useEffect } from 'react';
import InvoiceForm from '@/components/InvoiceForm';
import { useNumbering } from '@/context/NumberingContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';
import { toast } from "sonner";
import { useTranslation } from '@/context/TranslationContext';

const NewInvoice = () => {
  const { hasRequiredFormats, getFormatByType } = useNumbering();
  const navigate = useNavigate();
  const { t } = useTranslation();
  
  const [showError, setShowError] = useState<boolean>(false);

  useEffect(() => {
    console.log("NewInvoice: Checking if invoice format exists");
    const invoiceFormat = getFormatByType("Invoice");
    console.log("NewInvoice: Invoice format:", invoiceFormat);
    setShowError(!invoiceFormat);
  }, [getFormatByType]);

  const handleGoToSettings = () => {
    navigate('/settings?tab=business');
  };

  const handleFormSubmit = () => {
    console.log("NewInvoice: Form submit handler called");
    
    // Check if Invoice format is available specifically
    const invoiceFormat = getFormatByType("Invoice");
    if (!invoiceFormat) {
      console.warn("NewInvoice: No invoice format found");
      toast(t('numbering.configurationRequired'), {
        description: t('numbering.invoiceConfigurationNeeded')
      });
      setShowError(true);
      return false;
    }
    
    console.log("NewInvoice: Invoice format found, proceeding with submission");
    return true; // Allow the form to proceed with submission
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">{t('invoices.newInvoice')}</h1>
          <p className="text-muted-foreground">{t('invoices.newInvoiceDescription')}</p>
        </div>
        
        {showError ? (
          <div className="rounded-lg border border-orange-200 bg-orange-100 p-6 mb-8">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-orange-500" />
              <h3 className="font-medium text-orange-900">{t('numbering.configurationRequired')}</h3>
            </div>
            <p className="mt-2 text-sm text-orange-800">
              {t('numbering.invoiceFormatRequired')}
              {getFormatByType('Invoice') ? 
                t('numbering.formatIncomplete') : 
                t('numbering.noFormatConfigured')}
            </p>
            <Button onClick={handleGoToSettings} className="mt-4" variant="outline">
              {t('numbering.configureNumbering')}
            </Button>
          </div>
        ) : (
          <InvoiceForm onComplete={handleFormSubmit} />
        )}
      </div>
    </DashboardLayout>
  );
};

export default NewInvoice;
