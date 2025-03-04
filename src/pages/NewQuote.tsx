
import React from 'react';
import { useNavigate } from 'react-router-dom';
import QuoteForm from '@/components/QuoteForm';
import { useQuote } from '@/context/QuoteContext';
import { format } from 'date-fns';

// Function to generate a UUID
const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

const NewQuote = () => {
  const navigate = useNavigate();
  const { addQuote } = useQuote();
  
  const handleSave = (quoteData: any) => {
    // Ensure date is always present with current date if not provided
    if (!quoteData.date) {
      quoteData.date = format(new Date(), 'yyyy-MM-dd');
    }
    const quoteWithId = {
      ...quoteData,
      id: generateUUID(),
      createdAt: new Date().toISOString()
    };


    // Use addQuote directly without generating IDs here
    // The addQuote function in QuoteContext will handle ID generation
    addQuote(quoteWithId)
      .then(() => navigate('/quotes'))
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
