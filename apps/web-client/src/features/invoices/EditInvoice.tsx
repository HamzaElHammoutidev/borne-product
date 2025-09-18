
import React from 'react';
import InvoiceForm from '@/components/InvoiceForm';

const EditInvoice = () => {
  return (
    <div className="container mx-auto py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Modifier la Facture</h1>
          <p className="text-muted-foreground">Modifiez les détails de la facture</p>
        </div>
        
        <InvoiceForm isEditing />
      </div>
  );
};

export default EditInvoice;
