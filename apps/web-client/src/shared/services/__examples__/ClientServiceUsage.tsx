/**
 * ClientService Usage Examples
 * 
 * This file demonstrates how to use the comprehensive ClientService
 * with all its enterprise-level features including pagination, search,
 * filtering, bulk operations, and multi-tenancy support.
 */

import React, { useState, useEffect } from 'react';
import { 
  useClients, 
  useClientStats, 
  useClientSearch, 
  useBulkClientOperations, 
  useClientExport 
} from '@/shared/hooks/useClients';
import { 
  ClientQueryParamsType, 
  ClientPaginatedResponse, 
  ClientStatsType 
} from '@/shared/services/clientService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Search, Download, Plus, Trash2, Edit } from 'lucide-react';

/**
 * Example 1: Basic Client List with Pagination
 */
export const ClientListExample: React.FC = () => {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const queryParams: ClientQueryParamsType = {
    page,
    limit,
    sortBy,
    sortOrder,
  };

  const { clientsQuery } = useClients(queryParams);
  const { data: response, isLoading, error } = clientsQuery;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading clients...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center p-8 text-red-600">
        Error loading clients: {error.message}
      </div>
    );
  }

  const clients = response?.data || [];
  const pagination = response?.pagination;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Clients</h2>
        <div className="flex gap-2">
          <select 
            value={sortBy} 
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 border rounded"
          >
            <option value="createdAt">Created Date</option>
            <option value="name">Name</option>
            <option value="email">Email</option>
          </select>
          <select 
            value={sortOrder} 
            onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
            className="px-3 py-2 border rounded"
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4">
        {clients.map((client) => (
          <Card key={client.id}>
            <CardContent className="p-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold">{client.name}</h3>
                  <p className="text-sm text-gray-600">{client.email}</p>
                  {client.ice && <Badge variant="secondary">ICE: {client.ice}</Badge>}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline">
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="outline">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Pagination Controls */}
      {pagination && (
        <div className="flex justify-between items-center">
          <div className="text-sm text-gray-600">
            Showing {clients.length} of {pagination.total} clients
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              disabled={!pagination.hasPrevious}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <span className="px-3 py-2">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <Button 
              variant="outline" 
              disabled={!pagination.hasNext}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Example 2: Advanced Search and Filtering
 */
export const ClientSearchExample: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<ClientQueryParamsType>({
    name: '',
    email: '',
    ice: '',
    createdAfter: '',
    createdBefore: '',
  });

  const queryParams: ClientQueryParamsType = {
    ...filters,
    query: searchQuery,
    limit: 50,
  };

  const { clientsQuery } = useClients(queryParams);
  const { data: response, isLoading } = clientsQuery;

  const clients = response?.data || [];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Search & Filter Clients</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search clients by name, email, or ICE..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Advanced Filters */}
          <div className="grid grid-cols-2 gap-4">
            <Input
              placeholder="Filter by name"
              value={filters.name || ''}
              onChange={(e) => setFilters({ ...filters, name: e.target.value })}
            />
            <Input
              placeholder="Filter by email"
              value={filters.email || ''}
              onChange={(e) => setFilters({ ...filters, email: e.target.value })}
            />
            <Input
              placeholder="Filter by ICE"
              value={filters.ice || ''}
              onChange={(e) => setFilters({ ...filters, ice: e.target.value })}
            />
            <Input
              type="date"
              placeholder="Created after"
              value={filters.createdAfter || ''}
              onChange={(e) => setFilters({ ...filters, createdAfter: e.target.value })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Search Results */}
      <div className="space-y-2">
        {isLoading ? (
          <div className="flex items-center justify-center p-4">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="ml-2">Searching...</span>
          </div>
        ) : (
          <>
            <div className="text-sm text-gray-600">
              Found {clients.length} clients
            </div>
            {clients.map((client) => (
              <Card key={client.id}>
                <CardContent className="p-3">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="font-medium">{client.name}</h4>
                      <p className="text-sm text-gray-600">{client.email}</p>
                    </div>
                    <Badge variant="outline">
                      {new Date(client.createdAt).toLocaleDateString()}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </>
        )}
      </div>
    </div>
  );
};

/**
 * Example 3: Client Statistics Dashboard
 */
export const ClientStatsExample: React.FC = () => {
  const { data: stats, isLoading, error } = useClientStats();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading statistics...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center p-8 text-red-600">
        Error loading statistics: {error.message}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <Card>
        <CardContent className="p-4">
          <div className="text-2xl font-bold">{stats?.total || 0}</div>
          <div className="text-sm text-gray-600">Total Clients</div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <div className="text-2xl font-bold">{stats?.active || 0}</div>
          <div className="text-sm text-gray-600">Active Clients</div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <div className="text-2xl font-bold">{stats?.newThisMonth || 0}</div>
          <div className="text-sm text-gray-600">New This Month</div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <div className="text-2xl font-bold">{stats?.newThisWeek || 0}</div>
          <div className="text-sm text-gray-600">New This Week</div>
        </CardContent>
      </Card>
    </div>
  );
};

/**
 * Example 4: Bulk Operations
 */
export const BulkOperationsExample: React.FC = () => {
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const { bulkDelete, isBulkDeleting } = useBulkClientOperations();
  const { exportClients, isExporting } = useClientExport();

  const handleBulkDelete = async () => {
    if (selectedClients.length === 0) return;
    
    if (window.confirm(`Are you sure you want to delete ${selectedClients.length} clients?`)) {
      try {
        await bulkDelete(selectedClients);
        setSelectedClients([]);
      } catch (error) {
        console.error('Bulk delete failed:', error);
      }
    }
  };

  const handleExport = async () => {
    try {
      const blob = await exportClients({});
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'clients-export.csv';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Bulk Operations</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleExport}
            disabled={isExporting}
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Download className="h-4 w-4 mr-2" />
            )}
            Export All Clients
          </Button>
          
          <Button
            variant="destructive"
            onClick={handleBulkDelete}
            disabled={selectedClients.length === 0 || isBulkDeleting}
          >
            {isBulkDeleting ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Trash2 className="h-4 w-4 mr-2" />
            )}
            Delete Selected ({selectedClients.length})
          </Button>
        </div>
        
        <div className="text-sm text-gray-600">
          Select clients from the list above to perform bulk operations
        </div>
      </CardContent>
    </Card>
  );
};

