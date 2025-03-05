
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileText, 
  Receipt, 
  Users, 
  Hash,
  BarChart4,
  ArrowRight
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useClient } from '@/context/ClientContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import DashboardLayout from '@/components/DashboardLayout';
import { useNumbering } from '@/context/NumberingContext';
import { useQuote } from '@/context/QuoteContext';
import { useInvoice } from '@/context/InvoiceContext';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

const DashboardCard = ({ 
  title, 
  icon, 
  description, 
  count, 
  onClick,
  isLoading = false,
  filterOptions = null,
  onFilterChange = null,
  selectedFilter = null
}: { 
  title: string;
  icon: React.ReactNode;
  description: string;
  count: number;
  onClick: () => void;
  isLoading?: boolean;
  filterOptions?: { value: string; label: string }[] | null;
  onFilterChange?: ((value: string) => void) | null;
  selectedFilter?: string | null;
}) => (
  <Card className="hover:shadow-md transition-shadow">
    <CardHeader className="flex flex-row items-center justify-between pb-2">
      <CardTitle className="text-lg font-medium">{title}</CardTitle>
      <div className="p-2 bg-primary/10 rounded-full">
        {icon}
      </div>
    </CardHeader>
    <CardContent>
      {isLoading ? (
        <Skeleton className="h-8 w-16" />
      ) : (
        <div className="text-3xl font-bold">{count}</div>
      )}
      <p className="text-xs text-muted-foreground mt-1">{description}</p>
      
      {filterOptions && onFilterChange && (
        <div className="mt-2">
          <Select 
            value={selectedFilter || filterOptions[0].value} 
            onValueChange={onFilterChange}
          >
            <SelectTrigger className="w-full h-8 text-xs">
              <SelectValue placeholder="Filtrer" />
            </SelectTrigger>
            <SelectContent>
              {filterOptions.map((option) => (
                <SelectItem key={option.value} value={option.value} className="text-xs">
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </CardContent>
    <CardFooter>
      <Button 
        variant="ghost" 
        className="w-full justify-between"
        onClick={onClick}
      >
        <span>Gérer</span>
        <ArrowRight className="h-4 w-4" />
      </Button>
    </CardFooter>
  </Card>
);

const Dashboard = () => {
  const { user } = useAuth();
  const { clients, isLoading: clientsLoading } = useClient();
  const { formats, isLoading: formatsLoading } = useNumbering();
  const { quotes, isLoading: quotesLoading } = useQuote();
  const { invoices, isLoading: invoicesLoading } = useInvoice();
  const navigate = useNavigate();
  const [recentActivity, setRecentActivity] = useState<Array<{
    type: string; 
    description: string;
    date: Date;
    color: string;
  }>>([]);
  
  // Add state for filters
  const [quoteFilter, setQuoteFilter] = useState<string>("all");
  const [invoiceFilter, setInvoiceFilter] = useState<string>("all");

  useEffect(() => {
    // Combine recent activity from quotes and invoices
    const combinedActivity = [
      ...quotes.slice(0, 5).map(quote => ({
        type: 'quote',
        description: `Devis #${quote.number} ${quote.status === 'draft' ? 'créé' : getStatusLabel(quote.status)}`,
        date: new Date(quote.createdAt),
        color: 'bg-green-500'
      })),
      ...invoices.slice(0, 5).map(invoice => ({
        type: 'invoice',
        description: `Facture #${invoice.number} ${invoice.status === 'draft' ? 'créé' : getStatusLabel(invoice.status)}`,
        date: new Date(invoice.createdAt),
        color: 'bg-blue-500'
      }))
    ];
    
    // Sort by date descending
    combinedActivity.sort((a, b) => b.date.getTime() - a.date.getTime());
    
    setRecentActivity(combinedActivity.slice(0, 5));
  }, [quotes, invoices]);

  if (!user) {
    return null; // DashboardLayout will handle redirect
  }

  const getStatusLabel = (status: string): string => {
    switch (status) {
      case 'sent': return 'envoyé';
      case 'accepted': return 'accepté';
      case 'paid': return 'payé';
      case 'rejected': return 'rejeté';
      case 'expired': return 'expiré';
      case 'overdue': return 'en retard';
      case 'cancelled': return 'annulé';
      case 'archived': return 'archivé';
      default: return status;
    }
  };

  const formatDate = (date: Date): string => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return 'Aujourd\'hui';
    } else if (diffDays === 1) {
      return 'Hier';
    } else if (diffDays < 7) {
      return `Il y a ${diffDays} jours`;
    } else {
      return date.toLocaleDateString('fr-FR');
    }
  };

  // Filter active clients (excluding those with isArchived property)
  const activeClients = clients.filter(client => {
    if (typeof client.archived === 'boolean') {
      return !client.archived;
    } else {
      // If 'archived' property doesn't exist, consider the client active
      return true;
    }
  });
  
  // Define quote filter options and filtered quotes
  const quoteFilterOptions = [
    { value: 'all', label: 'Tous les devis' },
    { value: 'active', label: 'Devis en cours' },
    { value: 'sent', label: 'Devis envoyés' },
    { value: 'accepted', label: 'Devis acceptés' },
  ];
  
  let filteredQuotes = quotes;
  
  if (quoteFilter === 'active') {
    filteredQuotes = quotes.filter(quote => 
      !quote.archived && ['draft', 'sent'].includes(quote.status)
    );
  } else if (quoteFilter === 'sent') {
    filteredQuotes = quotes.filter(quote => quote.status === 'sent');
  } else if (quoteFilter === 'accepted') {
    filteredQuotes = quotes.filter(quote => quote.status === 'accepted');
  } else {
    // 'all' filter: show non-archived quotes
    filteredQuotes = quotes.filter(quote => !quote.archived);
  }
  
  // Define invoice filter options and filtered invoices
  const invoiceFilterOptions = [
    { value: 'all', label: 'Toutes les factures' },
    { value: 'active', label: 'Factures en cours' },
    { value: 'sent', label: 'Factures envoyées' },
    { value: 'paid', label: 'Factures payées' },
    { value: 'overdue', label: 'Factures en retard' },
  ];
  
  let filteredInvoices = invoices;
  
  if (invoiceFilter === 'active') {
    filteredInvoices = invoices.filter(invoice => 
      !invoice.archived && ['draft', 'sent'].includes(invoice.status)
    );
  } else if (invoiceFilter === 'sent') {
    filteredInvoices = invoices.filter(invoice => invoice.status === 'sent');
  } else if (invoiceFilter === 'paid') {
    filteredInvoices = invoices.filter(invoice => invoice.status === 'paid');
  } else if (invoiceFilter === 'overdue') {
    filteredInvoices = invoices.filter(invoice => invoice.status === 'overdue');
  } else {
    // 'all' filter: show non-archived invoices
    filteredInvoices = invoices.filter(invoice => !invoice.archived);
  }
  
  // Count configured numbering formats
  const numberingFormatsCount = formats.length;

  // Calculate total revenue from paid invoices
  const totalRevenue = invoices
    .filter(invoice => invoice.status === 'paid')
    .reduce((sum, invoice) => sum + invoice.totalTTC, 0);

  // Calculate pending payments from sent/overdue invoices
  const pendingPayments = invoices
    .filter(invoice => ['sent', 'overdue'].includes(invoice.status))
    .reduce((sum, invoice) => sum + invoice.totalTTC, 0);

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Tableau de Bord</h1>
          <p className="text-muted-foreground">Bienvenue, {user.name}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <DashboardCard
            title="Devis"
            icon={<FileText className="h-5 w-5 text-primary" />}
            description="Gestion des devis"
            count={filteredQuotes.length}
            onClick={() => navigate('/quotes')}
            isLoading={quotesLoading}
            filterOptions={quoteFilterOptions}
            onFilterChange={setQuoteFilter}
            selectedFilter={quoteFilter}
          />
          
          <DashboardCard
            title="Factures"
            icon={<Receipt className="h-5 w-5 text-primary" />}
            description="Gestion des factures"
            count={filteredInvoices.length}
            onClick={() => navigate('/invoices')}
            isLoading={invoicesLoading}
            filterOptions={invoiceFilterOptions}
            onFilterChange={setInvoiceFilter}
            selectedFilter={invoiceFilter}
          />
          
          <DashboardCard
            title="Clients"
            icon={<Users className="h-5 w-5 text-primary" />}
            description="Clients actifs"
            count={activeClients.length}
            onClick={() => navigate('/clients')}
            isLoading={clientsLoading}
          />
          
          <DashboardCard
            title="Numérotation"
            icon={<Hash className="h-5 w-5 text-primary" />}
            description="Formats configurés"
            count={numberingFormatsCount}
            onClick={() => navigate('/sequential-numbering')}
            isLoading={formatsLoading}
          />
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Activité Récente</CardTitle>
              <CardDescription>Vos dernières actions dans le système</CardDescription>
            </CardHeader>
            <CardContent>
              {(quotesLoading || invoicesLoading) ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center">
                      <Skeleton className="h-2 w-2 rounded-full mr-2" />
                      <Skeleton className="h-4 w-full" />
                    </div>
                  ))}
                </div>
              ) : recentActivity.length > 0 ? (
                <div className="space-y-4">
                  {recentActivity.map((activity, index) => (
                    <div key={index} className="flex items-center">
                      <div className={`w-2 h-2 ${activity.color} rounded-full mr-2`}></div>
                      <p className="text-sm">{activity.description}</p>
                      <span className="ml-auto text-xs text-muted-foreground">{formatDate(activity.date)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center">
                  <p className="text-sm text-muted-foreground">Aucune activité récente</p>
                </div>
              )}
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Aperçu Financier</CardTitle>
              <CardDescription>Résumé de vos finances</CardDescription>
            </CardHeader>
            <CardContent>
              {invoicesLoading ? (
                <div className="space-y-6">
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-full" />
                </div>
              ) : invoices.some(invoice => invoice.status === 'paid') ? (
                <div className="space-y-6">
                  <div>
                    <p className="text-sm font-medium">Revenus totaux</p>
                    <p className="text-2xl font-bold">{totalRevenue.toLocaleString('fr-FR')} €</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Paiements en attente</p>
                    <p className="text-2xl font-bold">{pendingPayments.toLocaleString('fr-FR')} €</p>
                  </div>
                </div>
              ) : (
                <div className="h-[200px] flex items-center justify-center">
                  <div className="flex flex-col items-center text-center">
                    <BarChart4 className="h-16 w-16 text-muted-foreground/50" />
                    <p className="mt-2 text-sm text-muted-foreground">
                      Les statistiques financières seront disponibles lorsque vous aurez généré des factures.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
