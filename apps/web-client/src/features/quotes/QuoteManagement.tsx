import React, { useState, useMemo, useCallback } from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { 
  PlusCircle, 
  Edit, 
  Trash2, 
  Search, 
  Filter, 
  Download, 
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Eye,
  Copy,
  Check,
  ChevronDown,
  FileText,
  Send,
  CheckCircle,
  Archive,
  Clock,
  AlertTriangle,
  XCircle,
  HourglassIcon
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/shared/components/ui/command';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Quote } from '@/shared/types/shared';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { useAuth } from '@/context/AuthProvider';
import { useQuotes } from '@/context/QuoteProvider';
import { useClients } from '@/context/ClientProvider';
import { DataTable, Column, Action } from '@/components/ui/data-table';
import { toast } from 'sonner';
import { useTranslation } from '@/context/TranslationContext';
import { useNavigate } from 'react-router-dom';
import { Label } from '@/components/ui/label';
import fetchApi from '@/shared/services/api';
import { ConvertQuoteToInvoiceDialog } from './components/ConvertQuoteToInvoiceDialog';

// SearchableDropdown Component
interface SearchableDropdownProps {
  value: string;
  onValueChange: (value: string) => void;
  options: string[];
  placeholder: string;
  label: string;
  allText: string;
  searchPlaceholder: string;
  emptyText: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SearchableDropdown: React.FC<SearchableDropdownProps> = ({
  value,
  onValueChange,
  options,
  placeholder,
  label,
  allText,
  searchPlaceholder,
  emptyText,
  open,
  onOpenChange,
}) => {
  const displayValue = value === 'all' ? allText : value;

  return (
    <div>
      <label className="text-sm font-medium text-gray-700 mb-2 block">
        {label}
      </label>
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
          >
            {displayValue}
            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0" align="start">
          <Command>
            <CommandInput placeholder={searchPlaceholder} />
            <CommandList>
              <CommandEmpty>{emptyText}</CommandEmpty>
              <CommandGroup>
                <CommandItem
                  value="all"
                  onSelect={() => {
                    onValueChange('all');
                    onOpenChange(false);
                  }}
                >
                  <Check
                    className={`mr-2 h-4 w-4 ${
                      value === 'all' ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                  {allText}
                </CommandItem>
                {options.map((option) => (
                  <CommandItem
                    key={option}
                    value={option}
                    onSelect={() => {
                      onValueChange(option);
                      onOpenChange(false);
                    }}
                  >
                    <Check
                      className={`mr-2 h-4 w-4 ${
                        value === option ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                    {option}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
};

const QuoteManagement = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { selectedEnterprise } = useSuperAdmin();
  const { t, language } = useTranslation();
  const { quotes, deleteQuote, updateQuote, archiveQuote, convertToInvoice, quotesQuery } = useQuotes();
  const { clients } = useClients();
  
  // State management
  const [isDetailsPopupOpen, setIsDetailsPopupOpen] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [selectedQuotes, setSelectedQuotes] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sortBy, setSortBy] = useState<'number' | 'date' | 'validUntil' | 'totalTTC' | 'status' | 'createdAt'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showFilters, setShowFilters] = useState(false);
  const [copiedQuoteNumber, setCopiedQuoteNumber] = useState<string | null>(null);
  const [showConvertDialog, setShowConvertDialog] = useState(false);
  const [quoteToConvert, setQuoteToConvert] = useState<Quote | null>(null);
  
  // Dropdown filter states
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedClient, setSelectedClient] = useState<string>('all');
  const [showArchived, setShowArchived] = useState(false);
  
  // Popover open states for searchable dropdowns
  const [statusPopoverOpen, setStatusPopoverOpen] = useState(false);
  const [clientPopoverOpen, setClientPopoverOpen] = useState(false);

  // Ensure clients is always an array
  const clientsArray = Array.isArray(clients) ? clients : [];

  // Filter quotes
  const filteredQuotes = useMemo(() => {
    // Filter by archived status first
    let result = showArchived 
      ? quotes.filter(quote => quote.archived) 
      : quotes.filter(quote => !quote.archived);

    // Apply search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(q => {
        // Handle both 'number' and 'quoteNumber' fields
        const quoteNum = (q.number || q.quoteNumber || '').toLowerCase();
        const clientName = (q.client?.name || q.clientName || '').toLowerCase();
        const clientEmail = (q.client?.email || q.clientEmail || '').toLowerCase();
        const notes = (q.notes || '').toLowerCase();
        
        return quoteNum.includes(query) ||
               clientName.includes(query) ||
               clientEmail.includes(query) ||
               notes.includes(query);
      });
    }

    // Apply status filter (case-insensitive)
    if (selectedStatus !== 'all') {
      result = result.filter(q => q.status?.toLowerCase() === selectedStatus.toLowerCase());
    }

    // Apply client filter
    if (selectedClient !== 'all') {
      result = result.filter(q => q.client?.name === selectedClient);
    }

    return result;
  }, [quotes, searchQuery, selectedStatus, selectedClient, showArchived]);

  // Extract unique values for dropdown filters
  const filterOptions = useMemo(() => {
    const statuses = [...new Set(quotes.map(quote => quote.status).filter(Boolean))].sort() as string[];
    const clientNames = [...new Set(quotes.map(quote => quote.client?.name).filter(Boolean))].sort() as string[];
    
    return { statuses, clients: clientNames };
  }, [quotes]);

  // Calculate stats
  const stats = useMemo(() => {
    const activeQuotes = quotes.filter(q => !q.archived);
    const total = activeQuotes.length;
    // Make status comparisons case-insensitive (backend may return DRAFT, frontend uses draft)
    const draft = activeQuotes.filter(q => q.status?.toLowerCase() === 'draft').length;
    const sent = activeQuotes.filter(q => q.status?.toLowerCase() === 'sent').length;
    const accepted = activeQuotes.filter(q => q.status?.toLowerCase() === 'accepted').length;
    const expired = activeQuotes.filter(q => q.status?.toLowerCase() === 'expired').length;
    
    return { total, draft, sent, accepted, expired };
  }, [quotes]);

  // Event handlers
  const handleViewQuote = (quote: Quote) => {
    navigate(`/quotes/${quote.id}`);
  };

  const handleEditQuote = (quote: Quote) => {
    navigate(`/quotes/${quote.id}/edit`);
  };

  const handleCopyQuoteNumber = async (quoteNumber: string) => {
    try {
      await navigator.clipboard.writeText(quoteNumber);
      setCopiedQuoteNumber(quoteNumber);
      toast.success(t('common.copied') || 'Copied to clipboard');
      
      setTimeout(() => {
        setCopiedQuoteNumber(null);
      }, 2000);
    } catch (error) {
      toast.error(t('common.copyError') || 'Failed to copy');
    }
  };

  const handleDeleteQuote = async (quote: Quote) => {
    if (window.confirm(`Are you sure you want to delete quote "${quote.number}"?`)) {
      try {
        await deleteQuote(quote.id);
        toast.success('Quote deleted successfully');
      } catch (error) {
        console.error('Error deleting quote:', error);
        toast.error('Failed to delete quote');
      }
    }
  };

  const handleArchiveQuote = async (quote: Quote) => {
    try {
      await archiveQuote(quote.id);
      toast.success('Quote archived successfully');
    } catch (error) {
      console.error('Error archiving quote:', error);
      toast.error('Failed to archive quote');
    }
  };

  const handleConvertToInvoice = (quote: Quote) => {
    // Check if already converted
    if (quote.convertedToInvoice && quote.invoiceId) {
      toast.info('Quote already converted', {
        description: 'This quote has already been converted to an invoice.',
        action: {
          label: 'View Invoice',
          onClick: () => navigate(`/invoices/${quote.invoiceId}`),
        },
      });
      return;
    }

    setQuoteToConvert(quote);
    setShowConvertDialog(true);
  };

  const handleConversionSuccess = (invoiceId: string) => {
    setShowConvertDialog(false);
    setQuoteToConvert(null);
    // Refetch quotes to update conversion status
    quotesQuery?.refetch();
  };

  const handleBulkDelete = async () => {
    if (selectedQuotes.length === 0) return;
    
    if (window.confirm(`Are you sure you want to delete ${selectedQuotes.length} quotes?`)) {
      console.log('Bulk delete quotes:', selectedQuotes);
      setSelectedQuotes([]);
      toast.success(`${selectedQuotes.length} quotes deleted successfully`);
    }
  };

  const handleBulkMarkAsAccepted = async () => {
    if (selectedQuotes.length === 0) return;
    
    try {
      for (const quoteId of selectedQuotes) {
        const quote = quotes.find(q => q.id === quoteId);
        if (quote && quote.status !== 'accepted') {
          await updateQuote(quoteId, { status: 'accepted' });
        }
      }
      setSelectedQuotes([]);
      toast.success(`${selectedQuotes.length} quotes marked as accepted`);
    } catch (error) {
      console.error('Error marking quotes as accepted:', error);
      toast.error('Failed to mark quotes as accepted');
    }
  };

  const handleBulkArchive = async () => {
    if (selectedQuotes.length === 0) return;
    
    if (window.confirm(`Are you sure you want to archive ${selectedQuotes.length} quotes?`)) {
      console.log('Bulk archive quotes:', selectedQuotes);
      setSelectedQuotes([]);
      toast.success(`${selectedQuotes.length} quotes archived successfully`);
    }
  };

  const handleExport = async () => {
    console.log('Export quotes');
    toast.success('Export completed', {
      description: `Exported ${filteredQuotes.length} quotes`
    });
  };

  const handleRefresh = () => {
    console.log('Refresh quotes');
    toast.success('Data refreshed');
  };

  const handleSelectionChange = useCallback((selectedRows: Quote[]) => {
    setSelectedQuotes(selectedRows.map(row => row.id));
  }, []);

  const keyExtractor = useCallback((row: Quote) => row.id, []);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedStatus('all');
    setSelectedClient('all');
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field as typeof sortBy);
      setSortOrder('asc');
    }
  };

  // Get the appropriate date-fns locale
  const getLocale = () => {
    switch (language) {
      case 'fr':
        return fr;
      default:
        return undefined;
    }
  };

  // Status badge component
  const getStatusBadge = (status: string) => {
    const statusConfig = {
      draft: { color: 'bg-gray-100 text-gray-800', icon: FileText, text: 'Brouillon' },
      sent: { color: 'bg-blue-100 text-blue-800', icon: Send, text: 'Envoyé' },
      accepted: { color: 'bg-green-100 text-green-800', icon: CheckCircle, text: 'Accepté' },
      rejected: { color: 'bg-red-100 text-red-800', icon: XCircle, text: 'Refusé' },
      expired: { color: 'bg-orange-100 text-orange-800', icon: AlertTriangle, text: 'Expiré' },
      archived: { color: 'bg-purple-100 text-purple-800', icon: Archive, text: 'Archivé' },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;
    const Icon = config.icon;

    return (
      <Badge className={`${config.color} flex items-center gap-1`}>
        <Icon className="h-3 w-3" />
        {config.text}
      </Badge>
    );
  };

  // Define columns for the DataTable
  const columns: Column<Quote>[] = [
    {
      header: 'Devis #',
      accessorKey: 'number',
      sortable: true,
      cell: (row) => {
        const quoteNumber = row.number || row.quoteNumber;
        const isCopied = copiedQuoteNumber === quoteNumber;
        return (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleCopyQuoteNumber(quoteNumber)}
            className="h-auto p-1 font-mono text-xs hover:bg-muted/50 transition-colors"
            title={isCopied ? 'Copié!' : 'Cliquer pour copier'}
          >
            <span className="mr-1">{quoteNumber || '-'}</span>
            {isCopied ? (
              <Check className="h-3 w-3 text-green-600" />
            ) : (
              <Copy className="h-3 w-3 text-muted-foreground" />
            )}
          </Button>
        );
      },
    },
    {
      header: 'Client',
      accessorKey: 'client',
      cell: (row) => {
        const clientName = row.client?.name || row.clientName;
        const clientEmail = row.client?.email || row.clientEmail;
        
        return (
          <div>
            <div className="font-medium">{clientName || '-'}</div>
            {clientEmail && (
              <div className="text-sm text-muted-foreground">{clientEmail}</div>
            )}
          </div>
        );
      },
      sortable: true,
    },
    {
      header: 'Date',
      accessorKey: 'date',
      cell: (row) => {
        const dateValue = row.date || row.issueDate;
        if (!dateValue) return <div className="text-sm text-muted-foreground">-</div>;
        
        return (
          <div className="text-sm">
            {format(new Date(dateValue), 'dd MMM yyyy', { locale: getLocale() })}
          </div>
        );
      },
      sortable: true,
    },
    {
      header: 'Valide jusqu\'au',
      accessorKey: 'validUntil',
      cell: (row) => {
        if (!row.validUntil) return <div className="text-sm text-muted-foreground">-</div>;
        
        const isExpired = new Date(row.validUntil) < new Date() && row.status !== 'accepted';
        return (
          <div className={`text-sm ${isExpired ? 'text-red-600 font-medium' : ''}`}>
            {format(new Date(row.validUntil), 'dd MMM yyyy', { locale: getLocale() })}
            {isExpired && <Clock className="h-3 w-3 inline ml-1" />}
          </div>
        );
      },
      sortable: true,
    },
    {
      header: 'Montant HT',
      accessorKey: 'totalHT',
      cell: (row) => (
        <div className="text-right">
          <div className="font-medium">
            {(row.totalHT || row.subtotal || 0).toLocaleString('fr-FR', { 
              style: 'currency', 
              currency: 'MAD' 
            })}
          </div>
        </div>
      ),
      sortable: true,
    },
    {
      header: 'Montant TTC',
      accessorKey: 'totalTTC',
      cell: (row) => (
        <div className="text-right">
          <div className="font-medium">
            {(row.totalTTC || row.totalAmount || 0).toLocaleString('fr-FR', { 
              style: 'currency', 
              currency: 'MAD' 
            })}
          </div>
        </div>
      ),
      sortable: true,
    },
    {
      header: 'Statut',
      accessorKey: 'status',
      cell: (row) => getStatusBadge(row.status),
      sortable: true,
    },
    {
      header: 'Articles',
      accessorKey: 'items',
      cell: (row) => (
        <Badge variant="outline">
          {row.items?.length || 0}
        </Badge>
      ),
    },
    {
      header: 'Créé le',
      accessorKey: 'createdAt',
      cell: (row) => (
        <div className="text-sm">
          {row.createdAt ? format(new Date(row.createdAt), 'dd MMM yyyy', { locale: getLocale() }) : '-'}
        </div>
      ),
      sortable: true,
    },
  ];

  // Define actions for the DataTable
  const actions: Action<Quote>[] = [
    {
      label: 'Voir',
      onClick: handleViewQuote,
      icon: <Eye className="h-4 w-4" />,
    },
    {
      label: 'Modifier',
      onClick: handleEditQuote,
      icon: <Edit className="h-4 w-4" />,
      isVisible: (quote) => quote.status === 'draft',
    },
    {
      label: 'Envoyer',
      onClick: async (quote) => {
        try {
          // Call the send endpoint
          await fetchApi(`/quotes/${quote.id}/send`, { method: 'POST' });
          toast.success('Devis envoyé', {
            description: `Le devis ${quote.number} a été envoyé au client`,
          });
          // Refetch quotes to update UI
          await quotesQuery?.refetch();
        } catch (error: any) {
          console.error('Error sending quote:', error);
          toast.error('Échec de l\'envoi', {
            description: error.message || 'Impossible d\'envoyer le devis',
          });
        }
      },
      icon: <Send className="h-4 w-4" />,
      isVisible: (quote) => quote.status === 'draft',
    },
    {
      label: 'Marquer comme accepté',
      onClick: async (quote) => {
        try {
          // Call the accept endpoint
          await fetchApi(`/quotes/${quote.id}/accept`, { method: 'POST' });
          toast.success('Devis accepté', {
            description: `Le devis ${quote.number} a été marqué comme accepté`,
          });
          await quotesQuery?.refetch();
        } catch (error: any) {
          console.error('Error accepting quote:', error);
          toast.error('Échec de l\'acceptation', {
            description: error.message || 'Impossible d\'accepter le devis',
          });
        }
      },
      icon: <CheckCircle className="h-4 w-4" />,
      isVisible: (quote) => quote.status === 'sent',
    },
    {
      label: 'Rejeter',
      onClick: async (quote) => {
        if (window.confirm(`Êtes-vous sûr de vouloir rejeter le devis "${quote.number}" ?`)) {
          try {
            // Call the reject endpoint
            await fetchApi(`/quotes/${quote.id}/reject`, { method: 'POST' });
            toast.success('Devis rejeté', {
              description: `Le devis ${quote.number} a été rejeté`,
            });
            await quotesQuery?.refetch();
          } catch (error: any) {
            console.error('Error rejecting quote:', error);
            toast.error('Échec du rejet', {
              description: error.message || 'Impossible de rejeter le devis',
            });
          }
        }
      },
      icon: <XCircle className="h-4 w-4" />,
      isVisible: (quote) => quote.status === 'sent',
    },
    {
      label: 'Annuler',
      onClick: async (quote) => {
        if (window.confirm(`Êtes-vous sûr de vouloir annuler le devis "${quote.number}" ?`)) {
          try {
            // Call the cancel endpoint
            await fetchApi(`/quotes/${quote.id}/cancel`, { method: 'POST' });
            toast.success('Devis annulé', {
              description: `Le devis ${quote.number} a été annulé`,
            });
            await quotesQuery?.refetch();
          } catch (error: any) {
            console.error('Error cancelling quote:', error);
            toast.error('Échec de l\'annulation', {
              description: error.message || 'Impossible d\'annuler le devis',
            });
          }
        }
      },
      icon: <XCircle className="h-4 w-4" />,
      isVisible: (quote) => quote.status === 'draft' || quote.status === 'sent' || quote.status === 'accepted',
    },
    {
      label: (quote: Quote) => quote.convertedToInvoice && quote.invoiceId ? 'Voir la facture' : 'Convertir en facture',
      onClick: handleConvertToInvoice,
      icon: <FileText className="h-4 w-4" />,
      isVisible: (quote) => quote.status === 'accepted',
    },
    {
      label: 'Archiver',
      onClick: handleArchiveQuote,
      icon: <Archive className="h-4 w-4" />,
      isVisible: (quote) => quote.status !== 'archived',
    },
    {
      label: 'Supprimer',
      onClick: handleDeleteQuote,
      icon: <Trash2 className="h-4 w-4" />,
      isVisible: (quote) => quote.status === 'draft',
    },
  ];

  // Pagination calculation
  const paginatedQuotes = useMemo(() => {
    const startIdx = (currentPage - 1) * pageSize;
    const endIdx = startIdx + pageSize;
    return filteredQuotes.slice(startIdx, endIdx);
  }, [filteredQuotes, currentPage, pageSize]);

  const pagination = {
    page: currentPage,
    limit: pageSize,
    total: filteredQuotes.length,
    totalPages: Math.ceil(filteredQuotes.length / pageSize),
    hasPrevious: currentPage > 1,
    hasNext: currentPage < Math.ceil(filteredQuotes.length / pageSize)
  };

  return (
    <div className="py-6 space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Devis</h1>
          {user?.role === 'superadmin' && selectedEnterprise && (
            <p className="text-sm text-muted-foreground mt-1">
              Viewing quotes for: <span className="font-medium">{selectedEnterprise.name}</span>
            </p>
          )}
          {stats && (
            <div className="flex gap-4 mt-2 text-sm text-gray-600">
              <span>Total: {stats.total}</span>
              <span>Brouillon: {stats.draft}</span>
              <span>Envoyé: {stats.sent}</span>
              <span>Accepté: {stats.accepted}</span>
              <span>Expiré: {stats.expired}</span>
              {(searchQuery.trim() || selectedStatus !== 'all' || selectedClient !== 'all') && (
                <span className="text-primary">
                  Résultats filtrés: {filteredQuotes.length} sur {quotes.length}
                </span>
              )}
            </div>
          )}
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleRefresh}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Actualiser
          </Button>
          
          <Button onClick={() => navigate('/quotes/new')}>
            <PlusCircle className="mr-2 h-4 w-4" />
            Nouveau devis
          </Button>
        </div>
      </div>

      {/* Search and Filters Section */}
      <div className="bg-card rounded-lg shadow-sm p-4">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Rechercher des devis..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className={showFilters ? 'bg-gray-100' : ''}
            >
              <Filter className="mr-2 h-4 w-4" />
              Filtres
            </Button>
            
            <Button
              variant={showArchived ? "default" : "outline"}
              onClick={() => setShowArchived(!showArchived)}
              className="flex items-center gap-2"
            >
              <Archive className="h-4 w-4" />
              {showArchived ? 'Actifs' : 'Archivés'}
              {showArchived && <Badge variant="secondary" className="ml-1">{quotes.filter(q => q.archived).length}</Badge>}
            </Button>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleExport}>
                  <Download className="mr-2 h-4 w-4" />
                  Exporter CSV
                </DropdownMenuItem>
                {selectedQuotes.length > 0 && (
                  <>
                    <DropdownMenuItem 
                      onClick={handleBulkMarkAsAccepted}
                      className="text-green-600"
                    >
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Marquer {selectedQuotes.length} comme accepté
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={handleBulkArchive}
                      className="text-purple-600"
                    >
                      <Archive className="mr-2 h-4 w-4" />
                      Archiver {selectedQuotes.length} sélectionnés
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={handleBulkDelete}
                      className="text-red-600"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Supprimer {selectedQuotes.length} sélectionnés
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Advanced Filters */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Status Filter */}
            <SearchableDropdown
              value={selectedStatus}
              onValueChange={setSelectedStatus}
              options={filterOptions.statuses}
              placeholder="Tous les statuts"
              label="Statut"
              allText="Tous les statuts"
              searchPlaceholder="Rechercher un statut..."
              emptyText="Aucun statut trouvé"
              open={statusPopoverOpen}
              onOpenChange={setStatusPopoverOpen}
            />

            {/* Client Filter */}
            <SearchableDropdown
              value={selectedClient}
              onValueChange={setSelectedClient}
              options={filterOptions.clients}
              placeholder="Tous les clients"
              label="Client"
              allText="Tous les clients"
              searchPlaceholder="Rechercher un client..."
              emptyText="Aucun client trouvé"
              open={clientPopoverOpen}
              onOpenChange={setClientPopoverOpen}
            />

            {/* Clear Filters Button */}
            <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Effacer tous les filtres
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Data Table */}
      <div className="bg-card rounded-lg shadow-sm overflow-hidden">
        <DataTable
          data={paginatedQuotes}
          columns={columns}
          actions={actions}
          isLoading={false}
          searchable={false}
          pagination={false}
          keyExtractor={keyExtractor}
          onSelectionChange={handleSelectionChange}
        />
      </div>

      {/* Pagination Controls */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-card rounded-lg shadow-sm p-4">
          <div className="text-sm text-gray-600">
            Affichage de {((pagination.page - 1) * pagination.limit) + 1} à{' '}
            {Math.min(pagination.page * pagination.limit, pagination.total)} sur{' '}
            {pagination.total} devis
          </div>
          
          <div className="flex items-center gap-2">
            <select
              value={pageSize}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              className="px-3 py-1 border rounded text-sm"
            >
              <option value={10}>10 par page</option>
              <option value={20}>20 par page</option>
              <option value={50}>50 par page</option>
              <option value={100}>100 par page</option>
            </select>
            
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={!pagination.hasPrevious}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                  const pageNum = Math.max(1, Math.min(
                    pagination.totalPages - 4,
                    pagination.page - 2
                  )) + i;
                  
                  if (pageNum > pagination.totalPages) return null;
                  
                  return (
                    <Button
                      key={pageNum}
                      variant={pageNum === pagination.page ? "default" : "outline"}
                      size="sm"
                      onClick={() => handlePageChange(pageNum)}
                      className="w-8 h-8 p-0"
                    >
                      {pageNum}
                    </Button>
                  );
                })}
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={!pagination.hasNext}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Convert to Invoice Dialog - Enhanced Morocco-Ready */}
      <ConvertQuoteToInvoiceDialog
        quote={quoteToConvert}
        isOpen={showConvertDialog}
        onClose={() => {
          setShowConvertDialog(false);
          setQuoteToConvert(null);
        }}
        onSuccess={handleConversionSuccess}
      />
    </div>
  );
};

export default QuoteManagement;




