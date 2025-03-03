
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/DashboardLayout';
import InvoiceForm from '@/components/InvoiceForm';
import { useInvoice } from '@/context/InvoiceContext';
import { useToast } from '@/hooks/use-toast';

const EditInvoice = () => {
  const { id } = useParams<{ id: string }>();
  const { getInvoiceById, updateInvoice } = useInvoice();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [invoiceData, setInvoiceData] = useState<any>(null);

  useEffect(() => {
    if (id) {
      const invoice = getInvoiceById(id);
      if (invoice) {
        setInvoiceData(invoice);
      } else {
        toast({
          variant: "destructive",
          title: "Erreur",
          description: "Facture non trouvée",
        });
        navigate('/invoices');
      }
    }
  }, [id, getInvoiceById, toast, navigate]);

  const handleSubmit = async (data: any) => {
    if (!id) return;
    
    setIsLoading(true);
    try {
      await updateInvoice(id, data);
      toast({
        title: "Succès",
        description: "La facture a été mise à jour avec succès",
      });
      navigate('/invoices');
    } catch (error) {
      console.error('Error updating invoice:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Une erreur est survenue lors de la mise à jour de la facture",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!invoiceData) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <p>Chargement de la facture...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Modifier la Facture</h1>
          <p className="text-muted-foreground">Modifiez les détails de la facture {invoiceData.number}</p>
        </div>
        
        <InvoiceForm
          initialData={invoiceData}
          onSubmit={handleSubmit}
          isLoading={isLoading}
          mode="edit"
        />
      </div>
    </DashboardLayout>
  );
};

export default EditInvoice;
