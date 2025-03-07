import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Download, Eye, Archive, FileText, CheckCircle, Trash2 } from 'lucide-react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { pdf } from '@react-pdf/renderer';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import DocumentStatusBadge from '@/components/DocumentStatusBadge';
import { useQuote, Quote } from '@/context/QuoteContext';
import { useInvoice } from '@/context/InvoiceContext';
import { useClient } from '@/context/ClientContext';
import QuotePDF from '@/components/pdf/QuotePDF';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import QuoteCreationDialog from '@/components/QuoteCreationDialog';
import { useEnterprise } from '@/context/EnterpriseContext';
import { DataTable, Column, Action, BulkAction } from '@/components/ui/data-table';

const Quotes = () => {
  const navigate = useNavigate();
  const { quotes, archiveQuote, updateQuote } = useQuote();
  const { createInvoiceFromQuote, addInvoice } = useInvoice();
  const { clients } = useClient();
  const { enterprise } = useEnterprise();
  const [selectedQuotes, setSelectedQuotes] = useState<Quote[]>([]);
  const [isGeneratingPdfs, setIsGeneratingPdfs] = useState(false);
  const [showCreateInvoiceDialog, setShowCreateInvoiceDialog] = useState(false);
  const [selectedQuoteForInvoice, setSelectedQuoteForInvoice] = useState<string | null>(null);
  const [invoiceDueDate, setInvoiceDueDate] = useState('');

  const filteredQuotes = quotes.filter(quote => {
    // Don't show archived quotes in the main list
    if (quote.archived) return false;
    return true;
  });

  const handleViewQuote = (id: string) => {
    navigate(`/quotes/${id}`);
  };

  const handleArchiveQuote = async (quote: Quote) => {
    try {
      await archiveQuote(quote.id);
      toast.success(`Devis ${quote.number} archivé`);
    } catch (error) {
      console.error('Error archiving quote:', error);
      toast.error("Erreur lors de l'archivage du devis");
    }
  };

  const handleCreateInvoice = (quoteId: string) => {
    setSelectedQuoteForInvoice(quoteId);
    
    // Set default due date to 30 days from now
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 30);
    setInvoiceDueDate(dueDate.toISOString().slice(0, 10));
    
    setShowCreateInvoiceDialog(true);
  };

  const handleCreateInvoiceConfirm = async () => {
    if (!selectedQuoteForInvoice || !invoiceDueDate) return;
    
    try {
      const invoiceData = await createInvoiceFromQuote(selectedQuoteForInvoice, invoiceDueDate);
      const invoiceId = await addInvoice(invoiceData);
      
      setShowCreateInvoiceDialog(false);
      setSelectedQuoteForInvoice(null);
      setInvoiceDueDate('');
      
      toast.success("Facture créée avec succès");
      navigate(`/invoices/${invoiceId}`);
    } catch (error) {
      console.error('Error creating invoice:', error);
      toast.error("Erreur lors de la création de la facture");
    }
  };

  const handleDownloadPdfs = async (quotes: Quote[]) => {
    if (quotes.length === 0) return;
    
    setIsGeneratingPdfs(true);
    
    try {
      const zip = new JSZip();
      
      // Generate PDFs for all selected quotes
      for (const quote of quotes) {
        const client = clients.find(c => c.id === quote.clientId);
        if (!client) continue;
        
        const pdfDoc = <QuotePDF quote={quote} client={client} enterprise={enterprise} />;
        const pdfBlob = await pdf(pdfDoc).toBlob();
        
        zip.file(`Devis_${quote.number}.pdf`, pdfBlob);
      }
      
      // Generate and download the zip file
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      saveAs(zipBlob, 'Devis.zip');
      
      toast.success(`${quotes.length} devis téléchargé(s)`);
    } catch (error) {
      console.error('Error generating PDFs:', error);
      toast.error("Erreur lors de la génération des PDFs");
    } finally {
      setIsGeneratingPdfs(false);
    }
  };

  const handleMarkAsAccepted = async (quotes: Quote[]) => {
    try {
      for (const quote of quotes) {
        if (quote.status !== 'accepted') {
          await updateQuote(quote.id, { status: 'accepted' });
        }
      }
      toast.success(`${quotes.length} devis marqué(s) comme accepté(s)`);
    } catch (error) {
      console.error('Error marking quotes as accepted:', error);
      toast.error("Erreur lors du marquage des devis comme acceptés");
    }
  };

  // Define columns for the DataTable
  const columns: Column<Quote>[] = [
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
      cell: (row) => <DocumentStatusBadge type="quote" status={row.status} />,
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
  const actions: Action<Quote>[] = [
    {
      label: 'Voir',
      onClick: (quote) => handleViewQuote(quote.id),
      icon: <Eye className="h-4 w-4" />,
    },
    {
      label: 'Créer Facture',
      onClick: (quote) => handleCreateInvoice(quote.id),
      icon: <FileText className="h-4 w-4" />,
    },
    {
      label: 'Archiver',
      onClick: handleArchiveQuote,
      icon: <Archive className="h-4 w-4" />,
    },
  ];

  // Define bulk actions for the DataTable
  const bulkActions: BulkAction<Quote>[] = [
    {
      label: 'Marquer comme acceptés',
      onClick: handleMarkAsAccepted,
      icon: <CheckCircle className="h-4 w-4" />,
      isVisible: (quotes) => quotes.some(quote => quote.status !== 'accepted'),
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
          <h1 className="text-3xl font-bold">Devis</h1>
          <div className="flex space-x-2">
            <QuoteCreationDialog 
              trigger={
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Nouveau Devis
                </Button>
              }
            />
          </div>
        </div>
        
        <div className="bg-card rounded-lg shadow-sm p-4">
          <DataTable
            data={filteredQuotes}
            columns={columns}
            actions={actions}
            bulkActions={bulkActions}
            isLoading={isGeneratingPdfs}
            searchable={true}
            searchPlaceholder="Rechercher par client ou numéro de devis..."
            pagination={true}
            pageSize={10}
            keyExtractor={(row) => row.id}
            selectable={true}
            onSelectionChange={setSelectedQuotes}
            onRowClick={(quote) => handleViewQuote(quote.id)}
          />
        </div>
      </div>

      <Dialog open={showCreateInvoiceDialog} onOpenChange={setShowCreateInvoiceDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Créer une facture à partir du devis</DialogTitle>
            <DialogDescription>
              Veuillez spécifier la date d'échéance pour la facture.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="dueDate">Date d'échéance</Label>
              <Input
                id="dueDate"
                type="date"
                value={invoiceDueDate}
                onChange={(e) => setInvoiceDueDate(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateInvoiceDialog(false)}>
              Annuler
            </Button>
            <Button onClick={handleCreateInvoiceConfirm}>
              Créer la facture
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Quotes;
