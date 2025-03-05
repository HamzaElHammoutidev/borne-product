
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/DashboardLayout';
import InvoiceForm from '@/components/InvoiceForm';
import { useInvoices } from '@/context/InvoiceContext';
import { useClient } from '@/context/ClientContext';
import { Loader2 } from 'lucide-react';
import { Client } from '@/services/clientService';

const EditInvoice = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getInvoice, updateInvoice } = useInvoices();
  const { clients } = useClient();
  const [invoice, setInvoice] = useState(null);
  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInvoice = async () => {
      if (id) {
        try {
          const data = await getInvoice(id);
          if (data) {
            setInvoice(data);
            
            // Find client
            const clientData = clients.find(c => c.id === data.clientId);
            if (clientData) {
              setClient(clientData as Client);
            }
          }
        } catch (error) {
          console.error("Error fetching invoice:", error);
        } finally {
          setLoading(false);
        }
      }
    };

    fetchInvoice();
  }, [id, getInvoice, clients]);

  const handleCancel = () => {
    navigate('/invoices');
  };

  const handleSubmit = async (data) => {
    if (id && invoice) {
      await updateInvoice(id, {
        ...data,
        status: invoice.status,
      });
      navigate('/invoices');
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6 flex justify-center items-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  if (!invoice || !client) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="mb-6">
            <h1 className="text-3xl font-bold">Facture non trouvée</h1>
            <p className="text-muted-foreground">La facture que vous cherchez n'existe pas.</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Modifier la Facture</h1>
          <p className="text-muted-foreground">Modifiez les détails de la facture</p>
        </div>
        
        <InvoiceForm 
          client={client} 
          initialData={invoice}
          onSubmit={handleSubmit}
          onCancel={handleCancel}
        />
      </div>
    </DashboardLayout>
  );
};

export default EditInvoice;
