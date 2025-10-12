/**
 * Enhanced Client Management Implementation Example
 * 
 * Demonstrates enterprise-level patterns:
 * - Optimized pagination with automatic prefetching
 * - Intelligent row-level prefetching on hover
 * - Debounced search with caching
 * - Optimistic updates
 * - Error boundaries
 * - Rate limit handling
 */

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { format } from 'date-fns';
import { 
  PlusCircle, 
  Edit, 
  Trash2, 
  Search, 
  Download, 
  RefreshCw,
  Eye,
  MoreHorizontal,
  AlertCircle
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { DataTable, Column, Action } from '@/components/ui/data-table';
import { toast } from 'sonner';
import { useTranslation } from '@/context/TranslationContext';
import { Client } from '@/shared/types/client';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

// Enterprise API Infrastructure
import { 
  useOptimizedClientManagement,
  usePrefetching,
  useQueryInvalidation
} from '@/shared/infrastructure/api/queryOrchestrator';
import { 
  useClients, 
  useClientStats, 
  useBulkClientOperations, 
  useClientExport
} from '@/shared/hooks/useClients';
import { ApiErrorBoundary } from '@/shared/components/errors/ApiErrorBoundary';
import { rateLimiter } from '@/shared/infrastructure/api/rateLimiter';
import { requestQueue } from '@/shared/infrastructure/api/requestQueue';
import { apiMonitor } from '@/shared/infrastructure/api/apiMonitor';

// Debounce hook for search
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

/**
 * Enhanced Client Row with Prefetching
 */
const ClientRowWithPrefetch: React.FC<{
  client: Client;
  onEdit: (client: Client) => void;
  onDelete: (id: string) => void;
  onView: (client: Client) => void;
}> = ({ client, onEdit, onDelete, onView }) => {
  const { prefetchClient } = usePrefetching();
  
  return (
    <tr 
      className="hover:bg-muted/50 transition-colors cursor-pointer"
      onMouseEnter={() => prefetchClient(client.id)}
      onClick={() => onView(client)}
    >
      <td className="px-4 py-3">{client.name}</td>
      <td className="px-4 py-3">{client.email}</td>
      <td className="px-4 py-3">{client.phone || '-'}</td>
      <td className="px-4 py-3">{client.ice || '-'}</td>
      <td className="px-4 py-3">
        <Badge variant={client.isActive ? 'default' : 'secondary'}>
          {client.isActive ? 'Active' : 'Inactive'}
        </Badge>
      </td>
      <td className="px-4 py-3">
        {format(new Date(client.createdAt), 'MMM dd, yyyy')}
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center space-x-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onView(client);
            }}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(client);
            }}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(client.id);
            }}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </td>
    </tr>
  );
};

/**
 * Rate Limit Indicator
 */
const RateLimitIndicator: React.FC = () => {
  const [rateLimitStatus, setRateLimitStatus] = useState<any>(null);
  
  useEffect(() => {
    const interval = setInterval(() => {
      const status = rateLimiter.getStatus('/api/clients', 'GET');
      setRateLimitStatus(status);
    }, 1000);
    
    return () => clearInterval(interval);
  }, []);
  
  if (!rateLimitStatus || rateLimitStatus.remaining > rateLimitStatus.limit * 0.2) {
    return null;
  }
  
  return (
    <Alert className="mb-4">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Rate Limit Warning</AlertTitle>
      <AlertDescription>
        {rateLimitStatus.remaining} of {rateLimitStatus.limit} requests remaining.
        Resets at {new Date(rateLimitStatus.resetAt).toLocaleTimeString()}
      </AlertDescription>
    </Alert>
  );
};

/**
 * Offline Queue Status
 */
