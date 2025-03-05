
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import DocumentTable from '@/components/DocumentTable';
import { useInvoice } from '@/context/InvoiceContext';
import { useClient } from '@/context/ClientContext';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import InvoiceForm from '@/components/InvoiceForm';
import { toast } from 'sonner';

const Invoices = () => {
  const navigate = useNavigate();
  const { invoices, archiveInvoice, createInvoice } = useInvoice();
  const { clients } = useClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [isNewInvoiceDialogOpen, setIsNewInvoiceDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredInvoices = invoices.filter(invoice => {
    // Don't show archived invoices in the main list
    if (invoice.archived) return false;
    
    const client = clients.find(c => c.id === invoice.clientId);
    const clientName = client ? client.name.toLowerCase() : '';
    const invoiceNumber = invoice.number.toLowerCase();
    const search = searchTerm.toLowerCase();
    
    return clientName.includes(search) || invoiceNumber.includes(search);
  });

  const handleViewInvoice = (id: string) => {
    navigate(`/invoices/${id}`);
  };

  const handleCreateInvoice = async (formData) => {
    try {
      setIsSubmitting(true);
      const newInvoice = await createInvoice(formData);
      toast("Facture créée", {
        description: "La facture a été créée avec succès.",
      });
      setIsNewInvoiceDialogOpen(false);
      navigate(`/invoices/${newInvoice.id}`);
    } catch (error) {
      console.error("Error creating invoice:", error);
      toast("Erreur", {
        description: "Une erreur est survenue lors de la création de la facture.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Factures</h1>
            <p className="text-muted-foreground">Gérez vos factures</p>
          </div>
          <Button onClick={() => setIsNewInvoiceDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Nouvelle facture
          </Button>
        </div>
        
        <div className="relative mb-6">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Rechercher par client ou numéro de facture..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="bg-white rounded-md border shadow-sm">
          <DocumentTable
            type="invoice"
            documents={filteredInvoices}
            onView={handleViewInvoice}
            onArchive={archiveInvoice}
          />
        </div>

        <Dialog open={isNewInvoiceDialogOpen} onOpenChange={setIsNewInvoiceDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Nouvelle Facture</DialogTitle>
              <DialogDescription>
                Créez une nouvelle facture en remplissant le formulaire ci-dessous.
              </DialogDescription>
            </DialogHeader>
            <InvoiceForm 
              onSubmit={handleCreateInvoice} 
              isLoading={isSubmitting}
              isEditing={false}
            />
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default Invoices;
