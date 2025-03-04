
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { QuoteForm } from '@/components/QuoteForm';
import { useQuotes } from '@/context/QuoteContext';
import { useNumbering } from '@/context/NumberingContext';
import { format } from 'date-fns';

const NewQuote = () => {
  const navigate = useNavigate();
  const { addQuote } = useQuotes();
  const { getNextNumber } = useNumbering();
  
  const handleSave = (quoteData: any) => {
    // Ensure date is always present with current date if not provided
    if (!quoteData.date) {
      quoteData.date = format(new Date(), 'yyyy-MM-dd');
    }
    
    const quote = {
      ...quoteData,
      id: crypto.randomUUID(),
      number: getNextNumber('quote'),
      createdAt: new Date().toISOString(),
    };
    
    addQuote(quote);
    navigate('/quotes');
  };
  
  return (
    <div className="container mx-auto py-6">
      <h1 className="text-2xl font-bold mb-6">Nouveau Devis</h1>
      <QuoteForm onSave={handleSave} />
    </div>
  );
};

export default NewQuote;
