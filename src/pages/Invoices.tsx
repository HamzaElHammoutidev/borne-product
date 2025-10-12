import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, Filter, Search } from 'lucide-react';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import DocumentTable from '@/components/DocumentTable';

const Invoices = () => {
  const navigate = useNavigate();
  
  // Static invoice data - no API calls
  const staticInvoices = [
    {
      id: '1',
      number: '2024-FACT-00001',
      date: '2024-01-15',
      dueDate: '2024-02-15',
      clientId: 'client1',
      items: [
        { id: '1', description: 'Service de développement', quantity: 1, unitPrice: 1500 }
      ],
      notes: 'Facture pour services de développement',
      description: 'Développement d\'application web',
      status: 'draft' as const,
      totalHT: 1500,
      totalTTC: 1800,
      createdAt: new Date('2024-01-15'),
      vatRate: 20
    },
    {
      id: '2',
      number: '2024-FACT-00002',
      date: '2024-01-20',
      dueDate: '2024-02-20',
      clientId: 'client2',
      items: [
        { id: '2', description: 'Consultation', quantity: 2, unitPrice: 500 }
      ],
      notes: 'Facture pour consultation',
      description: 'Consultation technique',
      status: 'sent' as const,
      totalHT: 1000,
      totalTTC: 1200,
      createdAt: new Date('2024-01-20'),
      vatRate: 20
    }
  ];
  
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'amount'>('newest');
  const [invoiceToDelete, setInvoiceToDelete] = useState<string | null>(null);

  // Filter and sort invoices using static data
  const filteredInvoices = staticInvoices.filter(invoice => {
    // Filter by search query (invoice number)
    const matchesSearch = invoice.number.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Filter by status
    const matchesStatus = !statusFilter || invoice.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  }).sort((a, b) => {
    // Sort by selected order
    switch (sortOrder) {
      case 'newest':
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      case 'oldest':
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      case 'amount':
        return b.totalTTC - a.totalTTC;
      default:
        return 0;
    }
  });

  const handleViewInvoice = (id: string) => {
    navigate(`/view-invoice/${id}`);
  };

  const handleDeleteInvoice = async () => {
    if (invoiceToDelete) {
      // Static delete - just close the dialog
      // In a real implementation, this would remove the invoice from the list
      console.log('Delete invoice:', invoiceToDelete);
      setInvoiceToDelete(null);
    }
  };

  const confirmDelete = (id: string) => {
    setInvoiceToDelete(id);
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Factures</h1>
            <p className="text-muted-foreground">Gérez vos factures et le suivi des paiements</p>
          </div>
          <Button onClick={() => navigate('/invoices/new')}>
            <PlusCircle className="mr-2 h-4 w-4" />
            Nouvelle Facture
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Liste des Factures</CardTitle>
            <CardDescription>
              {filteredInvoices.length} factures au total
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col space-y-4">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Rechercher une facture..."
                    className="pl-8"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Select
                  value={statusFilter || "all"}
                  onValueChange={(value) => setStatusFilter(value === "all" ? null : value)}
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Tous les statuts" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les statuts</SelectItem>
                    <SelectItem value="draft">Brouillon</SelectItem>
                    <SelectItem value="sent">Envoyée</SelectItem>
                    <SelectItem value="paid">Payée</SelectItem>
                    <SelectItem value="overdue">En retard</SelectItem>
                    <SelectItem value="cancelled">Annulée</SelectItem>
                  </SelectContent>
                </Select>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="w-[160px]">
                      <Filter className="mr-2 h-4 w-4" />
                      Trier par
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56">
                    <DropdownMenuLabel>Trier par</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuRadioGroup value={sortOrder} onValueChange={(value) => setSortOrder(value as any)}>
                      <DropdownMenuRadioItem value="newest">Plus récentes</DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="oldest">Plus anciennes</DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="amount">Montant</DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <DocumentTable
                documents={filteredInvoices}
                type="invoice"
                onDelete={confirmDelete}
                onView={handleViewInvoice}
                emptyMessage="Aucune facture trouvée"
              />
            </div>
          </CardContent>
        </Card>

        <AlertDialog open={!!invoiceToDelete} onOpenChange={(open) => !open && setInvoiceToDelete(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmation de suppression</AlertDialogTitle>
              <AlertDialogDescription>
                Êtes-vous sûr de vouloir supprimer cette facture ? Cette action est irréversible.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteInvoice} className="bg-destructive text-destructive-foreground">
                Supprimer
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
};

export default Invoices;
