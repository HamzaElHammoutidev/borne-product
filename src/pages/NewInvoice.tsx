
import React, { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { useNumbering } from '@/context/NumberingContext';
import { useInvoice } from '@/context/InvoiceContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { toast } from "sonner";
import InvoiceForm from '@/components/InvoiceForm';
import { Card, CardContent } from '@/components/ui/card';

const NewInvoice = () => {
  const { hasRequiredFormats, getFormatByType } = useNumbering();
  const { createInvoice, createInvoiceFromQuote } = useInvoice();
  const navigate = useNavigate();
  const location = useLocation();
  const [showError, setShowError] = useState<boolean>(!hasRequiredFormats());
  const [initialData, setInitialData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  
  // Check if we're creating an invoice from a quote
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const quoteId = searchParams.get('fromQuote');
    
    if (quoteId) {
      setIsLoading(true);
      // Set a default due date 30 days from now
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 30);
      const dueDateString = dueDate.toISOString().split('T')[0];
      
      createInvoiceFromQuote(quoteId, dueDateString)
        .then(data => {
          setInitialData(data);
        })
        .catch(error => {
          toast("Erreur", {
            description: "Impossible de créer la facture à partir du devis.",
          });
          console.error(error);
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  }, [location.search, createInvoiceFromQuote]);

  const handleGoToSettings = () => {
    navigate('/settings?tab=business');
  };

  const handleGoBack = () => {
    navigate('/invoices');
  };

  const handleFormSubmit = async (formData) => {
    // Check if Invoice format is available specifically
    const invoiceFormat = getFormatByType("Invoice");
    if (!invoiceFormat) {
      toast("Vous devez configurer la numérotation séquentielle pour les factures avant d'en créer une.");
      setShowError(true);
      return;
    }
    
    try {
      setIsLoading(true);
      const quoteRef = initialData?.quoteRef || '';
      const newInvoice = await createInvoice(formData, quoteRef);
      
      toast("Facture créée", {
        description: "La facture a été créée avec succès.",
      });
      
      navigate(`/invoices/${newInvoice.id}`);
    } catch (error) {
      console.error("Error creating invoice:", error);
      toast("Erreur", {
        description: "Une erreur est survenue lors de la création de la facture.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-6">
          <Button 
            variant="ghost" 
            className="mb-2" 
            onClick={handleGoBack}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Retour aux factures
          </Button>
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
          <Card>
            <CardContent className="p-6">
              <InvoiceForm 
                initialData={initialData} 
                onSubmit={handleFormSubmit} 
                isLoading={isLoading}
                isEditing={false}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default NewInvoice;
