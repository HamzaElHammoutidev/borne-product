
import React, { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { useNumbering } from '@/context/NumberingContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';
import { toast } from "sonner";
import { useClient } from '@/context/ClientContext';
import { useInvoices } from '@/context/InvoiceContext';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import InvoiceForm from '@/components/InvoiceForm';
import { Client } from '@/services/clientService';

const NewInvoice = () => {
  const { hasRequiredFormats, getFormatByType } = useNumbering();
  const { clients } = useClient();
  const { createInvoice } = useInvoices();
  const navigate = useNavigate();
  
  const [showError, setShowError] = useState<boolean>(!hasRequiredFormats());
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [isClientDialogOpen, setIsClientDialogOpen] = useState<boolean>(false);

  const handleGoToSettings = () => {
    navigate('/settings?tab=business');
  };

  const handleSelectClient = (clientId: string) => {
    setSelectedClientId(clientId);
    setIsClientDialogOpen(false);
  };

  const handleCreateInvoice = async (invoiceData: any) => {
    try {
      // Check if Invoice format is available specifically
      const invoiceFormat = getFormatByType("Invoice");
      if (!invoiceFormat) {
        toast("Configuration requise", {
          description: "Vous devez configurer la numérotation séquentielle pour les factures avant d'en créer une."
        });
        setShowError(true);
        return;
      }
      
      // Create the invoice
      await createInvoice(invoiceData);
      navigate('/invoices');
    } catch (error) {
      console.error("Error creating invoice:", error);
    }
  };

  const handleCancel = () => {
    navigate('/invoices');
  };

  // Find the selected client object
  const selectedClient = selectedClientId ? clients.find(c => c.id === selectedClientId) as Client : null;

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Nouvelle Facture</h1>
          <p className="text-muted-foreground">Créez une nouvelle facture</p>
        </div>
        
        {showError ? (
          <div className="rounded-lg border border-orange-200 bg-orange-100 p-6 mb-8">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-orange-500" />
              <h3 className="font-medium text-orange-900">Configuration de numérotation requise</h3>
            </div>
            <p className="mt-2 text-sm text-orange-800">
              Vous devez configurer le format de numérotation pour les factures avant de pouvoir en créer.
              {getFormatByType('Invoice') ? 
                ' Le format actuel est incomplet ou incorrect.' : 
                ' Aucun format de numérotation n\'est configuré pour les factures.'}
            </p>
            <Button onClick={handleGoToSettings} className="mt-4" variant="outline">
              Configurer la numérotation
            </Button>
          </div>
        ) : !selectedClient ? (
          <Dialog open={true} onOpenChange={setIsClientDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Sélectionnez un client</DialogTitle>
                <DialogDescription>
                  Sélectionnez le client pour lequel vous souhaitez créer une facture
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                {clients.map((client) => (
                  <div
                    key={client.id}
                    className="flex items-center justify-between p-4 border rounded-md hover:bg-gray-50 cursor-pointer"
                    onClick={() => handleSelectClient(client.id)}
                  >
                    <div>
                      <h3 className="font-medium">{client.name}</h3>
                      <p className="text-sm text-gray-500">{client.email}</p>
                    </div>
                    <Button variant="ghost">Sélectionner</Button>
                  </div>
                ))}
              </div>
            </DialogContent>
          </Dialog>
        ) : (
          <InvoiceForm
            client={selectedClient}
            onSubmit={handleCreateInvoice}
            onCancel={handleCancel}
          />
        )}
      </div>
    </DashboardLayout>
  );
};

export default NewInvoice;
