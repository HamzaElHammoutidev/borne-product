
import React from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import InvoiceForm from '@/components/InvoiceForm';

const NewInvoice = () => {
  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Nouvelle Facture</h1>
          <p className="text-muted-foreground">Créez une nouvelle facture</p>
        </div>
        
        <InvoiceForm />
      </div>
    </DashboardLayout>
  );
};

export default NewInvoice;
