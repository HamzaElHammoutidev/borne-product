
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/DashboardLayout';
import InvoiceForm from '@/components/InvoiceForm';
import { useInvoice } from '@/context/InvoiceContext';

const NewInvoice = () => {
  const { addInvoice } = useInvoice();
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (data: any) => {
    setIsLoading(true);
    try {
      await addInvoice(data);
      navigate('/invoices');
    } catch (error) {
      console.error('Error creating invoice:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Nouvelle Facture</h1>
          <p className="text-muted-foreground">Créez une nouvelle facture</p>
        </div>
        
        <InvoiceForm 
          onSubmit={handleSubmit} 
          isLoading={isLoading} 
          mode="create" 
        />
      </div>
    </DashboardLayout>
  );
};

export default NewInvoice;
