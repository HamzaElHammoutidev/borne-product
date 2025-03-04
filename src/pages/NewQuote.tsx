
import React from 'react';
import { useNavigate } from 'react-router-dom';
import QuoteForm from '@/components/QuoteForm';
import { useQuote } from '@/context/QuoteContext';
import { format } from 'date-fns';

const NewQuote = () => {
  const navigate = useNavigate();
  const { createQuote } = useQuote();
  
  const handleSave = (quoteData: any) => {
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
  
  return (
    <div className="container mx-auto py-6">
      <h1 className="text-2xl font-bold mb-6">Nouveau Devis</h1>
      <QuoteForm onSave={handleSave} />
    </div>
  );
};

export default NewQuote;