const OfflineQueueStatus: React.FC = () => {
  const [queueStats, setQueueStats] = useState(requestQueue.getStats());
  const [isOnline, setIsOnline] = useState(requestQueue.isConnectionOnline());
  
  useEffect(() => {
    const interval = setInterval(() => {
      setQueueStats(requestQueue.getStats());
      setIsOnline(requestQueue.isConnectionOnline());
    }, 2000);
    
    return () => clearInterval(interval);
  }, []);
  
  if (isOnline && queueStats.pending === 0 && queueStats.failed === 0) {
    return null;
  }
  
  return (
    <Alert className={isOnline ? 'mb-4' : 'mb-4 border-yellow-500'}>
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>
        {isOnline ? 'Queue Status' : 'Offline Mode'}
      </AlertTitle>
      <AlertDescription>
        {!isOnline && <p className="font-medium mb-2">You're currently offline. Changes will be synced when connection is restored.</p>}
        <div className="flex items-center space-x-4 text-sm">
          <span>Pending: {queueStats.pending}</span>
          <span>Processing: {queueStats.processing}</span>
          {queueStats.failed > 0 && (
            <>
              <span className="text-destructive">Failed: {queueStats.failed}</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => requestQueue.retryFailed()}
              >
                Retry Failed
              </Button>
            </>
          )}
        </div>
      </AlertDescription>
    </Alert>
  );
};

/**
 * Enhanced Client Management Component
 */
