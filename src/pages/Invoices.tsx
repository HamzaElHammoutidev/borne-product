import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useInvoices } from '@/hooks/useInvoices';
import { Button } from '@/components/ui/button';
import DashboardLayout from '@/components/DashboardLayout';
import { 
  Card,
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { PlusCircle, Eye, FileEdit, Trash2, Archive, Download, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import { Invoice } from '@/types/shared';
import ErrorBoundary from '@/components/ErrorBoundary';
import { DataTable, Column, Action, BulkAction } from '@/components/ui/data-table';
import { useTranslation } from '@/context/TranslationContext';
import { toast } from 'sonner';

const InvoicesPage: React.FC = () => {
  const navigate = useNavigate();
  const { t, language } = useTranslation();
  const [selectedInvoices, setSelectedInvoices] = useState<Invoice[]>([]);
  const { 
    invoicesQuery, 
    deleteInvoice, 
    archiveInvoice,
    updateInvoice,
    isDeleting, 
    isArchiving 
  } = useInvoices();
  
  const { data: invoices, isLoading, error, isError } = invoicesQuery;
  
  const handleDelete = (invoice: Invoice) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette facture ?')) {
      deleteInvoice(invoice.id);
    }
  };
  
  const handleArchive = (invoice: Invoice) => {
    if (window.confirm('Êtes-vous sûr de vouloir archiver cette facture ?')) {
      archiveInvoice(invoice.id);
    }
  };

  const handleViewInvoice = (id: string) => {
    navigate(`/invoices/${id}`);
  };

  // Bulk actions handlers
  const handleMarkAsPaid = async (invoices: Invoice[]) => {
    try {
      // Update each invoice to mark as paid
      for (const invoice of invoices) {
        if (invoice.status !== 'paid') {
          await updateInvoice({ 
            id: invoice.id, 
            invoice: { ...invoice, status: 'paid' } 
          });
        }
      }
      toast.success(`${invoices.length} facture(s) marquée(s) comme payée(s)`);
    } catch (error) {
      console.error('Error marking invoices as paid:', error);
      toast.error('Erreur lors du marquage des factures comme payées');
    }
  };

  const handleBulkArchive = async (invoices: Invoice[]) => {
    if (window.confirm(`Êtes-vous sûr de vouloir archiver ${invoices.length} facture(s) ?`)) {
      try {
        // Archive each selected invoice
        for (const invoice of invoices) {
          if (invoice.status !== 'archived') {
            await archiveInvoice(invoice.id);
          }
        }
        toast.success(`${invoices.length} facture(s) archivée(s)`);
      } catch (error) {
        console.error('Error archiving invoices:', error);
        toast.error('Erreur lors de l\'archivage des factures');
      }
    }
  };

  const handleDownloadPdfs = async (invoices: Invoice[]) => {
    // This is a placeholder - you would implement PDF generation and download here
    toast.info(`Téléchargement de ${invoices.length} factures en PDF`);
    // Example implementation would include generating PDFs and downloading them
  };
  
  // Define the columns for the DataTable
  const columns: Column<Invoice>[] = [
    {
      header: 'N° Facture',
      accessorKey: 'number',
      sortable: true,
    },
    {
      header: 'Client',
      accessorKey: 'client',
      cell: (row) => row.client?.name || '-',
      sortable: true,
    },
    {
      header: 'Date',
      accessorKey: 'date',
      cell: (row) => format(new Date(row.date), 'dd/MM/yyyy'),
      sortable: true,
    },
    {
      header: 'Échéance',
      accessorKey: 'dueDate',
      cell: (row) => row.dueDate ? format(new Date(row.dueDate), 'dd/MM/yyyy') : '-',
      sortable: true,
    },
    {
      header: 'Total TTC',
      accessorKey: 'totalTTC',
      cell: (row) => row.totalTTC?.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }) || '-',
      sortable: true,
    },
    {
      header: 'Statut',
      accessorKey: 'status',
      cell: (row) => {
        const getStatusColor = (status: string) => {
          switch (status) {
            case 'paid':
              return 'bg-green-100 text-green-800';
            case 'sent':
              return 'bg-blue-100 text-blue-800';
            case 'overdue':
              return 'bg-red-100 text-red-800';
            case 'draft':
              return 'bg-gray-100 text-gray-800';
            case 'archived':
              return 'bg-purple-100 text-purple-800';
            default:
              return 'bg-gray-100 text-gray-800';
          }
        };
        
        const getStatusText = (status: string) => {
          switch (status) {
            case 'paid':
              return 'Payée';
            case 'sent':
              return 'Envoyée';
            case 'overdue':
              return 'En retard';
            case 'draft':
              return 'Brouillon';
            case 'archived':
              return 'Archivée';
            default:
              return status;
          }
        };

        return (
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(row.status)}`}>
            {getStatusText(row.status)}
          </span>
        );
      },
      sortable: true,
    },
  ];

  // Define the actions for the DataTable
  const actions: Action<Invoice>[] = [
    {
      label: 'Voir',
      onClick: (invoice) => handleViewInvoice(invoice.id),
      icon: <Eye className="h-4 w-4" />,
    },
    {
      label: 'Modifier',
      onClick: (invoice) => navigate(`/invoices/${invoice.id}/edit`),
      icon: <FileEdit className="h-4 w-4" />,
      isVisible: (invoice) => invoice.status !== 'archived',
    },
    {
      label: 'Archiver',
      onClick: handleArchive,
      icon: <Archive className="h-4 w-4" />,
      isVisible: (invoice) => invoice.status !== 'archived',
    },
    {
      label: 'Supprimer',
      onClick: handleDelete,
      icon: <Trash2 className="h-4 w-4" />,
      isVisible: (invoice) => invoice.status !== 'archived',
    },
  ];

  // Define bulk actions
  const bulkActions: BulkAction<Invoice>[] = [
    {
      label: 'Marquer comme payée',
      onClick: handleMarkAsPaid,
      icon: <CheckCircle className="h-4 w-4" />,
      isVisible: (invoices) => invoices.some(invoice => invoice.status !== 'paid'),
    },
    {
      label: 'Archiver',
      onClick: handleBulkArchive,
      icon: <Archive className="h-4 w-4" />,
      isVisible: (invoices) => invoices.some(invoice => invoice.status !== 'archived'),
    },
    {
      label: 'Télécharger PDF',
      onClick: handleDownloadPdfs,
      icon: <Download className="h-4 w-4" />,
    },
  ];
  
  if (isError) {
    return (
      <DashboardLayout>
        <Card>
          <CardHeader>
            <CardTitle>Erreur</CardTitle>
            <CardDescription>Une erreur est survenue lors du chargement des factures</CardDescription>
          </CardHeader>
          <CardContent>
            {error instanceof Error ? error.message : 'Erreur inconnue'}
          </CardContent>
          <CardFooter>
            <Button 
              onClick={() => invoicesQuery.refetch()}
              variant="outline"
            >
              Réessayer
            </Button>
          </CardFooter>
        </Card>
      </DashboardLayout>
    );
  }
  
  return (
    <DashboardLayout>
      <ErrorBoundary>
        <div className="container mx-auto py-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Factures</h1>
              <p className="text-muted-foreground">Gérez vos factures</p>
            </div>
            <Button asChild>
              <Link to="/invoices/new">
                <PlusCircle className="mr-2 h-4 w-4" />
                Nouvelle Facture
              </Link>
            </Button>
          </div>
          
          <div className="bg-card rounded-lg shadow-sm p-4">
            <DataTable
              data={invoices || []}
              columns={columns}
              actions={actions}
              bulkActions={bulkActions}
              isLoading={isLoading}
              searchable={true}
              searchPlaceholder="Rechercher une facture..."
              pagination={true}
              pageSize={10}
              keyExtractor={(row) => row.id}
              onRowClick={(invoice) => handleViewInvoice(invoice.id)}
              selectable={true}
              onSelectionChange={setSelectedInvoices}
            />
          </div>
          
          <div className="mt-4 text-sm text-muted-foreground">
            Dernière mise à jour : {invoicesQuery.dataUpdatedAt ? (
              format(new Date(invoicesQuery.dataUpdatedAt), 'dd/MM/yyyy HH:mm:ss')
            ) : '-'}
            {invoicesQuery.isRefetching && (
              <span className="ml-2">Actualisation...</span>
            )}
          </div>
        </div>
      </ErrorBoundary>
    </DashboardLayout>
  );
};

export default InvoicesPage;
