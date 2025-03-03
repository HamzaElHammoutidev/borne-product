
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/DashboardLayout';
import QuoteForm from '@/components/QuoteForm';
import { useQuote } from '@/context/QuoteContext';
import { useToast } from '@/hooks/use-toast';

const EditQuote = () => {
  const { id } = useParams<{ id: string }>();
  const { getQuoteById, updateQuote } = useQuote();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [quoteData, setQuoteData] = useState<any>(null);

  useEffect(() => {
    if (id) {
      const quote = getQuoteById(id);
      if (quote) {
        setQuoteData(quote);
      } else {
        toast({
          variant: "destructive",
          title: "Erreur",
          description: "Devis non trouvé",
        });
        navigate('/quotes');
      }
    }
  }, [id, getQuoteById, toast, navigate]);

  const handleSubmit = async (data: any) => {
    if (!id) return;
    
    setIsLoading(true);
    try {
      await updateQuote(id, data);
      toast({
        title: "Succès",
        description: "Le devis a été mis à jour avec succès",
      });
      navigate('/quotes');
    } catch (error) {
      console.error('Error updating quote:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Une erreur est survenue lors de la mise à jour du devis",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!quoteData) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <p>Chargement du devis...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Modifier le Devis</h1>
          <p className="text-muted-foreground">Modifiez les détails du devis {quoteData.number}</p>
        </div>
        
        <QuoteForm
          initialData={quoteData}
          onSubmit={handleSubmit}
          isLoading={isLoading}
          mode="edit"
        />
      </div>
    </DashboardLayout>
  );
};

export default EditQuote;
