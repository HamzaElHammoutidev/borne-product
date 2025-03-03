
import React from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import QuoteForm from '@/components/QuoteForm';

const NewQuote = () => {
  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Nouveau Devis</h1>
          <p className="text-muted-foreground">Créez un nouveau devis</p>
        </div>
        
        <QuoteForm />
      </div>
    </DashboardLayout>
  );
};

export default NewQuote;
