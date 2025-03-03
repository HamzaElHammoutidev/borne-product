
import React from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import InvoiceForm from '@/components/InvoiceForm';

const EditInvoice = () => {
  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Modifier la Facture</h1>
          <p className="text-muted-foreground">Modifiez les détails de la facture</p>
        </div>
        
        <InvoiceForm isEditing />
      </div>
    </DashboardLayout>
  );
};

export default EditInvoice;
