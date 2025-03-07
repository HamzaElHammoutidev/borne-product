import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Download, Eye, Archive, FileText, Printer, CheckCircle, Trash2 } from 'lucide-react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { pdf } from '@react-pdf/renderer';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import DocumentStatusBadge from '@/components/DocumentStatusBadge';
import { useInvoice, Invoice } from '@/context/InvoiceContext';
import { useClient } from '@/context/ClientContext';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import InvoiceForm from '@/components/InvoiceForm';
import InvoicePDF from '@/components/pdf/InvoicePDF';
import { toast } from 'sonner';
import QuoteCreationDialog from '@/components/QuoteCreationDialog';
import { useEnterprise } from '@/context/EnterpriseContext';
import { DataTable, Column, Action, BulkAction } from '@/components/ui/data-table';

const Invoices = () => {
  const navigate = useNavigate();
  const { invoices, archiveInvoice, updateInvoice } = useInvoice();
  const { clients } = useClient();
  const { enterprise } = useEnterprise();
  const [isNewInvoiceDialogOpen, setIsNewInvoiceDialogOpen] = useState(false);
  const [selectedInvoices, setSelectedInvoices] = useState<Invoice[]>([]);
  const [isGeneratingPdfs, setIsGeneratingPdfs] = useState(false);

  const filteredInvoices = invoices.filter(invoice => {
    // Don't show archived invoices in the main list
    if (invoice.archived) return false;
    return true;
  });

  const handleViewInvoice = (id: string) => {
    navigate(`/invoices/${id}`);
  };

  const handleArchiveInvoice = async (invoice: Invoice) => {
    try {
      await archiveInvoice(invoice.id);
      toast.success(`Facture ${invoice.number} archivée`);
    } catch (error) {
      console.error('Error archiving invoice:', error);
      toast.error("Erreur lors de l'archivage de la facture");
    }
  };

  const handleMarkAsPaid = async (invoices: Invoice[]) => {
    try {
      for (const invoice of invoices) {
        if (invoice.status !== 'paid') {
          await updateInvoice(invoice.id, {
            status: 'paid',
            paymentDate: new Date().toISOString().slice(0, 10)
          });
        }
      }
      toast.success(`${invoices.length} facture(s) marquée(s) comme payée(s)`);
    } catch (error) {
      console.error('Error marking invoices as paid:', error);
      toast.error("Erreur lors du marquage des factures comme payées");
    }
  };

  const handleDownloadPdfs = async (invoices: Invoice[]) => {
    if (invoices.length === 0) return;
    
    setIsGeneratingPdfs(true);
    
    try {
      const zip = new JSZip();
      
      // Generate PDFs for all selected invoices
      for (const invoice of invoices) {
        const client = clients.find(c => c.id === invoice.clientId);
        if (!client) continue;
        
        const pdfDoc = <InvoicePDF invoice={invoice} client={client} enterprise={enterprise} />;
        const pdfBlob = await pdf(pdfDoc).toBlob();
        
        zip.file(`Facture_${invoice.number}.pdf`, pdfBlob);
      }
      
      // Generate and download the zip file
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      saveAs(zipBlob, 'Factures.zip');
      
      toast.success(`${invoices.length} facture(s) téléchargée(s)`);
    } catch (error) {
      console.error('Error generating PDFs:', error);
      toast.error("Erreur lors de la génération des PDFs");
    } finally {
      setIsGeneratingPdfs(false);
    }
  };

  // Define columns for the DataTable
  const columns: Column<Invoice>[] = [
    {
      header: 'N°',
      accessorKey: 'number',
      sortable: true,
    },
    {
      header: 'Date',
      accessorKey: 'date',
      cell: (row) => new Date(row.date).toLocaleDateString('fr-FR'),
      sortable: true,
    },
    {
      header: 'Client',
      accessorKey: 'clientId',
      cell: (row) => {
        const client = clients.find(c => c.id === row.clientId);
        return client ? client.name : 'Client inconnu';
      },
      sortable: true,
    },
    {
      header: 'Statut',
      accessorKey: 'status',
      cell: (row) => <DocumentStatusBadge type="invoice" status={row.status} />,
      sortable: true,
    },
    {
      header: 'Montant HT',
      accessorKey: 'totalHT',
      cell: (row) => new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(row.totalHT),
      sortable: true,
    },
    {
      header: 'Montant TTC',
      accessorKey: 'totalTTC',
      cell: (row) => new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(row.totalTTC),
      sortable: true,
    },
  ];

  // Define actions for the DataTable
  const actions: Action<Invoice>[] = [
    {
      label: 'Voir',
      onClick: (invoice) => handleViewInvoice(invoice.id),
      icon: <Eye className="h-4 w-4" />,
    },
    {
      label: 'Archiver',
      onClick: handleArchiveInvoice,
      icon: <Archive className="h-4 w-4" />,
    },
  ];

  // Define bulk actions for the DataTable
  const bulkActions: BulkAction<Invoice>[] = [
    {
      label: 'Marquer comme payées',
      onClick: handleMarkAsPaid,
      icon: <CheckCircle className="h-4 w-4" />,
      isVisible: (invoices) => invoices.some(invoice => invoice.status !== 'paid'),
    },
    {
      label: 'Télécharger PDFs',
      onClick: handleDownloadPdfs,
      icon: <Download className="h-4 w-4" />,
    },
  ];

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Factures</h1>
          <div className="flex space-x-2">
            <Button onClick={() => setIsNewInvoiceDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Nouvelle Facture
            </Button>
          </div>
        </div>
        
        <div className="bg-card rounded-lg shadow-sm p-4">
          <DataTable
            data={filteredInvoices}
            columns={columns}
            actions={actions}
            bulkActions={bulkActions}
            isLoading={isGeneratingPdfs}
            searchable={true}
            searchPlaceholder="Rechercher par client ou numéro de facture..."
            pagination={true}
            pageSize={10}
            keyExtractor={(row) => row.id}
            selectable={true}
            onSelectionChange={setSelectedInvoices}
            onRowClick={(invoice) => handleViewInvoice(invoice.id)}
          />
        </div>
      </div>

      <Dialog open={isNewInvoiceDialogOpen} onOpenChange={setIsNewInvoiceDialogOpen}>
        <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nouvelle Facture</DialogTitle>
            <DialogDescription>
              Créez une nouvelle facture en remplissant le formulaire ci-dessous.
            </DialogDescription>
          </DialogHeader>
          <InvoiceForm isDialogMode={true} onComplete={() => setIsNewInvoiceDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Invoices;
