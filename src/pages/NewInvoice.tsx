
import React, { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import InvoiceForm from '@/components/InvoiceForm';
import { useNumbering } from '@/context/NumberingContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';
import { toast } from "sonner";

const NewInvoice = () => {
  const { hasRequiredFormats, getFormatByType } = useNumbering();
  const navigate = useNavigate();
  
  const [showError, setShowError] = useState<boolean>(!hasRequiredFormats());

  const handleGoToSettings = () => {
    navigate('/settings?tab=business');
  };

  const handleFormSubmit = (data: any) => {
    // Check if Invoice format is available specifically
    const invoiceFormat = getFormatByType("Invoice");
    if (!invoiceFormat) {
      toast("Configuration requise", {
        description: "Vous devez configurer la numérotation séquentielle pour les factures avant d'en créer une."
      });
      setShowError(true);
      return false;
    }
    
    return true; // Allow the form to proceed with submission
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Nouvelle Facture</h1>
          <p className="text-muted-foreground">Créez une nouvelle facture</p>
        </div>
        
        {showError ? (
          <div className="rounded-lg border border-orange-200 bg-orange-100 p-6 mb-8">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-orange-500" />
              <h3 className="font-medium text-orange-900">Configuration de numérotation requise</h3>
            </div>
            <p className="mt-2 text-sm text-orange-800">
              Vous devez configurer le format de numérotation pour les factures avant de pouvoir en créer.
              {getFormatByType('Invoice') ? 
                ' Le format actuel est incomplet ou incorrect.' : 
                ' Aucun format de numérotation n\'est configuré pour les factures.'}
            </p>
            <Button onClick={handleGoToSettings} className="mt-4" variant="outline">
              Configurer la numérotation
            </Button>
          </div>
        ) : (
          <InvoiceForm onComplete={(data) => handleFormSubmit(data) ? data : null} />
        )}
      </div>
    </DashboardLayout>
  );
};

export default NewInvoice;