const EnhancedClientManagement: React.FC = () => {
  const { t } = useTranslation();
  
  // State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  
  // Debounce search query (300ms delay)
  const debouncedSearchQuery = useDebounce(searchQuery, 300);
  
  // Use optimized client management hook with automatic prefetching
  const { data: response, isLoading, error, refetch } = useOptimizedClientManagement({
    page: currentPage,
    limit: pageSize,
    searchQuery: debouncedSearchQuery,
    sortBy,
    sortOrder,
  });
  
  // Additional hooks
  const { data: stats } = useClientStats();
  const { bulkDelete, isBulkDeleting } = useBulkClientOperations();
  const { exportClients, isExporting } = useClientExport();
  const { invalidateClients } = useQueryInvalidation();
  const { prefetchNextPage } = usePrefetching();
  
  const clients = response?.data || [];
  const pagination = response?.pagination;
  
  // Prefetch next page when user scrolls or approaches end
  useEffect(() => {
    if (pagination?.hasNext) {
      const timer = setTimeout(() => {
        prefetchNextPage('clients', currentPage, {
          page: currentPage + 1,
          limit: pageSize,
          searchQuery: debouncedSearchQuery,
          sortBy,
          sortOrder,
        });
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [currentPage, pageSize, debouncedSearchQuery, sortBy, sortOrder, pagination]);
  
  // Handlers
  const handleEdit = useCallback((client: Client) => {
    // Open edit modal/form
    console.log('Edit client:', client);
  }, []);
  
  const handleDelete = useCallback(async (id: string) => {
    if (!confirm('Are you sure you want to delete this client?')) return;
    
    try {
      // Delete will use optimistic update from useClients hook
      const { deleteClient } = useClients();
      await deleteClient(id);
    } catch (err) {
      toast.error('Failed to delete client');
    }
  }, []);
  
  const handleView = useCallback((client: Client) => {
    // Open view modal/page
    console.log('View client:', client);
  }, []);
  
  const handleBulkDelete = useCallback(async () => {
    if (selectedClients.length === 0) {
      toast.error('No clients selected');
      return;
    }
    
    if (!confirm(`Delete ${selectedClients.length} clients?`)) return;
    
    try {
      await bulkDelete(selectedClients);
      setSelectedClients([]);
      invalidateClients();
    } catch (err) {
      toast.error('Bulk delete failed');
    }
  }, [selectedClients, bulkDelete, invalidateClients]);
  
  const handleExport = useCallback(async () => {
    try {
      const blob = await exportClients({
        searchQuery: debouncedSearchQuery,
        sortBy,
        sortOrder,
      });
      
      // Download file
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `clients_${new Date().toISOString()}.csv`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('Export failed');
    }
  }, [debouncedSearchQuery, sortBy, sortOrder, exportClients]);
  
  // Loading state
  if (isLoading && !clients.length) {
    return (
      <div className="container mx-auto py-6">
        <div className="space-y-4">
          <div className="h-10 bg-muted animate-pulse rounded" />
          <div className="h-64 bg-muted animate-pulse rounded" />
        </div>
      </div>
    );
  }
  
  // Error state
  if (error) {
    return (
      <div className="container mx-auto py-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error Loading Clients</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
        <Button onClick={() => refetch()} className="mt-4">
          <RefreshCw className="mr-2 h-4 w-4" />
          Retry
        </Button>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">{t('common.clients')}</h1>
          <p className="text-muted-foreground">
            {pagination?.total || 0} total clients
            {stats && ` • ${stats.active || 0} active`}
          </p>
        </div>
        <Button onClick={() => console.log('Add client')}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Client
        </Button>
      </div>
      
      {/* Status Indicators */}
      <RateLimitIndicator />
      <OfflineQueueStatus />
      
      {/* Toolbar */}
      <div className="flex items-center justify-between space-x-4">
        <div className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search clients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          {searchQuery && (
            <p className="text-xs text-muted-foreground mt-1">
              {isLoading ? 'Searching...' : `${clients.length} results`}
            </p>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          {selectedClients.length > 0 && (
            <Button
              variant="destructive"
              onClick={handleBulkDelete}
              disabled={isBulkDeleting}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete ({selectedClients.length})
            </Button>
          )}
          
          <Button
            variant="outline"
            onClick={handleExport}
            disabled={isExporting}
          >
            <Download className="mr-2 h-4 w-4" />
            {isExporting ? 'Exporting...' : 'Export'}
          </Button>
          
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>
      
      {/* Client Table */}
      <div className="border rounded-lg">
        <table className="w-full">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left">
                <input
                  type="checkbox"
                  checked={selectedClients.length === clients.length}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedClients(clients.map(c => c.id));
                    } else {
                      setSelectedClients([]);
                    }
                  }}
                />
              </th>
              <th className="px-4 py-3 text-left cursor-pointer hover:bg-muted" onClick={() => {
                setSortBy('name');
                setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
              }}>
                Name {sortBy === 'name' && (sortOrder === 'asc' ? '↑' : '↓')}
              </th>
              <th className="px-4 py-3 text-left">Email</th>
              <th className="px-4 py-3 text-left">Phone</th>
              <th className="px-4 py-3 text-left">ICE</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-left cursor-pointer hover:bg-muted" onClick={() => {
                setSortBy('createdAt');
                setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
              }}>
                Created {sortBy === 'createdAt' && (sortOrder === 'asc' ? '↑' : '↓')}
              </th>
              <th className="px-4 py-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {clients.map(client => (
              <ClientRowWithPrefetch
                key={client.id}
                client={client}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onView={handleView}
              />
            ))}
          </tbody>
        </table>
        
        {clients.length === 0 && !isLoading && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">
              {searchQuery ? 'No clients found matching your search' : 'No clients yet'}
            </p>
          </div>
        )}
      </div>
      
      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {(currentPage - 1) * pageSize + 1} to{' '}
            {Math.min(currentPage * pageSize, pagination.total)} of{' '}
            {pagination.total} clients
          </p>
          
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={!pagination.hasPrevious || isLoading}
            >
              Previous
            </Button>
            
            <span className="text-sm">
              Page {currentPage} of {pagination.totalPages}
            </span>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(p => p + 1)}
              disabled={!pagination.hasNext || isLoading}
            >
              Next
            </Button>
          </div>
        </div>
      )}
      
      {/* Performance Metrics (Dev Only) */}
      {import.meta.env.DEV && (
        <details className="mt-8">
          <summary className="cursor-pointer text-sm font-medium mb-2">
            API Performance Metrics
          </summary>
          <pre className="text-xs bg-muted p-4 rounded-md overflow-auto max-h-64">
            {JSON.stringify(apiMonitor.getPerformanceSummary(), null, 2)}
          </pre>
        </details>
      )}
    </div>
  );
};

/**
 * Export with Error Boundary
 */
export default function ClientManagementWithErrorBoundary() {
  return (
    <ApiErrorBoundary showDetails={import.meta.env.DEV}>
      <EnhancedClientManagement />
    </ApiErrorBoundary>
  );
}
