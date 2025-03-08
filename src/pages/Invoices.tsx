
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Download, Eye, Archive, FileText, Printer, CheckCircle, Trash2, Edit, RefreshCw } from 'lucide-react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { pdf } from '@react-pdf/renderer';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import DocumentStatusBadge from '@/components/DocumentStatusBadge';
import { useInvoice, Invoice } from '@/context/InvoiceContext';
import { useClients } from '@/context/ClientContext';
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
import { useTranslation } from '@/context/TranslationContext';
import { Client } from '@/types/client';

const Invoices = () => {
  const navigate = useNavigate();
  const { invoices, archiveInvoice, updateInvoice, fetchInvoices, isLoading } = useInvoice();
  const { clients } = useClients();
  const { enterprise } = useEnterprise();
  const { t, language } = useTranslation();
  const [isNewInvoiceDialogOpen, setIsNewInvoiceDialogOpen] = useState(false);
  const [selectedInvoices, setSelectedInvoices] = useState<Invoice[]>([]);
  const [isGeneratingPdfs, setIsGeneratingPdfs] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Force refresh invoices on component mount
  useEffect(() => {
    handleRefreshInvoices();
  }, []);

  const filteredInvoices = invoices.filter(invoice => {
    // Don't show archived invoices in the main list
    if (invoice.archived) return false;
    
    // We don't need to filter by enterprise here because the invoices are already
    // filtered by enterprise at the service/server level
    return true;
  });

  // Function to force refresh invoices
  const handleRefreshInvoices = async () => {
    setIsRefreshing(true);
    try {
      await fetchInvoices();
      toast.success(t('invoices.refreshSuccess'));
    } catch (error) {
      console.error('Error refreshing invoices:', error);
      toast.error(t('invoices.refreshError'));
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleViewInvoice = (id: string) => {
    navigate(`/invoices/${id}`);
  };

  const handleArchiveInvoice = async (invoice: Invoice) => {
    try {
      await archiveInvoice(invoice.id);
      toast.success(t('invoices.archiveSuccess', { number: invoice.number }));
    } catch (error) {
      console.error('Error archiving invoice:', error);
      toast.error(t('invoices.archiveError'));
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
      toast.success(t('invoices.markAsPaidSuccess', { count: invoices.length }));
    } catch (error) {
      console.error('Error marking invoices as paid:', error);
      toast.error(t('invoices.markAsPaidError'));
    }
  };

  const handleDownloadPdfs = async (invoices: Invoice[]) => {
    if (invoices.length === 0) return;
    
    setIsGeneratingPdfs(true);
    
    try {
      const zip = new JSZip();
      
      // Generate PDFs for all selected invoices
      for (const invoice of invoices) {
        const client = clients.find(c => c.id === invoice.clientId) as Client;
        if (!client) continue;
        
        const pdfDoc = <InvoicePDF invoice={invoice} client={client} enterprise={enterprise} />;
        const pdfBlob = await pdf(pdfDoc).toBlob();
        
        zip.file(`${t('invoices.invoiceFileName')}_${invoice.number}.pdf`, pdfBlob);
      }
      
      // Generate and download the zip file
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      saveAs(zipBlob, `${t('invoices.invoicesZipFileName')}.zip`);
      
      toast.success(t('invoices.downloadSuccess', { count: invoices.length }));
    } catch (error) {
      console.error('Error generating PDFs:', error);
      toast.error(t('invoices.downloadError'));
    } finally {
      setIsGeneratingPdfs(false);
    }
  };

  // Define columns for the DataTable
  const columns: Column<Invoice>[] = [
    {
      header: t('invoices.number'),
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
      header: t('invoices.client'),
      accessorKey: 'clientId',
      cell: (row) => {
        const client = clients.find(c => c.id === row.clientId);
        return client ? client.name : t('invoices.unknownClient');
      },
      sortable: true,
    },
    {
      header: t('common.status'),
      accessorKey: 'status',
      cell: (row) => <DocumentStatusBadge type="invoice" status={row.status} />,
      sortable: true,
    },
    {
      header: t('invoices.totalHT'),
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
      header: t('invoices.totalTTC'),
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
  const actions: Action<Invoice>[] = [
    {
      label: t('common.view'),
      onClick: (invoice) => handleViewInvoice(invoice.id),
      icon: <Eye className="h-4 w-4" />,
    },
    {
      label: t('common.edit'),
      onClick: (invoice) => navigate(`/invoices/${invoice.id}/edit`),
      icon: <Edit className="h-4 w-4" />,
    },
    {
      label: t('invoices.archive'),
      onClick: handleArchiveInvoice,
      icon: <Archive className="h-4 w-4" />,
    },
  ];

  // Define bulk actions for the DataTable
  const bulkActions: BulkAction<Invoice>[] = [
    {
      label: t('invoices.markAsPaid'),
      onClick: handleMarkAsPaid,
      icon: <CheckCircle className="h-4 w-4" />,
      isVisible: (invoices) => invoices.some(invoice => invoice.status !== 'paid'),
    },
    {
      label: t('invoices.downloadPdf'),
      onClick: handleDownloadPdfs,
      icon: <Download className="h-4 w-4" />,
    },
  ];

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">{t('common.invoices')}</h1>
          <div className="flex space-x-2">
            <Button variant="outline" onClick={handleRefreshInvoices} disabled={isRefreshing || isLoading}>
              <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing || isLoading ? 'animate-spin' : ''}`} />
              {t('common.refresh')}
            </Button>
            <Button onClick={() => setIsNewInvoiceDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              {t('invoices.newInvoice')}
            </Button>
          </div>
        </div>
        
        <div className="bg-card rounded-lg shadow-sm p-4">
          <DataTable
            data={filteredInvoices}
            columns={columns}
            actions={actions}
            bulkActions={bulkActions}
            isLoading={isGeneratingPdfs || isRefreshing || isLoading}
            searchable={true}
            searchPlaceholder={t('invoices.searchPlaceholder')}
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
            <DialogTitle>{t('invoices.newInvoice')}</DialogTitle>
            <DialogDescription>
              {t('invoices.newInvoiceDescription')}
            </DialogDescription>
          </DialogHeader>
          <InvoiceForm isDialogMode={true} onComplete={() => setIsNewInvoiceDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Invoices;
