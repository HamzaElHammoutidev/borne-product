
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import DashboardLayout from '@/components/DashboardLayout';
import InvoiceForm from '@/components/InvoiceForm';
import { useQuote } from '@/context/QuoteContext';
import { Quote } from '@/context/QuoteContext';
import { useToast } from '@/hooks/use-toast';

const NewInvoice = () => {
  const [searchParams] = useSearchParams();
  const quoteId = searchParams.get('quoteId');
  const { getQuoteById } = useQuote();
  const { toast } = useToast();
  const [quote, setQuote] = useState<Quote | null>(null);

  useEffect(() => {
    if (quoteId) {
      const quoteData = getQuoteById(quoteId);
      if (quoteData) {
        setQuote(quoteData);
      } else {
        toast({
          variant: "destructive", 
          title: "Erreur", 
          description: "Devis non trouvé"
        });
      }
    }
  }, [quoteId, getQuoteById, toast]);

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Nouvelle Facture</h1>
          {quote && (
            <p className="text-muted-foreground">Créée à partir du devis {quote.number}</p>
          )}
          {!quote && (
            <p className="text-muted-foreground">Créez une nouvelle facture</p>
          )}
        </div>
        
        <InvoiceForm initialQuoteId={quoteId} />
      </div>
    </DashboardLayout>
  );
};

export default NewInvoice;
