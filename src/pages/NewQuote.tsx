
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

const NewQuote = () => {
  const navigate = useNavigate();
  const { createQuote } = useQuote();
  const { getFormatByType } = useNumbering();

  // Check specifically for Quote format
  const quoteFormat = getFormatByType("Quote");
  const [showError, setShowError] = useState<boolean>(!quoteFormat);
  
  const handleSave = (quoteData: any) => {
    // Check again in case the context updated since component mount
    const quoteFormat = getFormatByType("Quote");
    if (!quoteFormat) {
      toast("Configuration requise", {
        description: "Vous devez configurer la numérotation séquentielle pour les devis avant d'en créer un."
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
          <h1 className="text-2xl font-bold">Nouveau Devis</h1>
        </div>

        {showError ? (
          <div className="rounded-lg border border-orange-200 bg-orange-100 p-6 mb-8">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-orange-500" />
              <h3 className="font-medium text-orange-900">Configuration de numérotation requise</h3>
            </div>
            <p className="mt-2 text-sm text-orange-800">
              Vous devez configurer le format de numérotation pour les devis avant de pouvoir en créer.
              {getFormatByType('Quote') ? 
                ' Le format actuel est incomplet ou incorrect.' : 
                ' Aucun format de numérotation n\'est configuré pour les devis.'}
            </p>
            <Button onClick={handleGoToSettings} className="mt-4" variant="outline">
              Configurer la numérotation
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
