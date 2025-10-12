import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileText, 
  Receipt, 
  Users, 
  Hash,
  BarChart4,
  ArrowRight
} from 'lucide-react';
import { useAuth } from '@/context/AuthProvider';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/context/TranslationContext';

const DashboardCard = ({ 
  title, 
  icon, 
  description, 
  count, 
  onClick,
  isLoading = false,
  filterOptions = null,
  onFilterChange = null,
  selectedFilter = null,
  actionText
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
  actionText: string;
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
              <SelectValue placeholder="Filter" />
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
        <span>{actionText}</span>
        <ArrowRight className="h-4 w-4" />
      </Button>
    </CardFooter>
  </Card>
);

const Dashboard = () => {
  const { user } = useAuth();
  const { selectedEnterprise } = useSuperAdmin();
  const navigate = useNavigate();
  const { t } = useTranslation();
  
  // Static data - no API calls
  const staticData = {
    clientStats: { total: 0 },
    formats: [],
    quotes: [],
    safeInvoices: [],
    invoiceStats: { total: 0 },
    totalInvoices: 0,
    totalRevenue: 0,
    pendingPayments: 0,
    calculatedMetrics: { totalRevenue: 0, pendingAmount: 0 }
  };
  
  const clientStats = staticData.clientStats;
  const clientsLoading = false;
  const formats = staticData.formats;
  const formatsLoading = false;
  const quotes = staticData.quotes;
  const quotesLoading = false;
  const safeInvoices = staticData.safeInvoices;
  const invoiceStats = staticData.invoiceStats;
  const totalInvoices = staticData.totalInvoices;
  const totalRevenue = staticData.totalRevenue;
  const pendingPayments = staticData.pendingPayments;
  const invoicesLoading = false;
  const calculatedMetrics = staticData.calculatedMetrics;
  // Add state for filters
  const [quoteFilter, setQuoteFilter] = useState<string>("all");
  const [invoiceFilter, setInvoiceFilter] = useState<string>("all");

  // Static recent activity - no API data processing
  const staticRecentActivity = [
    {
      type: 'quote',
      description: 'Devis #2024-DVS-00012 créé',
      date: new Date(),
      color: 'bg-green-500'
    },
    {
      type: 'invoice',
      description: 'Facture #2024-FACT-00008 émise',
      date: new Date(Date.now() - 86400000), // Yesterday
      color: 'bg-blue-500'
    },
    {
      type: 'client',
      description: 'Nouveau client ajouté',
      date: new Date(Date.now() - 172800000), // 2 days ago
      color: 'bg-purple-500'
    }
  ];
  
  const recentActivity = staticRecentActivity;

  if (!user) {
    return null; // DashboardLayout will handle redirect
  }

  const getStatusLabel = (status: string): string => {
    return t(`quotes.${status}`) || status;
  };

  const formatDate = (date: Date): string => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return 'Today';
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  // Get total client count from stats
  const totalClients = clientStats?.total || 0;
  
  // Define quote filter options and filtered quotes
  const quoteFilterOptions = [
    { value: 'all', label: t('dashboard.totalQuotes') },
    { value: 'active', label: t('quotes.draft') },
    { value: 'sent', label: t('quotes.sent') },
    { value: 'accepted', label: t('quotes.accepted') },
  ];
  
  let filteredQuotes = quotes;
  
  if (quoteFilter === 'active') {
    filteredQuotes = quotes.filter(quote => 
      ['draft', 'sent'].includes(quote.status)
    );
  } else if (quoteFilter === 'sent') {
    filteredQuotes = quotes.filter(quote => quote.status === 'sent');
  } else if (quoteFilter === 'accepted') {
    filteredQuotes = quotes.filter(quote => quote.status === 'accepted');
  }
  
  // Define invoice filter options and filtered invoices
  const invoiceFilterOptions = [
    { value: 'all', label: t('dashboard.totalInvoices') },
    { value: 'active', label: t('dashboard.pendingInvoices') },
    { value: 'sent', label: t('invoices.sent') },
    { value: 'paid', label: t('dashboard.paidInvoices') },
    { value: 'overdue', label: t('dashboard.overdueInvoices') },
  ];
  
  let filteredInvoices = safeInvoices;
  
  if (invoiceFilter === 'active') {
    filteredInvoices = safeInvoices.filter(invoice => 
      ['draft', 'sent'].includes(invoice.status)
    );
  } else if (invoiceFilter === 'sent') {
    filteredInvoices = safeInvoices.filter(invoice => invoice.status === 'sent');
  } else if (invoiceFilter === 'paid') {
    filteredInvoices = safeInvoices.filter(invoice => invoice.status === 'paid');
  } else if (invoiceFilter === 'overdue') {
    filteredInvoices = safeInvoices.filter(invoice => invoice.status === 'overdue');
  }
  
  // Count configured numbering formats
  const numberingFormatsCount = formats.length;

  // Use optimized calculated metrics (already computed in the hook)
  const finalTotalRevenue = totalRevenue || calculatedMetrics?.totalRevenue || 0;
  const finalPendingPayments = pendingPayments || calculatedMetrics?.pendingAmount || 0;

  return (
    <div className="container mx-auto py-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">{t('common.dashboard')}</h1>
          <p className="text-muted-foreground">{t('dashboard.welcome')}, {user.name}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <DashboardCard
            title={t('common.quotes')}
            icon={<FileText className="h-5 w-5 text-primary" />}
            description={t('dashboard.recentQuotes')}
            count={filteredQuotes.length}
            onClick={() => navigate('/quotes')}
            isLoading={quotesLoading}
            filterOptions={quoteFilterOptions}
            onFilterChange={setQuoteFilter}
            selectedFilter={quoteFilter}
            actionText={t('dashboard.viewAll')}
          />
          
          <DashboardCard
            title={t('common.invoices')}
            icon={<Receipt className="h-5 w-5 text-primary" />}
            description={t('dashboard.recentInvoices')}
            count={invoiceFilter === 'all' ? (invoiceStats?.total || filteredInvoices.length) : filteredInvoices.length}
            onClick={() => navigate('/invoices')}
            isLoading={invoicesLoading}
            filterOptions={invoiceFilterOptions}
            onFilterChange={setInvoiceFilter}
            selectedFilter={invoiceFilter}
            actionText={t('dashboard.viewAll')}
          />
          
          <DashboardCard
            title={t('common.clients')}
            icon={<Users className="h-5 w-5 text-primary" />}
            description={t('dashboard.totalClients')}
            count={totalClients}
            onClick={() => navigate('/clients')}
            isLoading={clientsLoading}
            actionText={t('dashboard.viewAll')}
          />
          
          <DashboardCard
            title={t('common.numbering')}
            icon={<Hash className="h-5 w-5 text-primary" />}
            description={t('numbering.formats')}
            count={numberingFormatsCount}
            onClick={() => navigate('/sequential-numbering')}
            isLoading={formatsLoading}
            actionText={t('dashboard.viewAll')}
          />
        </div>
        
        <div className="mt-10">
          <h2 className="text-xl font-bold mb-4">{t('dashboard.statistics')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>{t('dashboard.recentActivity')}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentActivity.length === 0 ? (
                    <p className="text-muted-foreground text-sm">{t('common.loading')}</p>
                  ) : (
                    recentActivity.map((activity, index) => (
                      <div key={index} className="flex items-center gap-4">
                        <div className={`w-3 h-3 rounded-full ${activity.color}`}></div>
                        <div className="flex-1">
                          <p className="text-sm">{activity.description}</p>
                          <p className="text-xs text-muted-foreground">{formatDate(activity.date)}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>{t('invoices.totalAmount')}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">{t('dashboard.paidInvoices')}</span>
                    <span className="font-bold">{finalTotalRevenue.toLocaleString()} MAD</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">{t('dashboard.pendingInvoices')}</span>
                    <span className="font-bold">{finalPendingPayments.toLocaleString()} MAD</span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t">
                    <span className="text-sm font-bold">{t('common.total')}</span>
                    <span className="font-bold">{(finalTotalRevenue + finalPendingPayments).toLocaleString()} MAD</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
  );
};

export default Dashboard;