/**
 * Example 5: Multi-Tenant Support (Superadmin)
 */
export const MultiTenantExample: React.FC = () => {
  const [selectedEnterprise, setSelectedEnterprise] = useState<string>('');
  
  const queryParams: ClientQueryParamsType = {
    enterpriseId: selectedEnterprise,
    limit: 20,
  };

  const { clientsQuery } = useClients(queryParams);
  const { data: response, isLoading } = clientsQuery;

  const clients = response?.data || [];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Multi-Tenant Client Management</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Select Enterprise
              </label>
              <select
                value={selectedEnterprise}
                onChange={(e) => setSelectedEnterprise(e.target.value)}
                className="w-full px-3 py-2 border rounded"
              >
                <option value="">All Enterprises</option>
                <option value="enterprise-1">Enterprise 1</option>
                <option value="enterprise-2">Enterprise 2</option>
                <option value="enterprise-3">Enterprise 3</option>
              </select>
            </div>
            
            {selectedEnterprise && (
              <div className="text-sm text-gray-600">
                Viewing clients for: {selectedEnterprise}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {isLoading ? (
          <div className="flex items-center justify-center p-4">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="ml-2">Loading clients...</span>
          </div>
        ) : (
          <>
            <div className="text-sm text-gray-600">
              Found {clients.length} clients
            </div>
            {clients.map((client) => (
              <Card key={client.id}>
                <CardContent className="p-3">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="font-medium">{client.name}</h4>
                      <p className="text-sm text-gray-600">{client.email}</p>
                    </div>
                    <Badge variant="outline">
                      {client.enterpriseId}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </>
        )}
      </div>
    </div>
  );
};

/**
 * Complete Example Component
 */
export const ClientServiceCompleteExample: React.FC = () => {
  const [activeTab, setActiveTab] = useState('list');

  const tabs = [
    { id: 'list', label: 'Client List', component: ClientListExample },
    { id: 'search', label: 'Search & Filter', component: ClientSearchExample },
    { id: 'stats', label: 'Statistics', component: ClientStatsExample },
    { id: 'bulk', label: 'Bulk Operations', component: BulkOperationsExample },
    { id: 'multi-tenant', label: 'Multi-Tenant', component: MultiTenantExample },
  ];

  const ActiveComponent = tabs.find(tab => tab.id === activeTab)?.component;

  return (
    <div className="space-y-6">
      <div className="border-b">
        <nav className="flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      <div>
        {ActiveComponent && <ActiveComponent />}
      </div>
    </div>
  );
};

export default ClientServiceCompleteExample;
