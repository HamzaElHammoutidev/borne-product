import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import QuoteForm from '@/components/QuoteForm';
import { useQuote } from '@/context/QuoteContext';
import { useNumbering } from '@/context/NumberingContext';
import { format } from 'date-fns';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';
import { toast } from "sonner";
import { useTranslation } from '@/context/TranslationContext';

const NewQuote = () => {
  const navigate = useNavigate();
  const { createQuote } = useQuote();
  const { getFormatByType } = useNumbering();
  const { t } = useTranslation();

  // Check specifically for Quote format
  const quoteFormat = getFormatByType("Quote");
  const [showError, setShowError] = useState<boolean>(!quoteFormat);
  
  const handleSave = (quoteData: any) => {
    // Check again in case the context updated since component mount
    const quoteFormat = getFormatByType("Quote");
    if (!quoteFormat) {
      toast(t('numbering.configurationRequired'), {
        description: t('numbering.quoteConfigurationNeeded')
      });
      setShowError(true);
      return;
    }

    // Ensure date is always present with current date if not provided
    if (!quoteData.date) {
      quoteData.date = format(new Date(), 'yyyy-MM-dd');
    }
    
    createQuote(quoteData)
      .then((id) => {
        if (id) {
          navigate('/quotes');
        }
      })
      .catch(error => console.error("Error creating quote:", error));
  };

  const handleGoToSettings = () => {
    navigate('/settings?tab=business');
  };
  
  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">{t('quotes.newQuote')}</h1>
        </div>

        {showError ? (
          <div className="rounded-lg border border-orange-200 bg-orange-100 p-6 mb-8">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-orange-500" />
              <h3 className="font-medium text-orange-900">{t('numbering.configurationRequired')}</h3>
            </div>
            <p className="mt-2 text-sm text-orange-800">
              {t('numbering.quoteFormatRequired')}
              {getFormatByType('Quote') ? 
                t('numbering.formatIncomplete') : 
                t('numbering.noQuoteFormatConfigured')}
            </p>
            <Button onClick={handleGoToSettings} className="mt-4" variant="outline">
              {t('numbering.configureNumbering')}
            </Button>
          </div>
        ) : (
          <QuoteForm onSave={handleSave} />
        )}
      </div>
    </DashboardLayout>
  );
};

export default NewQuote;
