import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useInvoices } from '@/hooks/useInvoices';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PlusCircle, Search, MoreHorizontal, FileEdit, Trash2, Archive, Eye } from 'lucide-react';
import { format } from 'date-fns';
import { Invoice } from '@/types/shared';
import ErrorBoundary from '@/components/ErrorBoundary';

const InvoicesPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const { 
    invoicesQuery, 
    deleteInvoice, 
    archiveInvoice,
    isDeleting, 
    isArchiving 
  } = useInvoices();
  
  const { data: invoices, isLoading, error, isError } = invoicesQuery;
  
  // Filter invoices based on search term
  const filteredInvoices = invoices?.filter(invoice => 
    invoice.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (invoice.client?.name?.toLowerCase().includes(searchTerm.toLowerCase()))
  ) || [];
  
  // Sort invoices by date (newest first)
  const sortedInvoices = [...filteredInvoices].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  
  const handleDelete = (id: string) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette facture ?')) {
      deleteInvoice(id);
    }
  };
  
  const handleArchive = (id: string) => {
    if (window.confirm('Êtes-vous sûr de vouloir archiver cette facture ?')) {
      archiveInvoice(id);
    }
  };
  
  if (isError) {
    return (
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
    );
  }
  
  return (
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
        
        <div className="flex items-center mb-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Rechercher..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="ml-auto flex items-center gap-2">
            {isLoading ? (
              <span className="text-sm text-muted-foreground">Chargement...</span>
            ) : (
              <span className="text-sm text-muted-foreground">
                {sortedInvoices.length} facture{sortedInvoices.length !== 1 ? 's' : ''}
              </span>
            )}
            
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => invoicesQuery.refetch()}
              disabled={invoicesQuery.isRefetching}
            >
              Actualiser
            </Button>
          </div>
        </div>
        
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>N° Facture</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Échéance</TableHead>
                  <TableHead>Total TTC</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="w-[80px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center h-24">
                      Chargement des factures...
                    </TableCell>
                  </TableRow>
                ) : sortedInvoices.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center h-24">
                      {searchTerm ? 'Aucune facture ne correspond à votre recherche' : 'Aucune facture trouvée'}
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedInvoices.map((invoice) => (
                    <InvoiceRow 
                      key={invoice.id} 
                      invoice={invoice} 
                      onDelete={handleDelete}
                      onArchive={handleArchive}
                      isDeleting={isDeleting}
                      isArchiving={isArchiving}
                    />
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
          <CardFooter className="flex justify-between py-4">
            <div className="text-sm text-muted-foreground">
              Dernière mise à jour : {invoicesQuery.dataUpdatedAt ? (
                format(new Date(invoicesQuery.dataUpdatedAt), 'dd/MM/yyyy HH:mm:ss')
              ) : '-'}
            </div>
            {invoicesQuery.isRefetching && (
              <div className="text-sm text-muted-foreground">
                Actualisation...
              </div>
            )}
          </CardFooter>
        </Card>
      </div>
    </ErrorBoundary>
  );
};

interface InvoiceRowProps {
  invoice: Invoice;
  onDelete: (id: string) => void;
  onArchive: (id: string) => void;
  isDeleting: boolean;
  isArchiving: boolean;
}

const InvoiceRow: React.FC<InvoiceRowProps> = ({ 
  invoice, 
  onDelete, 
  onArchive,
  isDeleting,
  isArchiving
}) => {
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
    <TableRow key={invoice.id}>
      <TableCell className="font-medium">{invoice.number}</TableCell>
      <TableCell>{invoice.client?.name || '-'}</TableCell>
      <TableCell>{format(new Date(invoice.date), 'dd/MM/yyyy')}</TableCell>
      <TableCell>{invoice.dueDate ? format(new Date(invoice.dueDate), 'dd/MM/yyyy') : '-'}</TableCell>
      <TableCell>{invoice.totalTTC?.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }) || '-'}</TableCell>
      <TableCell>
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(invoice.status)}`}>
          {getStatusText(invoice.status)}
        </span>
      </TableCell>
      <TableCell>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <span className="sr-only">Ouvrir le menu</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to={`/invoices/${invoice.id}`}>
                <Eye className="mr-2 h-4 w-4" />
                Voir
              </Link>
            </DropdownMenuItem>
            {invoice.status !== 'archived' && (
              <>
                <DropdownMenuItem asChild>
                  <Link to={`/invoices/${invoice.id}/edit`}>
                    <FileEdit className="mr-2 h-4 w-4" />
                    Modifier
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => onArchive(invoice.id)}
                  disabled={isArchiving}
                >
                  <Archive className="mr-2 h-4 w-4" />
                  Archiver
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => onDelete(invoice.id)}
                  disabled={isDeleting}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Supprimer
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
};

export default InvoicesPage;
