import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Download, Eye, Archive, FileText, CheckCircle, Trash2, Edit } from 'lucide-react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { pdf } from '@react-pdf/renderer';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import DocumentStatusBadge from '@/components/DocumentStatusBadge';
import { useQuote, Quote } from '@/context/QuoteContext';
import { useInvoice } from '@/context/InvoiceContext';
import { useClients } from '@/context/ClientContext';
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
import { useTranslation } from '@/context/TranslationContext';

const Quotes = () => {
  const navigate = useNavigate();
  const { quotes, archiveQuote, updateQuote } = useQuote();
  const { addInvoice, createInvoiceFromQuote } = useInvoice();
  const { clients } = useClients();
  const { enterprise } = useEnterprise();
  const { t, language } = useTranslation();
  const [selectedQuotes, setSelectedQuotes] = useState<Quote[]>([]);
  const [isGeneratingPdfs, setIsGeneratingPdfs] = useState(false);
  const [showCreateInvoiceDialog, setShowCreateInvoiceDialog] = useState(false);
  const [selectedQuoteForInvoice, setSelectedQuoteForInvoice] = useState<string | null>(null);
  const [invoiceDueDate, setInvoiceDueDate] = useState('');

  const filteredQuotes = quotes.filter(quote => {
    // Don't show archived quotes in the main list
    if (quote.archived) return false;
    
    // We don't need to filter by enterprise here because the quotes are already
    // filtered by enterprise at the service/server level
    return true;
  });

  const handleViewQuote = (id: string) => {
    navigate(`/quotes/${id}`);
  };

  const handleArchiveQuote = async (quote: Quote) => {
    try {
      await archiveQuote(quote.id);
      toast.success(t('quotes.archiveSuccess', { number: quote.number }));
    } catch (error) {
      console.error('Error archiving quote:', error);
      toast.error(t('quotes.archiveError'));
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
      // Use the context method to create an invoice from a quote
      const invoiceData = await createInvoiceFromQuote(selectedQuoteForInvoice, invoiceDueDate);
      const invoiceId = await addInvoice(invoiceData);
      
      setShowCreateInvoiceDialog(false);
      setSelectedQuoteForInvoice(null);
      setInvoiceDueDate('');
      
      toast.success(t('quotes.invoiceCreated'));
      navigate(`/invoices/${invoiceId}`);
    } catch (error) {
      console.error('Error creating invoice:', error);
      toast.error(t('quotes.invoiceCreationError'));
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
        
        zip.file(`${t('quotes.quoteFileName')}_${quote.number}.pdf`, pdfBlob);
      }
      
      // Generate and download the zip file
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      saveAs(zipBlob, `${t('quotes.quotesZipFileName')}.zip`);
      
      toast.success(t('quotes.downloadSuccess', { count: quotes.length }));
    } catch (error) {
      console.error('Error generating PDFs:', error);
      toast.error(t('quotes.downloadError'));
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
      toast.success(t('quotes.markAsAcceptedSuccess', { count: quotes.length }));
    } catch (error) {
      console.error('Error marking quotes as accepted:', error);
      toast.error(t('quotes.markAsAcceptedError'));
    }
  };

  // Define columns for the DataTable
  const columns: Column<Quote>[] = [
    {
      header: t('quotes.number'),
      accessorKey: 'number',
      sortable: true,
    },
    {
      header: t('common.date'),
      accessorKey: 'date',
      cell: (row) => new Date(row.date).toLocaleDateString(language === 'fr' ? 'fr-FR' : language === 'ar' ? 'ar-MA' : 'en-US'),
      sortable: true,
    },
    {
      header: t('quotes.client'),
      accessorKey: 'clientId',
      cell: (row) => {
        const client = clients.find(c => c.id === row.clientId);
        return client ? client.name : t('quotes.unknownClient');
      },
      sortable: true,
    },
    {
      header: t('common.status'),
      accessorKey: 'status',
      cell: (row) => <DocumentStatusBadge type="quote" status={row.status} />,
      sortable: true,
    },
    {
      header: t('quotes.totalHT'),
      accessorKey: 'totalHT',
      cell: (row) => {
        // Handle both naming conventions (totalHT or subtotal)
        const amount = row.totalHT !== undefined ? row.totalHT : 
                       row.subtotal !== undefined ? row.subtotal : 0;
        return new Intl.NumberFormat(
          language === 'fr' ? 'fr-MA' : language === 'ar' ? 'ar-MA' : 'en-US', 
          { style: 'currency', currency: 'MAD' }
        ).format(amount);
      },
      sortable: true,
    },
    {
      header: t('quotes.totalTTC'),
      accessorKey: 'totalTTC',
      cell: (row) => {
        // Handle both naming conventions (totalTTC or total)
        const amount = row.totalTTC !== undefined ? row.totalTTC : 
                       row.total !== undefined ? row.total : 0;
        return new Intl.NumberFormat(
          language === 'fr' ? 'fr-MA' : language === 'ar' ? 'ar-MA' : 'en-US', 
          { style: 'currency', currency: 'MAD' }
        ).format(amount);
      },
      sortable: true,
    },
  ];

  // Define actions for the DataTable
  const actions: Action<Quote>[] = [
    {
      label: t('common.view'),
      onClick: (quote) => handleViewQuote(quote.id),
      icon: <Eye className="h-4 w-4" />,
    },
    {
      label: t('common.edit'),
      onClick: (quote) => navigate(`/quotes/${quote.id}/edit`),
      icon: <Edit className="h-4 w-4" />,
    },
    {
      label: t('quotes.createInvoice'),
      onClick: (quote) => handleCreateInvoice(quote.id),
      icon: <FileText className="h-4 w-4" />,
    },
    {
      label: t('quotes.archive'),
      onClick: handleArchiveQuote,
      icon: <Archive className="h-4 w-4" />,
    },
  ];

  // Define bulk actions for the DataTable
  const bulkActions: BulkAction<Quote>[] = [
    {
      label: t('quotes.markAsAccepted'),
      onClick: handleMarkAsAccepted,
      icon: <CheckCircle className="h-4 w-4" />,
      isVisible: (quotes) => quotes.some(quote => quote.status !== 'accepted'),
    },
    {
      label: t('quotes.downloadPdf'),
      onClick: handleDownloadPdfs,
      icon: <Download className="h-4 w-4" />,
    },
  ];

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">{t('common.quotes')}</h1>
          <div className="flex space-x-2">
            <QuoteCreationDialog 
              trigger={
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  {t('quotes.newQuote')}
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
            searchPlaceholder={t('quotes.searchPlaceholder')}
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
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{t('quotes.createInvoiceFromQuote')}</DialogTitle>
            <DialogDescription>
              {t('quotes.createInvoiceDescription')}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="dueDate" className="text-right">
                {t('invoices.dueDate')}
              </Label>
              <Input
                id="dueDate"
                type="date"
                value={invoiceDueDate}
                onChange={(e) => setInvoiceDueDate(e.target.value)}
                className="col-span-3"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowCreateInvoiceDialog(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="button" onClick={handleCreateInvoiceConfirm}>
              {t('quotes.createInvoice')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Quotes;
