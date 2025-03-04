
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import QuoteForm from '@/components/QuoteForm';
import { useQuote, Quote } from '@/context/QuoteContext';
import { format } from 'date-fns';

const EditQuote = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getQuoteById, updateQuote } = useQuote();
  const [quote, setQuote] = useState<Quote | null>(null);

  useEffect(() => {
    if (id) {
      const foundQuote = getQuoteById(id);
      if (foundQuote) {
        setQuote(foundQuote);
      } else {
        navigate('/quotes');
      }
    }
  }, [id, getQuoteById, navigate]);

  const handleSave = (quoteData: any) => {
    if (id && quote) {
      // Ensure date is always present
      if (!quoteData.date) {
        quoteData.date = format(new Date(), 'yyyy-MM-dd');
      }
      
      updateQuote(id, quoteData)
        .then(() => navigate('/quotes'))
        .catch(error => console.error("Error updating quote:", error));
    }
  };

  if (!quote) return <div className="p-4">Chargement...</div>;

  return (
    <div className="container mx-auto py-6">
      <h1 className="text-2xl font-bold mb-6">Modifier le Devis</h1>
      <QuoteForm initialData={quote} onSave={handleSave} />
    </div>
  );
};

export default EditQuote;
