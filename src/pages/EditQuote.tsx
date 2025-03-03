
import React from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import QuoteForm from '@/components/QuoteForm';

const EditQuote = () => {
  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Modifier le Devis</h1>
          <p className="text-muted-foreground">Modifiez les détails du devis</p>
        </div>
        
        <QuoteForm isEditing />
      </div>
    </DashboardLayout>
  );
};

export default EditQuote;
