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
  ChevronDown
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
import { Client } from '@/shared/types/client';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { useAuth } from '@/context/AuthProvider';
import ClientForm from '@/components/ClientForm';
import ClientDetailsPopup from '@/components/ClientDetailsPopup';
import { DataTable, Column, Action } from '@/components/ui/data-table';
import { toast } from 'sonner';
import { useTranslation } from '@/context/TranslationContext';
import { 
  useClients, 
  useClientStats, 
  useBulkClientOperations, 
  useClientExport
} from '@/shared/hooks/useClients';
import { ClientQueryParamsType } from '@/shared/services/clientService';
import encryptedClientService from '@/shared/services/encryptedClientService';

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
  const { user } = useAuth();
  const { selectedEnterprise } = useSuperAdmin();
  const { t, language } = useTranslation();
  
  // State management
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isDetailsPopupOpen, setIsDetailsPopupOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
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

  // Query parameters (without search query for client-side filtering)
  const queryParams: ClientQueryParamsType = useMemo(() => ({
    page: currentPage,
    limit: pageSize,
    sortBy,
    sortOrder,
    enterpriseId: user?.role === 'superadmin' && selectedEnterprise ? selectedEnterprise.id : undefined,
    ...filters,
  }), [currentPage, pageSize, sortBy, sortOrder, user?.role, selectedEnterprise, filters]);

  // Hooks
  const { clientsQuery } = useClients(queryParams);
  const { data: stats } = useClientStats(queryParams.enterpriseId);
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

  // Event handlers
  const handleViewClient = (client: Client) => {
    setSelectedClient(client);
    setIsDetailsPopupOpen(true);
  };

  const handleEditClient = (client: Client) => {
    setSelectedClient(client);
    setIsFormOpen(true);
  };

  const handleCloseDetailsPopup = () => {
    setIsDetailsPopupOpen(false);
    setSelectedClient(null);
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

  const handleDeleteClient = async (client: Client) => {
    if (window.confirm(`Are you sure you want to delete client "${client.name}"?`)) {
      try {
        // Use the new service method
        await encryptedClientService.deleteClient(client.id);
        toast.success('Client deleted successfully');
        refetch();
      } catch (error) {
        console.error('Error deleting client:', error);
        toast.error('Error deleting client');
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedClients.length === 0) return;
    
    if (window.confirm(`Are you sure you want to delete ${selectedClients.length} clients?`)) {
      try {
        await bulkDelete(selectedClients);
        setSelectedClients([]);
        refetch();
      } catch (error) {
        console.error('Error bulk deleting clients:', error);
      }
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
    setSearchQuery(query);
  };

  const clearFilters = () => {
    setFilters({});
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
        <div className="font-medium">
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
    <div className="py-6 space-y-6">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">{t('common.clients')}</h1>
            {user?.role === 'superadmin' && selectedEnterprise && (
              <p className="text-sm text-muted-foreground mt-1">
                Viewing clients for: <span className="font-medium">{selectedEnterprise.name}</span>
              </p>
            )}
            {stats && (
              <div className="flex gap-4 mt-2 text-sm text-gray-600">
                <span>Total: {stats.total}</span>
                <span>Active: {stats.active}</span>
                <span>New this month: {stats.newThisMonth}</span>
                {(searchQuery.trim() || (selectedName && selectedName !== 'all') || (selectedEmail && selectedEmail !== 'all') || (selectedIce && selectedIce !== 'all') || (selectedPhone && selectedPhone !== 'all')) && (
                  <span className="text-primary">
                    Filtered results: {clients.length} of {allClients.length}
                  </span>
                )}
              </div>
            )}
          </div>
          
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleRefresh} disabled={isLoading}>
              <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            
            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => setSelectedClient(null)}>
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
        <div className="bg-card rounded-lg shadow-sm p-4">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder={t('clients.searchPlaceholder')}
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
                Filters
              </Button>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={handleExport} disabled={isExporting}>
                    <Download className="mr-2 h-4 w-4" />
                    {isExporting ? 'Exporting...' : 'Export CSV'}
                  </DropdownMenuItem>
                  {selectedClients.length > 0 && (
                    <DropdownMenuItem 
                      onClick={handleBulkDelete} 
                      disabled={isBulkDeleting}
                      className="text-red-600"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      {isBulkDeleting ? 'Deleting...' : `Delete ${selectedClients.length} selected`}
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Advanced Filters */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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

              {/* Clear Filters Button */}
              <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  Clear All Filters
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Data Table */}
        <div className="bg-card rounded-lg shadow-sm overflow-hidden">
          <DataTable
            data={clients}
            columns={columns}
            actions={actions}
            isLoading={isLoading}
            searchable={false} // We handle search with our custom search bar
            pagination={false} // We handle pagination separately
            keyExtractor={keyExtractor}
            onSelectionChange={handleSelectionChange}
          />
        </div>

        {/* Pagination Controls */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-card rounded-lg shadow-sm p-4">
            <div className="text-sm text-gray-600">
              Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
              {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
              {pagination.total} clients
            </div>
            
            <div className="flex items-center gap-2">
              <select
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                className="px-3 py-1 border rounded text-sm"
              >
                <option value={10}>10 per page</option>
                <option value={20}>20 per page</option>
                <option value={50}>50 per page</option>
                <option value={100}>100 per page</option>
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

        {/* Client Details Popup */}
        <ClientDetailsPopup
          client={selectedClient}
          isOpen={isDetailsPopupOpen}
          onClose={handleCloseDetailsPopup}
          onEdit={handleEditClient}
        />
      </div>
  );
};

export default ClientManagement;
