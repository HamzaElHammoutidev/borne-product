
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { QuoteForm } from '@/components/QuoteForm';
import { useQuotes } from '@/context/QuoteContext';
import { Quote } from '@/types';
import { format } from 'date-fns';

const EditQuote = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { quotes, updateQuote } = useQuotes();
  const [quote, setQuote] = useState<Quote | null>(null);

  useEffect(() => {
    if (id) {
      const foundQuote = quotes.find(q => q.id === id);
      if (foundQuote) {
        setQuote(foundQuote);
      } else {
        navigate('/quotes');
      }
    }
  }, [id, quotes, navigate]);

  const handleSave = (quoteData: any) => {
    if (id && quote) {
      // Ensure date is always present
      if (!quoteData.date) {
        quoteData.date = format(new Date(), 'yyyy-MM-dd');
      }
      
      const updatedQuote = {
        ...quote,
        ...quoteData,
      };
      
      updateQuote(id, updatedQuote);
      navigate('/quotes');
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
