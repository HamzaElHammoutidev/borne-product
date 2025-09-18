import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Download, Eye, Archive, FileText, CheckCircle, Trash2, Edit } from 'lucide-react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { pdf } from '@react-pdf/renderer';

import { Button } from '@/components/ui/button';
import DocumentStatusBadge from '@/components/DocumentStatusBadge';
import { useQuotes } from '@/context/QuoteProvider';
import { Quote } from '@/shared/types/shared';
import { useInvoice } from '@/context/InvoiceProvider';
import { useClients } from '@/context/ClientProvider';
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
import { Client } from '@/types/client';

const Quotes = () => {
  const navigate = useNavigate();
  const { quotes, deleteQuote, updateQuote, archiveQuote } = useQuotes();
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
    if (quote.archived) return false;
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
    
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 30);
    setInvoiceDueDate(dueDate.toISOString().slice(0, 10));
    
    setShowCreateInvoiceDialog(true);
  };

  const handleCreateInvoiceConfirm = async () => {
    if (!selectedQuoteForInvoice || !invoiceDueDate) {
      toast.error(t('quotes.missingInvoiceInfo'));
      return;
    }
    
    try {
      setIsGeneratingPdfs(true); // Reuse the loading state
      
      console.log(`Creating invoice from quote ${selectedQuoteForInvoice} with due date ${invoiceDueDate}`);
      
      // First, get the quote details to make sure we have them
      const quote = quotes.find(q => q.id === selectedQuoteForInvoice);
      
      if (!quote) {
        console.error(`Quote with ID ${selectedQuoteForInvoice} not found in quotes list`);
        toast.error(t('quotes.quoteNotFound'));
        return;
      }
      
      console.log("Quote data found:", quote);
      
      // Verify the quote has a clientId - this is critical
      if (!quote.clientId) {
        console.error("Quote is missing clientId, cannot create invoice");
        toast.error(t('quotes.quoteHasNoClient'));
        return;
      }
      
      // Check if we have a client for this quote
      const client = clients.find(c => c.id === quote.clientId);
      if (!client) {
        console.warn(`Client with ID ${quote.clientId} not found for quote ${quote.id}`);
        toast.warning(t('quotes.clientNotFound'));
        // Continue anyway, but warn the user
      } else {
        console.log("Client found:", client);
      }
      
      // Create the invoice from the quote
      console.log("Calling createInvoiceFromQuote");
      const invoiceData = await createInvoiceFromQuote(selectedQuoteForInvoice, invoiceDueDate);
      
      // Double check that the clientId is set
      if (!invoiceData.clientId) {
        console.warn("Invoice data missing clientId, setting it from quote");
        invoiceData.clientId = quote.clientId;
      }
      
      // Validate the invoice data
      console.log("Generated invoice data:", invoiceData);
      
      if (!invoiceData) {
        console.error("No invoice data generated");
        throw new Error(t('quotes.noInvoiceDataGenerated'));
      }
      
      if (!invoiceData.clientId) {
        console.error("Generated invoice is missing clientId");
        throw new Error(t('quotes.invoiceMissingClientId'));
      }
      
      if (!Array.isArray(invoiceData.items) || invoiceData.items.length === 0) {
        console.warn("Invoice has no items, adding a default item");
        // Add a default item if missing
        invoiceData.items = [{
          id: `item-${Date.now()}`,
          description: t('quotes.defaultItemDescription'),
          quantity: 1,
          unitPrice: quote.totalHT || 0,
          taxRate: 20
        }];
      }
      
      // Add the invoice to the system
      console.log("Calling addInvoice");
      const invoiceId = await addInvoice(invoiceData);
      
      console.log("Result from addInvoice:", invoiceId);
      
      if (!invoiceId) {
        console.error("No invoice ID returned from addInvoice");
        throw new Error(t('quotes.failedToCreateInvoice'));
      }
      
      // Reset the form
      setShowCreateInvoiceDialog(false);
      setSelectedQuoteForInvoice(null);
      setInvoiceDueDate('');
      
      // Show success message and navigate to the new invoice
      toast.success(t('quotes.invoiceCreated'));
      navigate(`/invoices/${invoiceId}`);
    } catch (error) {
      console.error('Error creating invoice:', error);
      toast.error(error instanceof Error ? error.message : t('quotes.invoiceCreationError'));
    } finally {
      setIsGeneratingPdfs(false);
    }
  };

  const handleDownloadPdfs = async (quotes: Quote[]) => {
    if (quotes.length === 0) return;
    
    setIsGeneratingPdfs(true);
    
    try {
      const zip = new JSZip();
      
      for (const quote of quotes) {
        const client = clients.find(c => c.id === quote.clientId) as Client;
        if (!client) continue;
        
        const pdfDoc = <QuotePDF quote={quote} client={client} enterprise={enterprise} />;
        const pdfBlob = await pdf(pdfDoc).toBlob();
        
        zip.file(`${t('quotes.quoteFileName')}_${quote.number}.pdf`, pdfBlob);
      }
      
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
    <>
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
    </>
  );
};

export default Quotes;
