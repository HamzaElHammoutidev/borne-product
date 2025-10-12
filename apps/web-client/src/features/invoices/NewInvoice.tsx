import React, { useState, useEffect } from 'react';
import InvoiceFormEnhanced from './InvoiceFormEnhanced';
import { useNumbering } from '@/context/NumberingContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';
import { useTranslation } from '@/context/TranslationContext';

/**
 * NewInvoice - Invoice creation page with progressive wizard
 * 
 * Features:
 * - Checks for invoice numbering format configuration
 * - Shows error state if numbering not configured
 * - Uses InvoiceFormEnhanced for step-by-step creation
 * 
 * UX: Matches quote creation flow exactly
 */
const NewInvoice = () => {
  const { getFormatByType } = useNumbering();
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

  return (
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
        <InvoiceFormEnhanced />
      )}
    </div>
  );
};

export default NewInvoice;
