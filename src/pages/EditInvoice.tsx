
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/DashboardLayout';
import { useInvoice } from '@/context/InvoiceContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowLeft, Loader2 } from 'lucide-react';
import InvoiceForm from '@/components/InvoiceForm';
import { toast } from 'sonner';

const EditInvoice = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getInvoice, updateInvoice, isLoading } = useInvoice();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        if (!id) return;
        setLoading(true);
        const data = await getInvoice(id);
        if (data) {
          setInvoice(data);
        } else {
          toast("Erreur", {
            description: "Impossible de trouver la facture demandée.",
          });
          navigate('/invoices');
        }
      } catch (error) {
        console.error('Error fetching invoice:', error);
        toast("Erreur", {
          description: "Une erreur est survenue lors du chargement de la facture.",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchInvoice();
  }, [id, getInvoice, navigate]);

  const handleSubmit = async (formData) => {
    try {
      if (!id) return;
      await updateInvoice(id, formData);
      toast("Succès", {
        description: "La facture a été mise à jour avec succès.",
      });
      navigate('/invoices');
    } catch (error) {
      console.error('Error updating invoice:', error);
      toast("Erreur", {
        description: "Une erreur est survenue lors de la mise à jour de la facture.",
      });
    }
  };

  const handleGoBack = () => {
    navigate('/invoices');
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-6">
          <Button 
            variant="ghost" 
            className="mb-2" 
            onClick={handleGoBack}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Retour aux factures
          </Button>
          <h1 className="text-3xl font-bold">Modifier la Facture</h1>
          <p className="text-muted-foreground">Modifiez les détails de la facture</p>
        </div>
        
        {loading || isLoading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : invoice ? (
          <Card>
            <CardContent className="p-6">
              <InvoiceForm 
                initialData={invoice} 
                onSubmit={handleSubmit} 
                isEditing={true}
              />
            </CardContent>
          </Card>
        ) : (
          <div className="text-center p-8">
            <p>Facture introuvable.</p>
            <Button onClick={handleGoBack} className="mt-4">
              Retour aux factures
            </Button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default EditInvoice;
