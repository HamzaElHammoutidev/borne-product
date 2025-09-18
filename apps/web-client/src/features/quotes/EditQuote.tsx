import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import QuoteForm from '@/components/QuoteForm';
import { useQuotes } from '@/context/QuoteProvider';
import { Quote } from '@bizsecure/shared';

const EditQuote = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getQuote, updateQuote } = useQuotes();
  const [quote, setQuote] = useState<Quote | null>(null);

  useEffect(() => {
    const loadQuote = async () => {
      if (id) {
        const foundQuote = await getQuote(id);
        if (foundQuote) {
          setQuote(foundQuote);
        } 
      }
    };
    loadQuote();
  }, [id, getQuote, navigate]);

  const handleSave = (quoteData: any) => {
    if (id && quote) {
      updateQuote(id, quoteData)
        .then(() => navigate(`/quotes/${id}`))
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
