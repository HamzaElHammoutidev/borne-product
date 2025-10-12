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
  AlertTriangle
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
import { Invoice } from '@/shared/types/invoice';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { useAuth } from '@/context/AuthProvider';
import InvoiceForm from '@/components/InvoiceForm';
import InvoiceDetailsPopup from '@/components/invoice/InvoiceDetailsPopup';
import { DataTable, Column, Action } from '@/components/ui/data-table';
import { toast } from 'sonner';
import { useTranslation } from '@/context/TranslationContext';
import InvoiceDeleteModal from './components/InvoiceDeleteModal';
import { InvoiceSearchFilters } from '@/shared/types/invoice';

// SearchableDropdown Component for Invoice Management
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

const InvoiceManagement = () => {
  const { user } = useAuth();
  const { selectedEnterprise } = useSuperAdmin();
  const { t, language } = useTranslation();
  
  // State management
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = useState<Invoice | null>(null);
  const [isBulkDelete, setIsBulkDelete] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isDetailsPopupOpen, setIsDetailsPopupOpen] = useState(false);
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sortBy, setSortBy] = useState<'invoiceNumber' | 'issueDate' | 'dueDate' | 'totalAmount' | 'status' | 'createdAt' | 'priority'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<Partial<InvoiceSearchFilters>>({});
  const [copiedInvoiceNumber, setCopiedInvoiceNumber] = useState<string | null>(null);
  
  // Dropdown filter states
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedPriority, setSelectedPriority] = useState<string>('all');
  const [selectedCurrency, setSelectedCurrency] = useState<string>('all');
  const [selectedClient, setSelectedClient] = useState<string>('all');
  
  // Popover open states for searchable dropdowns
  const [statusPopoverOpen, setStatusPopoverOpen] = useState(false);
  const [priorityPopoverOpen, setPriorityPopoverOpen] = useState(false);
  const [currencyPopoverOpen, setCurrencyPopoverOpen] = useState(false);
  const [clientPopoverOpen, setClientPopoverOpen] = useState(false);

  // Search filters - convert to InvoiceQueryParams format
  const queryParams = useMemo(() => ({
    page: currentPage,
    limit: pageSize,
    sortBy,
    sortOrder,
    globalSearch: searchQuery,
    status: selectedStatus !== 'all' ? selectedStatus : undefined,
    priority: selectedPriority !== 'all' ? selectedPriority : undefined,
    currency: selectedCurrency !== 'all' ? selectedCurrency : undefined,
    clientId: selectedClient !== 'all' ? selectedClient : undefined,
    enterpriseId: user?.role === 'superadmin' && selectedEnterprise ? selectedEnterprise.id : undefined,
    ...filters,
  }), [currentPage, pageSize, sortBy, sortOrder, searchQuery, selectedStatus, selectedPriority, selectedCurrency, selectedClient, filters, user?.role, selectedEnterprise]);

  // Static data - no API calls
  const staticInvoices: Invoice[] = [
    {
      id: '1',
      invoiceNumber: '2024-FACT-00001',
      issueDate: '2024-01-15',
      dueDate: '2024-02-15',
      clientId: 'client1',
      client: { id: 'client1', name: 'Client 1', email: 'client1@example.com' },
      items: [{ 
        id: '1', 
        description: 'Service de développement', 
        quantity: 1, 
        unitPrice: 1500,
        taxRate: 20,
        lineTotal: 1500,
        vatAmount: 300,
        sortOrder: 1,
        createdAt: '2024-01-15T10:00:00Z'
      }],
      status: 'draft',
      priority: 'medium',
      currency: 'MAD' as any,
      totalAmount: 1800,
      paidAmount: 0,
      itemCount: 1,
      subtotal: 1500,
      totalVat: 300,
      notes: 'Facture pour services de développement',
      createdAt: '2024-01-15T10:00:00Z',
      updatedAt: '2024-01-15T10:00:00Z',
      enterpriseId: 'enterprise1',
      paymentTerms: '30 days',
      paymentMethod: 'bank_transfer',
      remainingAmount: 1800,
      payments: [],
      businessId: 'business1',
      createdBy: 'user1',
      version: 1
    },
    {
      id: '2',
      invoiceNumber: '2024-FACT-00002',
      issueDate: '2024-01-20',
      dueDate: '2024-02-20',
      clientId: 'client2',
      client: { id: 'client2', name: 'Client 2', email: 'client2@example.com' },
      items: [{ 
        id: '2', 
        description: 'Consultation', 
        quantity: 2, 
        unitPrice: 500,
        taxRate: 20,
        lineTotal: 1000,
        vatAmount: 200,
        sortOrder: 1,
        createdAt: '2024-01-20T14:30:00Z'
      }],
      status: 'sent',
      priority: 'high',
      currency: 'MAD' as any,
      totalAmount: 1200,
      paidAmount: 600,
      itemCount: 1,
      subtotal: 1000,
      totalVat: 200,
      notes: 'Facture pour consultation',
      createdAt: '2024-01-20T14:30:00Z',
      updatedAt: '2024-01-20T14:30:00Z',
      enterpriseId: 'enterprise1',
      paymentTerms: '30 days',
      paymentMethod: 'bank_transfer',
      remainingAmount: 600,
      payments: [],
      businessId: 'business1',
      createdBy: 'user1',
      version: 1
    }
  ];

  const allInvoices = staticInvoices;
  const safeAllInvoices = staticInvoices;
  const pagination = {
    page: 1,
    limit: 20,
    total: 2,
    totalPages: 1,
    hasPrevious: false,
    hasNext: false
  };
  const isLoading = false;
  const error = null;
  const stats = {
    total: 2,
    byStatus: { paid: 1, overdue: 0, draft: 1, sent: 1 },
    recentInvoices: 2
  };
  const isBulkOperating = false;
  const isExporting = false;

  // Extract unique values for dropdown filters
  const filterOptions = useMemo(() => {
    const statuses = [...new Set(safeAllInvoices.map(invoice => invoice.status).filter(Boolean))].sort() as string[];
    const priorities = [...new Set(safeAllInvoices.map(invoice => invoice.priority).filter(Boolean))].sort() as string[];
    const currencies = [...new Set(safeAllInvoices.map(invoice => invoice.currency).filter(Boolean))].sort() as string[];
    const clients = [...new Set(safeAllInvoices.map(invoice => invoice.client?.name).filter(Boolean))].sort() as string[];
    
    return { statuses, priorities, currencies, clients };
  }, [safeAllInvoices]);

  // Client-side search filtering (additional to server-side)
  const invoices = useMemo(() => {
    let filtered = safeAllInvoices;
    
    // Apply additional client-side filters if needed
    // Server-side filtering is already applied via searchFilters
    
    return filtered;
  }, [safeAllInvoices]);

  // Event handlers
  const handleViewInvoice = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setIsDetailsPopupOpen(true);
  };

  const handleEditInvoice = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setIsFormOpen(true);
  };

  const handleCloseDetailsPopup = () => {
    setIsDetailsPopupOpen(false);
    setSelectedInvoice(null);
  };

  const handleCopyInvoiceNumber = async (invoiceNumber: string) => {
    try {
      await navigator.clipboard.writeText(invoiceNumber);
      setCopiedInvoiceNumber(invoiceNumber);
      toast.success(t('common.copied') || 'Copied to clipboard');
      
      // Reset the copied state after 2 seconds
      setTimeout(() => {
        setCopiedInvoiceNumber(null);
      }, 2000);
    } catch (error) {
      toast.error(t('common.copyError') || 'Failed to copy');
    }
  };

  const handleDeleteInvoice = async (invoice: Invoice) => {
    setInvoiceToDelete(invoice);
    setIsBulkDelete(false);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async (invoice: Invoice) => {
    if (!invoice) return;
    
    try {
      // Static delete - just show success message
      console.log('Delete invoice:', invoice.id);
      toast.success(`Facture ${invoice.invoiceNumber} supprimée avec succès`);
    } catch (error) {
      console.error('Error deleting invoice:', error);
      toast.error('Erreur lors de la suppression de la facture');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedInvoices.length === 0) return;
    
    setInvoiceToDelete(null);
    setIsBulkDelete(true);
    setDeleteModalOpen(true);
  };

  const handleConfirmBulkDelete = async () => {
    try {
      // Static bulk delete - just show success message
      console.log('Bulk delete invoices:', selectedInvoices);
      setSelectedInvoices([]);
      toast.success(`${selectedInvoices.length} facture${selectedInvoices.length > 1 ? 's' : ''} supprimée${selectedInvoices.length > 1 ? 's' : ''} avec succès`);
    } catch (error) {
      console.error('Error bulk deleting invoices:', error);
      toast.error('Erreur lors de la suppression des factures');
    }
  };

  const handleBulkMarkAsPaid = async () => {
    if (selectedInvoices.length === 0) return;
    
    // Static bulk mark as paid - just show success message
    console.log('Bulk mark as paid:', selectedInvoices);
    setSelectedInvoices([]);
    toast.success(`${selectedInvoices.length} invoices marked as paid`);
  };

  const handleBulkArchive = async () => {
    if (selectedInvoices.length === 0) return;
    
    if (window.confirm(`Are you sure you want to archive ${selectedInvoices.length} invoices?`)) {
      // Static bulk archive - just show success message
      console.log('Bulk archive invoices:', selectedInvoices);
      setSelectedInvoices([]);
      toast.success(`${selectedInvoices.length} invoices archived successfully`);
    }
  };

  const handleExport = async () => {
    // Static export - just show success message
    console.log('Export invoices with params:', queryParams);
    toast.success('Export completed', {
      description: `Exported ${invoices.length} invoices`
    });
  };

  const handleRefresh = () => {
    // Static refresh - just show success message
    console.log('Refresh invoices');
    toast.success('Data refreshed');
  };

  // Stable callback for selection changes
  const handleSelectionChange = useCallback((selectedRows: Invoice[]) => {
    setSelectedInvoices(selectedRows.map(row => row.id));
  }, []);

  // Stable key extractor function
  const keyExtractor = useCallback((row: Invoice) => row.id, []);

  const handleCloseForm = () => {
    setSelectedInvoice(null);
    setIsFormOpen(false);
    // Static form close - no API refresh needed
    console.log('Form closed');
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
      setSortBy(field as typeof sortBy);
      setSortOrder('asc');
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const clearFilters = () => {
    setFilters({});
    setSearchQuery('');
    setSelectedStatus('all');
    setSelectedPriority('all');
    setSelectedCurrency('all');
    setSelectedClient('all');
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

  // Status badge component
  const getStatusBadge = (status: string) => {
    const statusConfig = {
      draft: { color: 'bg-gray-100 text-gray-800', icon: FileText, text: 'Draft' },
      sent: { color: 'bg-blue-100 text-blue-800', icon: Send, text: 'Sent' },
      paid: { color: 'bg-green-100 text-green-800', icon: CheckCircle, text: 'Paid' },
      overdue: { color: 'bg-red-100 text-red-800', icon: AlertTriangle, text: 'Overdue' },
      archived: { color: 'bg-purple-100 text-purple-800', icon: Archive, text: 'Archived' },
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

  // Priority badge component
  const getPriorityBadge = (priority: string) => {
    const priorityConfig = {
      low: { color: 'bg-green-100 text-green-800', text: 'Low' },
      medium: { color: 'bg-yellow-100 text-yellow-800', text: 'Medium' },
      high: { color: 'bg-orange-100 text-orange-800', text: 'High' },
      urgent: { color: 'bg-red-100 text-red-800', text: 'Urgent' },
    };

    const config = priorityConfig[priority as keyof typeof priorityConfig] || priorityConfig.medium;

    return (
      <Badge className={config.color}>
        {config.text}
      </Badge>
    );
  };

  // Define columns for the DataTable
  const columns: Column<Invoice>[] = [
    {
      header: 'Invoice #',
      accessorKey: 'invoiceNumber',
      sortable: true,
      cell: (row) => {
        const isCopied = copiedInvoiceNumber === row.invoiceNumber;
        return (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleCopyInvoiceNumber(row.invoiceNumber)}
            className="h-auto p-1 font-mono text-xs hover:bg-muted/50 transition-colors"
            title={isCopied ? t('common.copied') || 'Copied!' : t('common.clickToCopy') || 'Click to copy'}
          >
            <span className="mr-1">{row.invoiceNumber}</span>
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
      cell: (row) => (
        <div>
          <div className="font-medium">{row.client?.name || '-'}</div>
          {row.client?.email && (
            <div className="text-sm text-muted-foreground">{row.client.email}</div>
          )}
        </div>
      ),
      sortable: true,
    },
    {
      header: 'Issue Date',
      accessorKey: 'issueDate',
      cell: (row) => (
        <div className="text-sm">
          {format(new Date(row.issueDate), 'dd MMM yyyy', { locale: getLocale() })}
        </div>
      ),
      sortable: true,
    },
    {
      header: 'Due Date',
      accessorKey: 'dueDate',
      cell: (row) => {
        const isOverdue = row.dueDate && new Date(row.dueDate) < new Date() && row.status !== 'paid';
        return (
          <div className={`text-sm ${isOverdue ? 'text-red-600 font-medium' : ''}`}>
            {row.dueDate ? format(new Date(row.dueDate), 'dd MMM yyyy', { locale: getLocale() }) : '-'}
            {isOverdue && <Clock className="h-3 w-3 inline ml-1" />}
          </div>
        );
      },
      sortable: true,
    },
    {
      header: 'Amount',
      accessorKey: 'totalAmount',
      cell: (row) => (
        <div className="text-right">
          <div className="font-medium">
            {row.totalAmount?.toLocaleString('fr-FR', { 
              style: 'currency', 
              currency: row.currency || 'MAD' 
            }) || '-'}
          </div>
          {row.paidAmount && row.paidAmount > 0 && (
            <div className="text-sm text-muted-foreground">
              Paid: {row.paidAmount.toLocaleString('fr-FR', { 
                style: 'currency', 
                currency: row.currency || 'MAD' 
              })}
            </div>
          )}
        </div>
      ),
      sortable: true,
    },
    {
      header: 'Status',
      accessorKey: 'status',
      cell: (row) => getStatusBadge(row.status),
      sortable: true,
    },
    {
      header: 'Priority',
      accessorKey: 'priority',
      cell: (row) => row.priority ? getPriorityBadge(row.priority) : '-',
      sortable: true,
    },
    {
      header: 'Items',
      accessorKey: 'itemCount',
      cell: (row) => (
        <Badge variant="outline">
          {row.itemCount || row.items?.length || 0}
        </Badge>
      ),
    },
    {
      header: 'Created',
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
  const actions: Action<Invoice>[] = [
    {
      label: t('common.view'),
      onClick: handleViewInvoice,
      icon: <Eye className="h-4 w-4" />,
    },
    {
      label: t('common.edit'),
      onClick: handleEditInvoice,
      icon: <Edit className="h-4 w-4" />,
      isVisible: (invoice) => invoice.status !== 'archived',
    },
    {
      label: 'Mark as Paid',
      onClick: (invoice) => {
        console.log('Mark as paid:', invoice.id);
        toast.success('Invoice marked as paid');
      },
      icon: <CheckCircle className="h-4 w-4" />,
      isVisible: (invoice) => invoice.status !== 'paid' && invoice.status !== 'archived',
    },
    {
      label: 'Archive',
      onClick: (invoice) => {
        console.log('Archive invoice:', invoice.id);
        toast.success('Invoice archived');
      },
      icon: <Archive className="h-4 w-4" />,
      isVisible: (invoice) => invoice.status !== 'archived',
    },
    {
      label: t('common.delete'),
      onClick: handleDeleteInvoice,
      icon: <Trash2 className="h-4 w-4" />,
      isVisible: (invoice) => invoice.status !== 'archived',
    },
  ];

  // Error state
  if (error) {
    return (
      <div className="py-6">
          <div className="text-center p-8">
            <h2 className="text-2xl font-bold text-red-600 mb-4">Error Loading Invoices</h2>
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
            <h1 className="text-3xl font-bold">{t('common.invoices') || 'Invoices'}</h1>
            {user?.role === 'superadmin' && selectedEnterprise && (
              <p className="text-sm text-muted-foreground mt-1">
                Viewing invoices for: <span className="font-medium">{selectedEnterprise.name}</span>
              </p>
            )}
            {stats && (
              <div className="flex gap-4 mt-2 text-sm text-gray-600">
                <span>Total: {stats.total}</span>
                <span>Paid: {stats.byStatus?.paid || 0}</span>
                <span>Overdue: {stats.byStatus?.overdue || 0}</span>
                <span>Recent: {stats.recentInvoices}</span>
                {(searchQuery.trim() || (selectedStatus && selectedStatus !== 'all') || (selectedPriority && selectedPriority !== 'all') || (selectedCurrency && selectedCurrency !== 'all') || (selectedClient && selectedClient !== 'all')) && (
                  <span className="text-primary">
                    Filtered results: {invoices.length} of {safeAllInvoices.length}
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
                <Button onClick={() => setSelectedInvoice(null)}>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  {t('invoices.newInvoice') || 'New Invoice'}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {selectedInvoice ? t('invoices.editInvoice') || 'Edit Invoice' : t('invoices.newInvoice') || 'New Invoice'}
                  </DialogTitle>
                </DialogHeader>
                <InvoiceForm 
                  isEditing={!!selectedInvoice}
                  isDialogMode={true}
                  onComplete={handleCloseForm}
                />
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
                placeholder={t('invoices.searchPlaceholder') || 'Search invoices...'}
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
                  {selectedInvoices.length > 0 && (
                    <>
                      <DropdownMenuItem 
                        onClick={handleBulkMarkAsPaid} 
                        disabled={isBulkOperating}
                        className="text-green-600"
                      >
                        <CheckCircle className="mr-2 h-4 w-4" />
                        {isBulkOperating ? 'Marking as paid...' : `Mark ${selectedInvoices.length} as paid`}
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={handleBulkArchive} 
                        disabled={isBulkOperating}
                        className="text-purple-600"
                      >
                        <Archive className="mr-2 h-4 w-4" />
                        {isBulkOperating ? 'Archiving...' : `Archive ${selectedInvoices.length} selected`}
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={handleBulkDelete} 
                        disabled={isBulkOperating}
                        className="text-red-600"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        {isBulkOperating ? 'Deleting...' : `Delete ${selectedInvoices.length} selected`}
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
                placeholder={t('invoices.allStatuses') || 'All Statuses'}
                label={t('invoices.status') || 'Status'}
                allText={t('invoices.allStatuses') || 'All Statuses'}
                searchPlaceholder={t('invoices.searchStatuses') || 'Search statuses...'}
                emptyText={t('invoices.noStatusesFound') || 'No statuses found'}
                open={statusPopoverOpen}
                onOpenChange={setStatusPopoverOpen}
              />

              {/* Priority Filter */}
              <SearchableDropdown
                value={selectedPriority}
                onValueChange={setSelectedPriority}
                options={filterOptions.priorities}
                placeholder={t('invoices.allPriorities') || 'All Priorities'}
                label={t('invoices.priority') || 'Priority'}
                allText={t('invoices.allPriorities') || 'All Priorities'}
                searchPlaceholder={t('invoices.searchPriorities') || 'Search priorities...'}
                emptyText={t('invoices.noPrioritiesFound') || 'No priorities found'}
                open={priorityPopoverOpen}
                onOpenChange={setPriorityPopoverOpen}
              />

              {/* Currency Filter */}
              <SearchableDropdown
                value={selectedCurrency}
                onValueChange={setSelectedCurrency}
                options={filterOptions.currencies}
                placeholder={t('invoices.allCurrencies') || 'All Currencies'}
                label={t('invoices.currency') || 'Currency'}
                allText={t('invoices.allCurrencies') || 'All Currencies'}
                searchPlaceholder={t('invoices.searchCurrencies') || 'Search currencies...'}
                emptyText={t('invoices.noCurrenciesFound') || 'No currencies found'}
                open={currencyPopoverOpen}
                onOpenChange={setCurrencyPopoverOpen}
              />

              {/* Client Filter */}
              <SearchableDropdown
                value={selectedClient}
                onValueChange={setSelectedClient}
                options={filterOptions.clients}
                placeholder={t('invoices.allClients') || 'All Clients'}
                label={t('invoices.client') || 'Client'}
                allText={t('invoices.allClients') || 'All Clients'}
                searchPlaceholder={t('invoices.searchClients') || 'Search clients...'}
                emptyText={t('invoices.noClientsFound') || 'No clients found'}
                open={clientPopoverOpen}
                onOpenChange={setClientPopoverOpen}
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
            data={invoices}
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
              {pagination.total} invoices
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

        {/* Invoice Details Popup */}
        <InvoiceDetailsPopup
          invoice={selectedInvoice}
          isOpen={isDetailsPopupOpen}
          onClose={handleCloseDetailsPopup}
          onEdit={handleEditInvoice}
        />
        {/* Delete Confirmation Modal */}
        <InvoiceDeleteModal
          open={deleteModalOpen}
          onOpenChange={setDeleteModalOpen}
          onConfirm={isBulkDelete ? handleConfirmBulkDelete : handleConfirmDelete}
          invoice={invoiceToDelete}
          isBulk={isBulkDelete}
          selectedCount={selectedInvoices.length}
        />
      </div>
  );
};

export default InvoiceManagement;
