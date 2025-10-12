import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
  X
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
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ConfirmationDialog } from '@/shared/components/ui/confirmation-dialog';
import { Client } from '@/shared/types/client';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { useAuth } from '@/context/AuthProvider';
import ClientForm from './ClientForm';
import { DataTable, Column, Action } from '@/components/ui/data-table';
import { toast } from 'sonner';
import { useTranslation } from '@/context/TranslationContext';
import { 
  useClients, 
  useEnterpriseClients,
  useClientStats, 
  useBulkClientOperations, 
  useClientExport
} from '@/shared/hooks/useClients';
import { ClientQueryParamsType } from '@/shared/services/clientService';
import encryptedClientService from '@/shared/services/encryptedClientService';
import { StatsCard } from './StatsCard';
import { ClientCard } from './ClientCard';
import { ClientTableSkeleton } from './ClientTableSkeleton';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { AdvancedSearch } from './AdvancedSearch';
import { useIsMobileOrTablet } from '@/shared/hooks/useMediaQuery';
import { useKeyboardShortcuts } from '@/shared/hooks/useKeyboardShortcuts';
import { useAnnounce } from '@/shared/hooks/useAnnounce';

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

const ClientManagement = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { selectedEnterprise } = useSuperAdmin();
  const { t, language } = useTranslation();
  const isMobileOrTablet = useIsMobileOrTablet();
  const { announce } = useAnnounce();
  
  // State management
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  const [searchInput, setSearchInput] = useState(''); // Immediate input state
  const [searchQuery, setSearchQuery] = useState(''); // Debounced search query
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<Partial<ClientQueryParamsType>>({});
  const [copiedIce, setCopiedIce] = useState<string | null>(null);
  
  // Dropdown filter states
  const [selectedName, setSelectedName] = useState<string>('all');
  const [selectedEmail, setSelectedEmail] = useState<string>('all');
  const [selectedIce, setSelectedIce] = useState<string>('all');
  const [selectedPhone, setSelectedPhone] = useState<string>('all');
  
  // Popover open states for searchable dropdowns
  const [namePopoverOpen, setNamePopoverOpen] = useState(false);
  const [emailPopoverOpen, setEmailPopoverOpen] = useState(false);
  const [icePopoverOpen, setIcePopoverOpen] = useState(false);
  const [phonePopoverOpen, setPhonePopoverOpen] = useState(false);

  // Debounce search input - apply search after 300ms of no typing
  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      setSearchQuery(searchInput);
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchInput]);

  // Query parameters (without search query for client-side filtering)
  const queryParams: ClientQueryParamsType = useMemo(() => ({
    page: currentPage,
    limit: pageSize,
    sortBy,
    sortOrder,
    ...filters,
  }), [currentPage, pageSize, sortBy, sortOrder, filters]);

  // Determine if we should use enterprise-specific hook
  const isEnterpriseView = user?.role === 'superadmin' && selectedEnterprise;
  const enterpriseId = selectedEnterprise?.id;

  // Hooks - use enterprise-specific hook for superadmin with selected enterprise
  const regularClients = useClients(queryParams);
  const enterpriseClients = useEnterpriseClients(enterpriseId || '', queryParams);
  
  // Select the appropriate data source
  const clientsData = isEnterpriseView ? enterpriseClients : regularClients;
  const clientsQuery = isEnterpriseView 
    ? enterpriseClients.enterpriseClientsQuery 
    : regularClients.clientsQuery;
  
  // Get stats from the appropriate hook
  const { data: regularStats } = useClientStats(isEnterpriseView ? undefined : enterpriseId);
  const stats = isEnterpriseView ? enterpriseClients.stats : regularStats;
  
  const { bulkDelete, isBulkDeleting } = useBulkClientOperations();
  const { exportClients, isExporting } = useClientExport();

  const { data: response, isLoading, error, refetch } = clientsQuery;
  const allClients = response?.data || [];
  const pagination = response?.pagination;

  // Extract unique values for dropdown filters
  const filterOptions = useMemo(() => {
    const names = [...new Set(allClients.map(client => client.name).filter(Boolean))].sort();
    const emails = [...new Set(allClients.map(client => client.email).filter(Boolean))].sort();
    const ices = [...new Set(allClients.map(client => client.ice).filter(Boolean))].sort();
    const phones = [...new Set(allClients.map(client => client.phone).filter(Boolean))].sort();
    
    return { names, emails, ices, phones };
  }, [allClients]);

  // Keyboard shortcuts
  useKeyboardShortcuts([
    {
      key: 'n',
      ctrl: true,
      description: 'Create new client',
      callback: () => {
        setSelectedClient(null);
        setIsFormOpen(true);
        announce('New client form opened');
      },
    },
    {
      key: 'f',
      ctrl: true,
      description: 'Focus search',
      callback: () => {
        const searchInput = document.querySelector('input[aria-label="Search clients"]') as HTMLInputElement;
        searchInput?.focus();
        announce('Search field focused');
      },
    },
    {
      key: 'r',
      ctrl: true,
      description: 'Refresh data',
      callback: () => {
        refetch();
        announce('Refreshing client data');
      },
    },
    {
      key: 'Escape',
      description: 'Clear filters',
      callback: () => {
        if (searchQuery || selectedName !== 'all' || selectedEmail !== 'all' || selectedIce !== 'all' || selectedPhone !== 'all') {
          clearFilters();
          announce('All filters cleared');
        }
      },
    },
  ]);

  // Client-side search filtering
  const clients = useMemo(() => {
    let filtered = allClients;
    
    // Apply dropdown filters
    if (selectedName && selectedName !== 'all') {
      filtered = filtered.filter(client => client.name === selectedName);
    }
    if (selectedEmail && selectedEmail !== 'all') {
      filtered = filtered.filter(client => client.email === selectedEmail);
    }
    if (selectedIce && selectedIce !== 'all') {
      filtered = filtered.filter(client => client.ice === selectedIce);
    }
    if (selectedPhone && selectedPhone !== 'all') {
      filtered = filtered.filter(client => client.phone === selectedPhone);
    }
    
    // Apply search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(client => 
        client.name.toLowerCase().includes(query) ||
        client.email?.toLowerCase().includes(query) ||
        client.phone?.includes(query) ||
        client.ice?.includes(query) ||
        client.rc?.includes(query) ||
        client.address?.toLowerCase().includes(query)
      );
    }
    
    return filtered;
  }, [allClients, searchQuery, selectedName, selectedEmail, selectedIce, selectedPhone]);

  // Announce filter results to screen readers
  useEffect(() => {
    if (!isLoading && (searchQuery || selectedName !== 'all' || selectedEmail !== 'all' || selectedIce !== 'all' || selectedPhone !== 'all')) {
      const message = clients.length === 0 
        ? 'No clients found matching your filters'
        : `Showing ${clients.length} ${clients.length === 1 ? 'client' : 'clients'}`;
      announce(message);
    }
  }, [clients.length, isLoading, searchQuery, selectedName, selectedEmail, selectedIce, selectedPhone, announce]);

  // Event handlers
  const handleViewClient = (client: Client) => {
    // Navigate to the dedicated detail page
    navigate(`/clients/${client.id}`);
  };

  const handleEditClient = (client: Client) => {
    setSelectedClient(client);
    setIsFormOpen(true);
  };

  const handleCopyIce = async (ice: string) => {
    try {
      await navigator.clipboard.writeText(ice);
      setCopiedIce(ice);
      toast.success(t('common.copied') || 'Copied to clipboard');
      
      // Reset the copied state after 2 seconds
      setTimeout(() => {
        setCopiedIce(null);
      }, 2000);
    } catch (error) {
      toast.error(t('common.copyError') || 'Failed to copy');
    }
  };

  const handleDeleteClient = (client: Client) => {
    setClientToDelete(client);
  };

  const handleDeleteConfirm = async () => {
    if (!clientToDelete) return;

    setIsDeleting(true);
    try {
      await encryptedClientService.deleteClient(clientToDelete.id);
      toast.success(t('clients.deleteSuccess'));
      setClientToDelete(null);
      refetch();
    } catch (error) {
      console.error('Error deleting client:', error);
      toast.error(t('clients.deleteError'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBulkDelete = () => {
    if (selectedClients.length === 0) return;
    setShowBulkDeleteDialog(true);
  };

  const handleBulkDeleteConfirm = async () => {
    if (selectedClients.length === 0) return;
    
    setIsDeleting(true);
    try {
      await bulkDelete(selectedClients);
      toast.success(`Successfully deleted ${selectedClients.length} clients`);
      setSelectedClients([]);
      setShowBulkDeleteDialog(false);
      announce(`${selectedClients.length} clients deleted successfully`);
      refetch();
    } catch (error) {
      console.error('Error bulk deleting clients:', error);
      toast.error('Failed to delete clients', {
        description: 'An error occurred while deleting the selected clients'
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExport = async () => {
    try {
      // Export the currently filtered clients (client-side)
      const csvContent = convertClientsToCSV(clients);
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `clients-export-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast.success('Export completed', {
        description: `Exported ${clients.length} clients to CSV`
      });
    } catch (error) {
      console.error('Error exporting clients:', error);
      toast.error('Export failed', {
        description: 'Failed to export client data'
      });
    }
  };

  // Helper function to convert clients to CSV
  const convertClientsToCSV = (clients: Client[]): string => {
    if (!clients || clients.length === 0) {
      return 'No data available';
    }

    // Define CSV headers
    const headers = [
      'ID',
      'Name',
      'Email',
      'Phone',
      'Address',
      'City',
      'Postal Code',
      'Country',
      'ICE',
      'RC',
      'Created At',
      'Enterprise ID'
    ];

    // Create CSV content
    const csvRows = [headers.join(',')];

    clients.forEach(client => {
      const row = [
        escapeCSVField(client.id),
        escapeCSVField(client.name),
        escapeCSVField(client.email || ''),
        escapeCSVField(client.phone || ''),
        escapeCSVField(client.address || ''),
        escapeCSVField(client.city || ''),
        escapeCSVField(client.postalCode || ''),
        escapeCSVField(client.country || ''),
        escapeCSVField(client.ice || ''),
        escapeCSVField(client.rc || ''),
        escapeCSVField(client.createdAt ? new Date(client.createdAt).toISOString() : ''),
        escapeCSVField(client.enterpriseId || '')
      ];
      csvRows.push(row.join(','));
    });

    return csvRows.join('\n');
  };

  // Helper function to escape CSV fields
  const escapeCSVField = (field: string): string => {
    if (field === null || field === undefined) {
      return '';
    }
    
    const stringField = String(field);
    
    // If field contains comma, quote, or newline, wrap in quotes and escape internal quotes
    if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n')) {
      return `"${stringField.replace(/"/g, '""')}"`;
    }
    
    return stringField;
  };

  const handleRefresh = () => {
    refetch();
  };

  // Stable callback for selection changes
  const handleSelectionChange = useCallback((selectedRows: Client[]) => {
    setSelectedClients(selectedRows.map(row => row.id));
  }, []);

  // Stable key extractor function
  const keyExtractor = useCallback((row: Client) => row.id, []);

  const handleCloseForm = () => {
    setSelectedClient(null);
    setIsFormOpen(false);
    refetch(); // Refresh data after form operations
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1); // Reset to first page
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const handleSearch = (query: string) => {
    setSearchInput(query);
  };

  const clearFilters = () => {
    setFilters({});
    setSearchInput('');
    setSearchQuery('');
    setSelectedName('all');
    setSelectedEmail('all');
    setSelectedIce('all');
    setSelectedPhone('all');
    setCurrentPage(1);
  };

  // Get the appropriate date-fns locale based on the current language
  const getLocale = () => {
    switch (language) {
      case 'fr':
        return fr;
      // Add other locales as needed
      default:
        return undefined;
    }
  };

  // Define columns for the DataTable
  const columns: Column<Client>[] = [
    {
      header: t('clients.name'),
      accessorKey: 'name',
      sortable: true,
      cell: (row) => (
        <div 
          className="font-medium text-primary hover:underline cursor-pointer transition-colors"
          onClick={() => navigate(`/clients/${row.id}`)}
          role="button"
          tabIndex={0}
          onKeyPress={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              navigate(`/clients/${row.id}`);
            }
          }}
        >
          {row.name}
        </div>
      ),
    },
    {
      header: t('clients.ice'),
      accessorKey: 'ice',
      cell: (row) => {
        if (!row.ice) return <span className="text-muted-foreground">-</span>;
        
        const isCopied = copiedIce === row.ice;
        return (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleCopyIce(row.ice!)}
            className="h-auto p-1 font-mono text-xs hover:bg-muted/50 transition-colors"
            title={isCopied ? t('common.copied') || 'Copied!' : t('common.clickToCopy') || 'Click to copy'}
          >
            <span className="mr-1">{row.ice}</span>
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
      header: t('clients.email'),
      accessorKey: 'email',
      cell: (row) => row.email || '-',
    },
    {
      header: t('clients.phone'),
      accessorKey: 'phone',
      cell: (row) => row.phone || '-',
    },
    {
      header: t('clients.address'),
      accessorKey: 'address',
      cell: (row) => (
        <div className="max-w-[300px] truncate text-sm text-gray-600">
          {row.address || '-'}
        </div>
      ),
    },
    {
      header: t('clients.createdAt'),
      accessorKey: 'createdAt',
      cell: (row) => (
        <div className="text-sm">
          {format(new Date(row.createdAt), 'dd MMM yyyy', { locale: getLocale() })}
        </div>
      ),
      sortable: true,
    },
  ];

  // Define actions for the DataTable
  const actions: Action<Client>[] = [
    {
      label: t('common.view'),
      onClick: handleViewClient,
      icon: <Eye className="h-4 w-4" />,
    },
    {
      label: t('common.edit'),
      onClick: handleEditClient,
      icon: <Edit className="h-4 w-4" />,
    },
    {
      label: t('common.delete'),
      onClick: handleDeleteClient,
      icon: <Trash2 className="h-4 w-4" />,
    },
  ];


  // Error state
  if (error) {
    return (
      <div className="py-6">
          <div className="text-center p-8">
            <h2 className="text-2xl font-bold text-red-600 mb-4">Error Loading Clients</h2>
            <p className="text-gray-600 mb-4">{error.message}</p>
            <Button onClick={handleRefresh} variant="outline">
              <RefreshCw className="mr-2 h-4 w-4" />
              Try Again
            </Button>
          </div>
        </div>
    );
  }

  return (
    <div className="py-6 px-2 sm:px-4 lg:px-6 space-y-6 max-w-[1600px] mx-auto">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-2">
          <div className="flex-1">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
              {t('common.clients')}
            </h1>
            {user?.role === 'superadmin' && selectedEnterprise && (
              <p className="text-sm text-muted-foreground mt-2 flex items-center gap-1">
                <span className="opacity-70">Viewing clients for:</span>
                <span className="font-semibold text-primary">{selectedEnterprise.name}</span>
              </p>
            )}
            {(stats || isLoading) && (
              <div className="flex flex-wrap gap-6 mt-4">
                <StatsCard
                  label="Total"
                  value={stats?.total || 0}
                  isLoading={isLoading}
                  variant="default"
                />
                <StatsCard
                  label="Active"
                  value={stats?.active || 0}
                  isLoading={isLoading}
                  variant="success"
                />
                <StatsCard
                  label="New This Month"
                  value={stats?.newThisMonth || 0}
                  isLoading={isLoading}
                  variant="primary"
                  trend={stats?.newThisMonth ? ((stats.newThisMonth / (stats.total || 1)) * 100) : undefined}
                />
                {(searchQuery.trim() || (selectedName && selectedName !== 'all') || (selectedEmail && selectedEmail !== 'all') || (selectedIce && selectedIce !== 'all') || (selectedPhone && selectedPhone !== 'all')) && (
                  <StatsCard
                    label="Filtered Results"
                    value={`${clients.length} of ${allClients.length}`}
                    variant="primary"
                  />
                )}
              </div>
            )}
          </div>
          
          <div className="flex gap-2 sm:gap-3 self-end sm:self-auto">
            <Button 
              variant="outline" 
              onClick={handleRefresh} 
              disabled={isLoading}
              size="default"
              className="shadow-sm hover:shadow transition-shadow"
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            
            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
              <DialogTrigger asChild>
                <Button 
                  onClick={() => setSelectedClient(null)}
                  size="default"
                  className="shadow-sm hover:shadow-md transition-shadow"
                >
                  <PlusCircle className="mr-2 h-4 w-4" />
                  {t('clients.newClient')}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                  <DialogTitle>
                    {selectedClient ? t('clients.editClient') : t('clients.newClient')}
                  </DialogTitle>
                </DialogHeader>
                <ClientForm client={selectedClient} onClose={handleCloseForm} />
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Search and Filters Section */}
        <div className="bg-card rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
            <AdvancedSearch
              value={searchInput}
              onChange={handleSearch}
              clients={allClients}
              placeholder={t('clients.searchPlaceholder')}
              onClientSelect={handleViewClient}
            />
            
            <div className="flex gap-2 w-full sm:w-auto">
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className={`flex-1 sm:flex-initial shadow-sm border-gray-200 h-11 transition-all ${
                  showFilters ? 'bg-primary/5 border-primary/30 text-primary' : 'hover:bg-gray-50'
                }`}
              >
                <Filter className={`mr-2 h-4 w-4 ${showFilters ? 'text-primary' : ''}`} />
                <span>Filters</span>
                {(selectedName !== 'all' || selectedEmail !== 'all' || selectedIce !== 'all' || selectedPhone !== 'all') && (
                  <Badge variant="default" className="ml-2 h-5 px-1.5 text-xs">
                    {[selectedName, selectedEmail, selectedIce, selectedPhone].filter(f => f !== 'all').length}
                  </Badge>
                )}
              </Button>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="shadow-sm border-gray-200 h-11 px-3 hover:bg-gray-50 transition-all">
                    <MoreHorizontal className="h-4 w-4" />
                    <span className="sr-only">More actions</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuItem onClick={handleExport} disabled={isExporting} className="cursor-pointer">
                    <Download className="mr-2 h-4 w-4" />
                    {isExporting ? 'Exporting...' : 'Export CSV'}
                  </DropdownMenuItem>
                  {selectedClients.length > 0 && (
                    <DropdownMenuItem 
                      onClick={handleBulkDelete} 
                      disabled={isBulkDeleting}
                      className="text-red-600 cursor-pointer focus:text-red-700 focus:bg-red-50"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      {isBulkDeleting ? 'Deleting...' : `Delete ${selectedClients.length} selected`}
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Applied Filters Tags */}
          {(searchQuery.trim() || selectedName !== 'all' || selectedEmail !== 'all' || selectedIce !== 'all' || selectedPhone !== 'all') && (
            <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-gray-100">
              <span className="text-sm text-muted-foreground">Active filters:</span>
              {searchQuery.trim() && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  Search: {searchQuery}
                  <button
                    onClick={() => setSearchQuery('')}
                    className="ml-1 hover:bg-gray-200 rounded-full p-0.5"
                    aria-label="Remove search filter"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )}
              {selectedName !== 'all' && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  Name: {selectedName}
                  <button
                    onClick={() => setSelectedName('all')}
                    className="ml-1 hover:bg-gray-200 rounded-full p-0.5"
                    aria-label="Remove name filter"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )}
              {selectedEmail !== 'all' && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  Email: {selectedEmail}
                  <button
                    onClick={() => setSelectedEmail('all')}
                    className="ml-1 hover:bg-gray-200 rounded-full p-0.5"
                    aria-label="Remove email filter"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )}
              {selectedIce !== 'all' && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  ICE: {selectedIce}
                  <button
                    onClick={() => setSelectedIce('all')}
                    className="ml-1 hover:bg-gray-200 rounded-full p-0.5"
                    aria-label="Remove ICE filter"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )}
              {selectedPhone !== 'all' && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  Phone: {selectedPhone}
                  <button
                    onClick={() => setSelectedPhone('all')}
                    className="ml-1 hover:bg-gray-200 rounded-full p-0.5"
                    aria-label="Remove phone filter"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )}
            </div>
          )}

          {/* Advanced Filters */}
          {showFilters && (
            <div className="mt-5 pt-5 border-t border-gray-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                {/* Name Filter */}
                <SearchableDropdown
                  value={selectedName}
                  onValueChange={setSelectedName}
                  options={filterOptions.names}
                  placeholder={t('clients.allNames')}
                  label={t('clients.name')}
                  allText={t('clients.allNames')}
                  searchPlaceholder={t('clients.searchNames')}
                  emptyText={t('clients.noNamesFound')}
                  open={namePopoverOpen}
                  onOpenChange={setNamePopoverOpen}
                />

                {/* Email Filter */}
                <SearchableDropdown
                  value={selectedEmail}
                  onValueChange={setSelectedEmail}
                  options={filterOptions.emails}
                  placeholder={t('clients.allEmails')}
                  label={t('clients.email')}
                  allText={t('clients.allEmails')}
                  searchPlaceholder={t('clients.searchEmails')}
                  emptyText={t('clients.noEmailsFound')}
                  open={emailPopoverOpen}
                  onOpenChange={setEmailPopoverOpen}
                />

                {/* ICE Filter */}
                <SearchableDropdown
                  value={selectedIce}
                  onValueChange={setSelectedIce}
                  options={filterOptions.ices}
                  placeholder={t('clients.allIce')}
                  label={t('clients.ice')}
                  allText={t('clients.allIce')}
                  searchPlaceholder={t('clients.searchIce')}
                  emptyText={t('clients.noIceFound')}
                  open={icePopoverOpen}
                  onOpenChange={setIcePopoverOpen}
                />

                {/* Phone Filter */}
                <SearchableDropdown
                  value={selectedPhone}
                  onValueChange={setSelectedPhone}
                  options={filterOptions.phones}
                  placeholder={t('clients.allPhones')}
                  label={t('clients.phone')}
                  allText={t('clients.allPhones')}
                  searchPlaceholder={t('clients.searchPhones')}
                  emptyText={t('clients.noPhonesFound')}
                  open={phonePopoverOpen}
                  onOpenChange={setPhonePopoverOpen}
                />
              </div>

              {/* Clear Filters Button */}
              <div className="flex justify-end">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={clearFilters}
                  className="text-muted-foreground hover:text-gray-900 hover:bg-gray-100"
                >
                  Clear All Filters
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Batch Operations Banner */}
        {selectedClients.length > 0 && (
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl shadow-sm p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 dark:bg-blue-800 text-blue-700 dark:text-blue-200 rounded-full w-10 h-10 flex items-center justify-center font-bold text-sm">
                {selectedClients.length}
              </div>
              <div>
                <h3 className="font-semibold text-blue-900 dark:text-blue-100">
                  {selectedClients.length} {selectedClients.length === 1 ? 'client' : 'clients'} selected
                </h3>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  Choose an action to apply to selected items
                </p>
              </div>
            </div>
            
            <div className="flex gap-2 w-full sm:w-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExport}
                disabled={isExporting}
                className="flex-1 sm:flex-initial"
                aria-label={`Export ${selectedClients.length} selected clients`}
              >
                <Download className="mr-2 h-4 w-4" />
                Export Selected
              </Button>
              
              <Button
                variant="destructive"
                size="sm"
                onClick={handleBulkDelete}
                disabled={isBulkDeleting}
                className="flex-1 sm:flex-initial"
                aria-label={`Delete ${selectedClients.length} selected clients`}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                {isBulkDeleting ? 'Deleting...' : 'Delete Selected'}
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedClients([])}
                className="flex-shrink-0"
                aria-label="Clear selection"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Data Table / Mobile Cards */}
        {isLoading ? (
          <ClientTableSkeleton />
        ) : clients.length === 0 ? (
          <div className="bg-card rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            {(searchQuery.trim() || selectedName !== 'all' || selectedEmail !== 'all' || selectedIce !== 'all' || selectedPhone !== 'all') ? (
              <EmptyState
                type="no-filtered-results"
                title={t('clients.noFilteredResults') || 'No clients found'}
                description={t('clients.noFilteredResultsDescription') || 'Try adjusting your filters or search query'}
                action={{
                  label: t('common.clearFilters') || 'Clear Filters',
                  onClick: clearFilters,
                  variant: 'default'
                }}
              />
            ) : (
              <EmptyState
                type="no-data"
                title={t('clients.noClients') || 'No clients yet'}
                description={t('clients.noClientsDescription') || 'Get started by adding your first client'}
                action={{
                  label: t('clients.newClient') || 'New Client',
                  onClick: () => setIsFormOpen(true),
                  variant: 'default'
                }}
              />
            )}
          </div>
        ) : isMobileOrTablet ? (
          <div className="space-y-4">
            {clients.map((client) => (
              <ClientCard
                key={client.id}
                client={client}
                onView={handleViewClient}
                onEdit={handleEditClient}
                onDelete={handleDeleteClient}
                language={language}
              />
            ))}
          </div>
        ) : (
          <div className="bg-card rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <DataTable
              data={clients}
              columns={columns}
              actions={actions}
              isLoading={false}
              searchable={false} // We handle search with our custom search bar
              pagination={false} // We handle pagination separately
              keyExtractor={keyExtractor}
              onSelectionChange={handleSelectionChange}
            />
          </div>
        )}

        {/* Pagination Controls */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-card rounded-xl shadow-sm border border-gray-100 p-5">
            <div className="text-sm text-muted-foreground">
              Showing <span className="font-semibold text-gray-900">{((pagination.page - 1) * pagination.limit) + 1}</span> to{' '}
              <span className="font-semibold text-gray-900">{Math.min(pagination.page * pagination.limit, pagination.total)}</span> of{' '}
              <span className="font-semibold text-gray-900">{pagination.total}</span> clients
            </div>
            
            <div className="flex items-center gap-3">
              <select
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white hover:border-gray-300 focus:border-primary focus:ring-1 focus:ring-primary transition-all cursor-pointer"
              >
                <option value={10}>10 per page</option>
                <option value={20}>20 per page</option>
                <option value={50}>50 per page</option>
                <option value={100}>100 per page</option>
              </select>
              
              <div className="flex gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={!pagination.hasPrevious}
                  className="h-9 w-9 p-0 shadow-sm hover:shadow transition-all"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span className="sr-only">Previous page</span>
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
                        className={`h-9 w-9 p-0 transition-all ${
                          pageNum === pagination.page 
                            ? 'shadow-sm' 
                            : 'shadow-sm hover:shadow'
                        }`}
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
                  className="h-9 w-9 p-0 shadow-sm hover:shadow transition-all"
                >
                  <ChevronRight className="h-4 w-4" />
                  <span className="sr-only">Next page</span>
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Dialog */}
        <ConfirmationDialog
          open={!!clientToDelete}
          onOpenChange={(open) => !open && setClientToDelete(null)}
          onConfirm={handleDeleteConfirm}
          title={t('clients.confirmDelete')}
          description={clientToDelete ? `${t('clients.confirmDeleteMessage')} "${clientToDelete.name}"? ${t('clients.confirmDeleteWarning')}` : ''}
          confirmText={t('common.delete')}
          cancelText={t('common.cancel')}
          variant="destructive"
          isLoading={isDeleting}
        />

        {/* Bulk Delete Confirmation Dialog */}
        <ConfirmationDialog
          open={showBulkDeleteDialog}
          onOpenChange={setShowBulkDeleteDialog}
          onConfirm={handleBulkDeleteConfirm}
          title="Confirm Bulk Delete"
          description={`Are you sure you want to delete ${selectedClients.length} ${selectedClients.length === 1 ? 'client' : 'clients'}? This action cannot be undone.`}
          confirmText={`Delete ${selectedClients.length} ${selectedClients.length === 1 ? 'Client' : 'Clients'}`}
          cancelText="Cancel"
          variant="destructive"
          isLoading={isDeleting}
        />
      </div>
  );
};

export default ClientManagement;
