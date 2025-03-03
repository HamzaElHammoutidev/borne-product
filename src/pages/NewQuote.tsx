
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/DashboardLayout';
import QuoteForm from '@/components/QuoteForm';
import { useQuote } from '@/context/QuoteContext';

const NewQuote = () => {
  const { addQuote } = useQuote();
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (data: any) => {
    setIsLoading(true);
    try {
      await addQuote(data);
      navigate('/quotes');
    } catch (error) {
      console.error('Error creating quote:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Nouveau Devis</h1>
          <p className="text-muted-foreground">Créez un nouveau devis</p>
        </div>
        
        <QuoteForm 
          onSubmit={handleSubmit} 
          isLoading={isLoading} 
          mode="create" 
        />
      </div>
    </DashboardLayout>
  );
};

export default NewQuote;
