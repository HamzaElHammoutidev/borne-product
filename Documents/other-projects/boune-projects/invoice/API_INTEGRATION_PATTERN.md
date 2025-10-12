# API Integration Pattern Documentation

## Overview
This document provides a comprehensive guide on how APIs are integrated in the BizSecure Portal, using the **Clients** page as a reference implementation. This pattern should be replicated across all other pages for consistency and maintainability.

---

## Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [Layer-by-Layer Breakdown](#layer-by-layer-breakdown)
3. [Data Flow](#data-flow)
4. [Implementation Details](#implementation-details)
5. [Best Practices](#best-practices)
6. [Code Examples](#code-examples)

---

## Architecture Overview

The API integration follows a **5-layer architecture**:

```
┌─────────────────────────────────────────────┐
│  1. PRESENTATION LAYER (React Components)   │
│     - ClientManagement.tsx                  │
│     - ClientForm.tsx                        │
└─────────────────┬───────────────────────────┘
                  │
┌─────────────────▼───────────────────────────┐
│  2. CUSTOM HOOKS LAYER (React Query)        │
│     - useClients()                          │
│     - useClient()                           │
│     - useClientStats()                      │
│     - useBulkClientOperations()             │
└─────────────────┬───────────────────────────┘
                  │
┌─────────────────▼───────────────────────────┐
│  3. SERVICE LAYER (Business Logic)          │
│     - clientService.ts                      │
│     - encryptedClientService.ts             │
└─────────────────┬───────────────────────────┘
                  │
┌─────────────────▼───────────────────────────┐
│  4. API CLIENT LAYER (HTTP)                 │
│     - api.ts (fetchApi function)            │
└─────────────────┬───────────────────────────┘
                  │
┌─────────────────▼───────────────────────────┐
│  5. BACKEND API                             │
│     - Java Spring Boot REST API             │
└─────────────────────────────────────────────┘
```

---

## Layer-by-Layer Breakdown

### Layer 1: Presentation Layer (Components)

**File:** `ClientManagement.tsx`

**Responsibilities:**
- Render UI components
- Handle user interactions
- Display loading/error states
- Manage local UI state (pagination, filters, dialogs)
- Invoke custom hooks for data operations

**Key Patterns:**
```typescript
// State Management
const [currentPage, setCurrentPage] = useState(1);
const [pageSize, setPageSize] = useState(20);
const [sortBy, setSortBy] = useState('createdAt');
const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
const [searchQuery, setSearchQuery] = useState('');
const [filters, setFilters] = useState<Partial<ClientQueryParamsType>>({});

// Build Query Parameters
const queryParams: ClientQueryParamsType = useMemo(() => ({
  page: currentPage,
  limit: pageSize,
  sortBy,
  sortOrder,
  ...filters,
}), [currentPage, pageSize, sortBy, sortOrder, filters]);

// Use Custom Hooks
const { 
  clientsQuery,
  createClient,
  updateClient,
  deleteClient,
  isCreating,
  isUpdating,
  isDeleting
} = useClients(queryParams);

// Extract Data from Query
const { data: response, isLoading, error, refetch } = clientsQuery;
const allClients = response?.data || [];
const pagination = response?.pagination;
```

**Event Handlers:**
```typescript
// Handle CRUD Operations
const handleDeleteClient = async (client: Client) => {
  if (window.confirm(`Delete "${client.name}"?`)) {
    try {
      await encryptedClientService.deleteClient(client.id);
      toast.success('Client deleted successfully');
      refetch(); // Refresh data
    } catch (error) {
      toast.error('Error deleting client');
    }
  }
};

// Handle Pagination
const handlePageChange = (page: number) => {
  setCurrentPage(page);
};

// Handle Search
const handleSearch = (query: string) => {
  setSearchQuery(query);
  setCurrentPage(1); // Reset to first page
};
```

---

### Layer 2: Custom Hooks Layer (React Query)

**File:** `useClients.ts`

**Responsibilities:**
- Encapsulate data fetching logic
- Manage React Query cache
- Implement optimistic updates
- Handle mutations (create, update, delete)
- Provide loading/error states
- Manage cache invalidation

**Key Patterns:**

#### 2.1 Data Fetching Hook
```typescript
export const useClients = (
  params: ClientQueryParams = {}, 
  options: UseClientsOptions = {}
) => {
  const queryClient = useQueryClient();
  
  // Query for fetching clients list
  const clientsQuery = useQuery({
    queryKey: [...QUERY_KEYS.lists(), params],
    queryFn: async (): Promise<PaginatedResponse<Client>> => {
      try {
        const response = await encryptedClientService.getClients(params);
        
        // Cache data in localStorage for offline access
        const cacheKey = STORAGE_KEYS.clientList(params.enterpriseId);
        storage.setItem(cacheKey, response.data, { 
          encrypt: true, 
          expiry: CACHE_TIMES.STORAGE_EXPIRY.CLIENT_DATA
        });
        
        return response;
      } catch (error) {
        // Fallback to cached data on error
        const cachedClients = storage.getItem<Client[]>(cacheKey, { encrypt: true });
        if (cachedClients) {
          return {
            data: cachedClients,
            pagination: { /* ... */ }
          };
        }
        throw error;
      }
    },
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_LIST,
    gcTime: CACHE_TIMES.GC_TIMES.CLIENT_LIST,
    enabled: userDataService.hasValidEnterpriseId(),
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });

  return { clientsQuery, /* ... */ };
};
```

#### 2.2 Create Mutation with Optimistic Updates
```typescript
const createClientMutation = useMutation({
  mutationFn: (client: CreateClientInput) => {
    return encryptedClientService.createClient(client);
  },
  
  // Before mutation executes
  onMutate: async (newClient) => {
    // Cancel outgoing refetches
    await queryClient.cancelQueries({ queryKey: QUERY_KEYS.lists() });
    
    // Snapshot previous value for rollback
    const previousClients = queryClient.getQueryData<PaginatedResponse<Client>>(
      QUERY_KEYS.lists()
    );
    
    // Optimistically update cache with temporary data
    const optimisticClient: Client = {
      id: `temp-${Date.now()}`,
      ...newClient,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    queryClient.setQueriesData<PaginatedResponse<Client>>(
      { queryKey: QUERY_KEYS.lists() },
      (old) => {
        if (!old) return old;
        return {
          ...old,
          data: [optimisticClient, ...old.data],
          pagination: {
            ...old.pagination,
            total: old.pagination.total + 1,
          },
        };
      }
    );
    
    return { previousClients, optimisticClient };
  },
  
  // On successful mutation
  onSuccess: (newClient, variables, context) => {
    // Replace optimistic data with real data
    queryClient.setQueriesData<PaginatedResponse<Client>>(
      { queryKey: QUERY_KEYS.lists() },
      (old) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data.map(client => 
            client.id === context?.optimisticClient.id ? newClient : client
          ),
        };
      }
    );
    
    // Invalidate to fetch fresh data
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats() });
    
    toast.success('Client created successfully');
  },
  
  // On mutation error
  onError: (error, variables, context) => {
    // Rollback optimistic update
    if (context?.previousClients) {
      queryClient.setQueriesData(
        { queryKey: QUERY_KEYS.lists() }, 
        context.previousClients
      );
    }
    
    toast.error('Error creating client');
  }
});
```

#### 2.3 Additional Specialized Hooks
```typescript
// Single client fetch
export const useClient = (id: string) => {
  return useQuery({
    queryKey: QUERY_KEYS.detail(id),
    queryFn: () => encryptedClientService.getClient(id),
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_DETAIL,
    enabled: !!id,
  });
};

// Client statistics
export const useClientStats = (enterpriseId?: string) => {
  return useQuery({
    queryKey: QUERY_KEYS.stats(enterpriseId),
    queryFn: () => encryptedClientService.getClientStats(),
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_STATS,
  });
};

// Bulk operations
export const useBulkClientOperations = () => {
  const queryClient = useQueryClient();
  
  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) => clientService.bulkDeleteClients(ids),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      toast.success('Bulk deletion completed');
    },
  });
  
  return {
    bulkDelete: bulkDeleteMutation.mutate,
    isBulkDeleting: bulkDeleteMutation.isPending,
  };
};

// Export functionality
export const useClientExport = () => {
  const exportMutation = useMutation({
    mutationFn: (params: ClientQueryParams) => 
      encryptedClientService.exportClients(params),
    onSuccess: (blob) => {
      toast.success('Export completed');
    },
  });
  
  return {
    exportClients: exportMutation.mutate,
    isExporting: exportMutation.isPending,
  };
};
```

---

### Layer 3: Service Layer (Business Logic)

**File:** `clientService.ts`

**Responsibilities:**
- Define API endpoints
- Implement CRUD operations
- Handle request/response transformation
- Validate data before sending
- Implement error handling
- Convert data formats (e.g., CSV export)
- Provide type-safe interfaces

**Key Patterns:**

#### 3.1 Service Class Structure
```typescript
class ClientService {
  private readonly baseUrl = '/clients';
  private readonly defaultPageSize = 20;
  private readonly maxPageSize = 100;

  // GET - List with pagination
  async getClients(params: ClientQueryParams = {}): Promise<PaginatedResponse<Client>> {
    try {
      const queryParams = this.buildQueryParams(params);
      const response = await fetchApi(`${this.baseUrl}?${queryParams}`);
      
      // Normalize response format
      if (Array.isArray(response)) {
        return {
          data: response,
          pagination: {
            page: 1,
            limit: response.length,
            total: response.length,
            totalPages: 1,
            hasNext: false,
            hasPrevious: false,
          },
        };
      }
      
      return response;
    } catch (error) {
      this.handleError(error, 'Failed to fetch clients');
      throw error;
    }
  }

  // GET - Single item
  async getClient(id: string): Promise<Client> {
    try {
      if (!id) {
        throw new ClientServiceError('Client ID is required', 'MISSING_ID', 400);
      }
      return await fetchApi(`${this.baseUrl}/${id}`);
    } catch (error) {
      this.handleError(error, `Failed to fetch client ${id}`);
      throw error;
    }
  }

  // POST - Create
  async createClient(clientData: CreateClientInput): Promise<Client> {
    try {
      this.validateClientData(clientData);
      
      const client = await fetchApi(this.baseUrl, {
        method: 'POST',
        body: JSON.stringify(clientData),
        headers: { 'Content-Type': 'application/json' },
      });
      
      toast.success('Client created successfully');
      return client;
    } catch (error) {
      this.handleError(error, 'Failed to create client');
      throw error;
    }
  }

  // PUT - Update
  async updateClient(id: string, clientData: UpdateClientInput): Promise<Client> {
    try {
      if (!id) {
        throw new ClientServiceError('Client ID is required', 'MISSING_ID', 400);
      }
      
      this.validateClientData(clientData, true);
      
      const client = await fetchApi(`${this.baseUrl}/${id}`, {
        method: 'PUT',
        body: JSON.stringify(clientData),
        headers: { 'Content-Type': 'application/json' },
      });
      
      toast.success('Client updated successfully');
      return client;
    } catch (error) {
      this.handleError(error, `Failed to update client ${id}`);
      throw error;
    }
  }

  // DELETE
  async deleteClient(id: string): Promise<void> {
    try {
      if (!id) {
        throw new ClientServiceError('Client ID is required', 'MISSING_ID', 400);
      }
      
      await fetchApi(`${this.baseUrl}/${id}`, {
        method: 'DELETE',
      });
      
      toast.success('Client deleted successfully');
    } catch (error) {
      this.handleError(error, `Failed to delete client ${id}`);
      throw error;
    }
  }

  // Enterprise-specific endpoint (for multi-tenancy)
  async getClientsByEnterprise(
    enterpriseId: string, 
    params: ClientQueryParams = {}
  ): Promise<PaginatedResponse<Client>> {
    try {
      if (!enterpriseId || enterpriseId.trim().length === 0) {
        throw new ClientServiceError('Enterprise ID is required', 'MISSING_ENTERPRISE_ID', 400);
      }

      const normalizedEnterpriseId = this.normalizeEnterpriseId(enterpriseId);
      const queryParams = this.buildQueryParams(params);
      
      const response = await fetchApi(
        `${this.baseUrl}/enterprise/${normalizedEnterpriseId}?${queryParams}`
      );
      
      // Handle response normalization...
      return response;
    } catch (error) {
      this.handleError(error, `Failed to fetch clients for enterprise ${enterpriseId}`);
      throw error;
    }
  }

  // Statistics endpoint
  async getClientStats(enterpriseId?: string): Promise<ClientStats> {
    try {
      const url = enterpriseId 
        ? `${this.baseUrl}/stats?enterpriseId=${enterpriseId}`
        : `${this.baseUrl}/stats`;
      
      return await fetchApi(url);
    } catch (error) {
      this.handleError(error, 'Failed to fetch client statistics');
      throw error;
    }
  }

  // Bulk operations
  async bulkDeleteClients(ids: string[]): Promise<BulkOperationResult> {
    try {
      if (!ids || ids.length === 0) {
        throw new ClientServiceError('No client IDs provided', 'EMPTY_BULK_DATA', 400);
      }
      
      if (ids.length > 50) {
        throw new ClientServiceError('Bulk deletion limited to 50 clients', 'BULK_LIMIT_EXCEEDED', 400);
      }
      
      const result: BulkOperationResult = {
        success: 0,
        failed: 0,
        errors: [],
      };
      
      for (let i = 0; i < ids.length; i++) {
        try {
          await this.deleteClient(ids[i]);
          result.success++;
        } catch (error) {
          result.failed++;
          result.errors.push({
            index: i,
            error: error instanceof Error ? error.message : 'Unknown error',
            data: { id: ids[i] },
          });
        }
      }
      
      return result;
    } catch (error) {
      this.handleError(error, 'Failed to perform bulk deletion');
      throw error;
    }
  }

  // Private helper methods
  private buildQueryParams(params: ClientQueryParams): string {
    const searchParams = new URLSearchParams();
    
    // Pagination
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.limit) {
      const limit = Math.min(params.limit, this.maxPageSize);
      searchParams.append('limit', limit.toString());
    }
    if (params.sortBy) searchParams.append('sortBy', params.sortBy);
    if (params.sortOrder) searchParams.append('sortOrder', params.sortOrder);
    
    // Filters
    if (params.query) searchParams.append('q', params.query);
    if (params.name) searchParams.append('name', params.name);
    if (params.email) searchParams.append('email', params.email);
    if (params.phone) searchParams.append('phone', params.phone);
    
    return searchParams.toString();
  }

  private validateClientData(data: CreateClientInput | UpdateClientInput, isUpdate = false): void {
    if (!isUpdate && (!data.name || data.name.trim().length === 0)) {
      throw new ClientServiceError('Client name is required', 'MISSING_NAME', 400);
    }
    
    if (data.email && !this.isValidEmail(data.email)) {
      throw new ClientServiceError('Invalid email format', 'INVALID_EMAIL', 400);
    }
    
    if (data.phone && !this.isValidPhone(data.phone)) {
      throw new ClientServiceError('Invalid phone format', 'INVALID_PHONE', 400);
    }
  }

  private handleError(error: any, context: string): void {
    console.error(`ClientService Error [${context}]:`, error);
    
    let message = 'An unexpected error occurred';
    
    if (error instanceof ClientServiceError) {
      message = error.message;
    } else if (error.response) {
      message = error.response.data?.message || error.response.statusText;
    } else if (error.message) {
      message = error.message;
    }
    
    toast.error('Operation Failed', { description: message });
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private isValidPhone(phone: string): boolean {
    const phoneRegex = /^[+]?[\d\s\-\(\)]{7,20}$/;
    return phoneRegex.test(phone);
  }
}

// Export singleton instance
const clientService = new ClientService();
export default clientService;
```

#### 3.2 Custom Error Class
```typescript
export class ClientServiceError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode?: number,
    public details?: any
  ) {
    super(message);
    this.name = 'ClientServiceError';
  }
}
```

#### 3.3 Type Definitions
```typescript
// Query parameters interface
export interface ClientQueryParams extends PaginationParams, ClientSearchParams {
  enterpriseId?: string;
}

// Pagination parameters
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// Search parameters
export interface ClientSearchParams {
  query?: string;
  name?: string;
  email?: string;
  phone?: string;
  ice?: string;
  createdAfter?: string;
  createdBefore?: string;
}

// Paginated response
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
}

// Statistics response
export interface ClientStats {
  total: number;
  active: number;
  inactive: number;
  newThisMonth: number;
  newThisWeek: number;
}

// Bulk operation result
export interface BulkOperationResult {
  success: number;
  failed: number;
  errors: Array<{
    index: number;
    error: string;
    data?: any;
  }>;
}
```

---

### Layer 4: API Client Layer

**File:** `api.ts`

**Responsibilities:**
- Configure base API URL
- Add authentication headers
- Handle HTTP requests/responses
- Parse response formats
- Handle errors consistently
- Provide reusable fetch function

**Implementation:**
```typescript
import { toast } from "sonner";
import userDataService from "./userDataService";

// Environment-based API URL
const API_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:3001/api'
    : 'https://ubermensch-staging.com/api';

// Response handler
async function handleResponse(response: Response) {
  // Handle error responses
  if (!response.ok) {
    try {
      const contentType = response.headers.get('Content-Type') || '';
      
      if (contentType.includes('application/json')) {
        const errorData = await response.json();
        
        // Java backend format: { success: false, message: "..." }
        if (errorData.success === false) {
          throw new Error(errorData.message || errorData.error || 'Request failed');
        }
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      } else {
        // Non-JSON error (e.g., HTML 404 page)
        throw new Error(`HTTP error! status: ${response.status}. Server did not return JSON.`);
      }
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error(`HTTP error! status: ${response.status}. Could not parse server response.`);
      }
      throw error;
    }
  }
  
  // Handle 204 No Content
  if (response.status === 204 || response.headers.get('Content-Length') === '0') {
    return null;
  }
  
  // Parse JSON response
  const contentType = response.headers.get('Content-Type') || '';
  if (!contentType.includes('application/json')) {
    console.warn('Response is not JSON:', contentType);
    const text = await response.text();
    try {
      return JSON.parse(text);
    } catch (error) {
      throw new Error('Server returned a non-JSON response');
    }
  }
  
  const jsonData = await response.json();
  
  // Handle Java backend success format: { success: true, data: {...} }
  if (jsonData.success === true && jsonData.data !== undefined) {
    return jsonData.data;
  }
  
  // Handle direct data or legacy format
  return jsonData;
}

// Reusable fetch function
async function fetchApi(endpoint: string, options: RequestInit = {}) {
  // Get authentication token
  const token = userDataService.getToken();
  
  const defaultHeaders: HeadersInit = {
    'Content-Type': 'application/json',
  };

  if (token) {
    defaultHeaders['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  });

  return handleResponse(response);
}

export default fetchApi;
```

---

## Data Flow

### 1. Read Operation (GET)
```
User Action (View Page)
    ↓
Component renders
    ↓
useClients() hook is called
    ↓
React Query checks cache
    ↓ (if stale or missing)
clientService.getClients()
    ↓
fetchApi() adds auth + makes HTTP request
    ↓
Backend API returns data
    ↓
fetchApi() parses response
    ↓
clientService returns typed data
    ↓
React Query caches data
    ↓
Hook returns data to component
    ↓
Component renders with data
```

### 2. Create Operation (POST)
```
User Action (Submit Form)
    ↓
Form validation (Zod schema)
    ↓
createClient mutation triggered
    ↓
onMutate: Optimistic update (show temp data)
    ↓
clientService.createClient()
    ↓
Validates data + makes API call
    ↓
Backend creates resource
    ↓
onSuccess: Replace temp with real data
    ↓
Invalidate related queries (stats, lists)
    ↓
React Query refetches affected data
    ↓
Component re-renders with fresh data
    ↓
Show success toast
```

### 3. Error Handling Flow
```
API Error occurs
    ↓
fetchApi() catches error
    ↓
handleResponse() parses error
    ↓
Service layer receives error
    ↓
Service transforms to ClientServiceError
    ↓
Service logs error + shows toast
    ↓
Mutation onError handler
    ↓
Rollback optimistic updates
    ↓
Component shows error state
```

---

## Best Practices

### 1. **Always Use Custom Hooks**
✅ **DO:**
```typescript
const { clientsQuery, createClient } = useClients(params);
```

❌ **DON'T:**
```typescript
const [clients, setClients] = useState([]);
useEffect(() => {
  fetch('/api/clients').then(/* ... */);
}, []);
```

### 2. **Implement Optimistic Updates**
✅ **DO:**
```typescript
onMutate: async (newData) => {
  // Cancel queries
  await queryClient.cancelQueries({ queryKey: QUERY_KEYS.lists() });
  
  // Snapshot previous
  const previous = queryClient.getQueryData(QUERY_KEYS.lists());
  
  // Update optimistically
  queryClient.setQueriesData(QUERY_KEYS.lists(), (old) => ({
    ...old,
    data: [newData, ...old.data]
  }));
  
  return { previous };
},
onError: (err, variables, context) => {
  // Rollback
  queryClient.setQueriesData(QUERY_KEYS.lists(), context.previous);
}
```

### 3. **Always Handle Errors**
✅ **DO:**
```typescript
try {
  await clientService.createClient(data);
  toast.success('Created successfully');
} catch (error) {
  if (error instanceof ClientServiceError) {
    // Handle specific errors
    toast.error(error.message);
  } else {
    // Generic fallback
    toast.error('An unexpected error occurred');
  }
}
```

### 4. **Use Type-Safe Interfaces**
✅ **DO:**
```typescript
interface ClientQueryParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

const queryParams: ClientQueryParams = { page: 1, limit: 20 };
```

### 5. **Validate Data Before Sending**
✅ **DO:**
```typescript
// In service layer
private validateClientData(data: CreateClientInput): void {
  if (!data.name || data.name.trim().length === 0) {
    throw new ClientServiceError('Name is required', 'MISSING_NAME', 400);
  }
  
  if (data.email && !this.isValidEmail(data.email)) {
    throw new ClientServiceError('Invalid email', 'INVALID_EMAIL', 400);
  }
}
```

### 6. **Cache Strategically**
✅ **DO:**
```typescript
// Short staleTime for frequently changing data
staleTime: 5 * 60 * 1000, // 5 minutes

// Longer staleTime for static data
staleTime: 24 * 60 * 60 * 1000, // 24 hours

// Use gcTime to keep data in memory
gcTime: 10 * 60 * 1000, // 10 minutes
```

### 7. **Invalidate Queries Intelligently**
✅ **DO:**
```typescript
onSuccess: () => {
  // Invalidate related queries
  queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
  queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats() });
}
```

### 8. **Use Query Keys Consistently**
✅ **DO:**
```typescript
const QUERY_KEYS = {
  all: ['clients'] as const,
  lists: () => [...QUERY_KEYS.all, 'list'] as const,
  list: (params: any) => [...QUERY_KEYS.lists(), params] as const,
  details: () => [...QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...QUERY_KEYS.details(), id] as const,
  stats: (enterpriseId?: string) => 
    [...QUERY_KEYS.all, 'stats', enterpriseId] as const,
};
```

### 9. **Implement Pagination Properly**
✅ **DO:**
```typescript
const queryParams = useMemo(() => ({
  page: currentPage,
  limit: pageSize,
  sortBy,
  sortOrder,
}), [currentPage, pageSize, sortBy, sortOrder]);

const { data: response } = useClients(queryParams);
const clients = response?.data || [];
const pagination = response?.pagination;
```

### 10. **Handle Loading States**
✅ **DO:**
```typescript
if (isLoading) {
  return <LoadingSpinner />;
}

if (error) {
  return <ErrorMessage error={error} onRetry={refetch} />;
}

return <ClientList clients={clients} />;
```

---

## Code Examples

### Example 1: Complete Page Implementation

```typescript
// ClientManagement.tsx
import { useState, useMemo } from 'react';
import { useClients, useClientStats, useBulkClientOperations } from '@/hooks/useClients';
import { ClientQueryParamsType } from '@/services/clientService';

const ClientManagement = () => {
  // Local state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [searchQuery, setSearchQuery] = useState('');

  // Build query params
  const queryParams: ClientQueryParamsType = useMemo(() => ({
    page: currentPage,
    limit: pageSize,
    sortBy,
    sortOrder,
  }), [currentPage, pageSize, sortBy, sortOrder]);

  // Use custom hooks
  const { clientsQuery } = useClients(queryParams);
  const { data: stats } = useClientStats();
  const { bulkDelete, isBulkDeleting } = useBulkClientOperations();

  // Extract data
  const { data: response, isLoading, error, refetch } = clientsQuery;
  const clients = response?.data || [];
  const pagination = response?.pagination;

  // Client-side filtering
  const filteredClients = useMemo(() => {
    if (!searchQuery.trim()) return clients;
    const query = searchQuery.toLowerCase();
    return clients.filter(client =>
      client.name.toLowerCase().includes(query) ||
      client.email?.toLowerCase().includes(query)
    );
  }, [clients, searchQuery]);

  // Event handlers
  const handlePageChange = (page: number) => setCurrentPage(page);
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);
  };

  // Render
  if (error) return <ErrorView error={error} onRetry={refetch} />;

  return (
    <div>
      <Header stats={stats} />
      <SearchBar onSearch={handleSearch} />
      <DataTable 
        data={filteredClients} 
        isLoading={isLoading}
        pagination={pagination}
        onPageChange={handlePageChange}
      />
    </div>
  );
};
```

### Example 2: Form with Validation

```typescript
// ClientForm.tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import encryptedClientService from '@/services/encryptedClientService';

const clientSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email').optional(),
  phone: z.string().regex(/^[+]?[\d\s\-\(\)]{7,20}$/, 'Invalid phone').optional(),
});

type ClientFormValues = z.infer<typeof clientSchema>;

const ClientForm: React.FC<{ client?: Client; onSuccess: () => void }> = ({ 
  client, 
  onSuccess 
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      name: client?.name || '',
      email: client?.email || '',
      phone: client?.phone || '',
    },
  });

  const onSubmit = async (data: ClientFormValues) => {
    setIsSubmitting(true);
    
    try {
      if (client) {
        await encryptedClientService.updateClient(client.id, data);
      } else {
        await encryptedClientService.createClient(data);
      }
      
      toast.success(`Client ${client ? 'updated' : 'created'} successfully`);
      onSuccess();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Operation failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        {/* More fields... */}
        
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : 'Save'}
        </Button>
      </form>
    </Form>
  );
};
```

### Example 3: Service Implementation

```typescript
// productService.ts (example for a new feature)
import fetchApi from './api';
import { Product, CreateProductInput, UpdateProductInput } from '@/types/product';
import { PaginatedResponse } from './clientService';
import { toast } from 'sonner';

export class ProductServiceError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode?: number
  ) {
    super(message);
    this.name = 'ProductServiceError';
  }
}

class ProductService {
  private readonly baseUrl = '/products';

  async getProducts(params: any = {}): Promise<PaginatedResponse<Product>> {
    try {
      const queryParams = this.buildQueryParams(params);
      const response = await fetchApi(`${this.baseUrl}?${queryParams}`);
      return this.normalizeResponse(response);
    } catch (error) {
      this.handleError(error, 'Failed to fetch products');
      throw error;
    }
  }

  async getProduct(id: string): Promise<Product> {
    try {
      if (!id) {
        throw new ProductServiceError('Product ID is required', 'MISSING_ID', 400);
      }
      return await fetchApi(`${this.baseUrl}/${id}`);
    } catch (error) {
      this.handleError(error, `Failed to fetch product ${id}`);
      throw error;
    }
  }

  async createProduct(productData: CreateProductInput): Promise<Product> {
    try {
      this.validateProductData(productData);
      
      const product = await fetchApi(this.baseUrl, {
        method: 'POST',
        body: JSON.stringify(productData),
      });
      
      toast.success('Product created successfully');
      return product;
    } catch (error) {
      this.handleError(error, 'Failed to create product');
      throw error;
    }
  }

  async updateProduct(id: string, productData: UpdateProductInput): Promise<Product> {
    try {
      if (!id) {
        throw new ProductServiceError('Product ID is required', 'MISSING_ID', 400);
      }
      
      this.validateProductData(productData, true);
      
      const product = await fetchApi(`${this.baseUrl}/${id}`, {
        method: 'PUT',
        body: JSON.stringify(productData),
      });
      
      toast.success('Product updated successfully');
      return product;
    } catch (error) {
      this.handleError(error, `Failed to update product ${id}`);
      throw error;
    }
  }

  async deleteProduct(id: string): Promise<void> {
    try {
      if (!id) {
        throw new ProductServiceError('Product ID is required', 'MISSING_ID', 400);
      }
      
      await fetchApi(`${this.baseUrl}/${id}`, {
        method: 'DELETE',
      });
      
      toast.success('Product deleted successfully');
    } catch (error) {
      this.handleError(error, `Failed to delete product ${id}`);
      throw error;
    }
  }

  private buildQueryParams(params: any): string {
    const searchParams = new URLSearchParams();
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.limit) searchParams.append('limit', params.limit.toString());
    if (params.sortBy) searchParams.append('sortBy', params.sortBy);
    if (params.sortOrder) searchParams.append('sortOrder', params.sortOrder);
    return searchParams.toString();
  }

  private normalizeResponse(response: any): PaginatedResponse<Product> {
    if (Array.isArray(response)) {
      return {
        data: response,
        pagination: {
          page: 1,
          limit: response.length,
          total: response.length,
          totalPages: 1,
          hasNext: false,
          hasPrevious: false,
        },
      };
    }
    return response;
  }

  private validateProductData(data: any, isUpdate = false): void {
    if (!isUpdate && (!data.name || data.name.trim().length === 0)) {
      throw new ProductServiceError('Product name is required', 'MISSING_NAME', 400);
    }
    
    if (data.price && (typeof data.price !== 'number' || data.price < 0)) {
      throw new ProductServiceError('Invalid price', 'INVALID_PRICE', 400);
    }
  }

  private handleError(error: any, context: string): void {
    console.error(`ProductService Error [${context}]:`, error);
    
    let message = 'An unexpected error occurred';
    
    if (error instanceof ProductServiceError) {
      message = error.message;
    } else if (error.response?.data?.message) {
      message = error.response.data.message;
    } else if (error.message) {
      message = error.message;
    }
    
    toast.error('Operation Failed', { description: message });
  }
}

const productService = new ProductService();
export default productService;
```

### Example 4: Custom Hook Implementation

```typescript
// useProducts.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import productService from '@/services/productService';
import { Product, CreateProductInput, UpdateProductInput } from '@/types/product';
import { toast } from 'sonner';

const QUERY_KEYS = {
  all: ['products'] as const,
  lists: () => [...QUERY_KEYS.all, 'list'] as const,
  list: (params: any) => [...QUERY_KEYS.lists(), params] as const,
  details: () => [...QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...QUERY_KEYS.details(), id] as const,
};

export const useProducts = (params: any = {}) => {
  const queryClient = useQueryClient();

  // Fetch products
  const productsQuery = useQuery({
    queryKey: QUERY_KEYS.list(params),
    queryFn: () => productService.getProducts(params),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  // Create product
  const createMutation = useMutation({
    mutationFn: (product: CreateProductInput) => 
      productService.createProduct(product),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      toast.success('Product created');
    },
    onError: (error) => {
      toast.error('Failed to create product');
    },
  });

  // Update product
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateProductInput }) =>
      productService.updateProduct(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      toast.success('Product updated');
    },
    onError: () => {
      toast.error('Failed to update product');
    },
  });

  // Delete product
  const deleteMutation = useMutation({
    mutationFn: (id: string) => productService.deleteProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      toast.success('Product deleted');
    },
    onError: () => {
      toast.error('Failed to delete product');
    },
  });

  return {
    productsQuery,
    createProduct: createMutation.mutate,
    updateProduct: updateMutation.mutate,
    deleteProduct: deleteMutation.mutate,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
};

export const useProduct = (id: string) => {
  return useQuery({
    queryKey: QUERY_KEYS.detail(id),
    queryFn: () => productService.getProduct(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
};
```

---

## Checklist for New Feature Implementation

When implementing a new feature (e.g., Products, Invoices, Orders), follow this checklist:

### 1. Type Definitions
- [ ] Create TypeScript interfaces for entity (`Product`, `CreateProductInput`, `UpdateProductInput`)
- [ ] Define query parameters interface (`ProductQueryParams`)
- [ ] Define response interfaces (`PaginatedResponse<Product>`, `ProductStats`)

### 2. Service Layer
- [ ] Create service class (`ProductService`)
- [ ] Implement CRUD methods (`getProducts`, `getProduct`, `createProduct`, `updateProduct`, `deleteProduct`)
- [ ] Add validation methods
- [ ] Implement error handling with custom error class
- [ ] Add query parameter builder
- [ ] Export singleton instance

### 3. Custom Hooks
- [ ] Create main hook (`useProducts`) with React Query
- [ ] Add detail hook (`useProduct`)
- [ ] Add stats hook (`useProductStats`) if applicable
- [ ] Implement mutations with optimistic updates
- [ ] Add cache invalidation logic
- [ ] Export all hooks

### 4. Component Layer
- [ ] Create management page component (`ProductManagement.tsx`)
- [ ] Add state management (pagination, sorting, filters)
- [ ] Integrate custom hooks
- [ ] Implement event handlers
- [ ] Add loading/error states
- [ ] Create form component (`ProductForm.tsx`)
- [ ] Add form validation with Zod
- [ ] Implement form submission

### 5. Testing & Polish
- [ ] Test all CRUD operations
- [ ] Test error scenarios
- [ ] Test pagination and sorting
- [ ] Test filters and search
- [ ] Add loading indicators
- [ ] Add success/error toasts
- [ ] Test optimistic updates
- [ ] Verify cache invalidation

---

## Common Pitfalls to Avoid

### 1. ❌ Directly Using fetch in Components
```typescript
// BAD
useEffect(() => {
  fetch('/api/clients')
    .then(res => res.json())
    .then(setClients);
}, []);

// GOOD
const { data: clients } = useClients();
```

### 2. ❌ Not Handling Loading States
```typescript
// BAD
return <div>{clients.map(...)}</div>;

// GOOD
if (isLoading) return <Spinner />;
if (error) return <Error />;
return <div>{clients.map(...)}</div>;
```

### 3. ❌ Not Using Optimistic Updates
```typescript
// BAD - waits for server
const handleDelete = async (id) => {
  await deleteClient(id);
  refetch(); // Slow!
};

// GOOD - instant UI update
const deleteMutation = useMutation({
  onMutate: (id) => {
    // Remove from UI immediately
    queryClient.setQueryData(QUERY_KEYS.lists(), old => 
      old.filter(item => item.id !== id)
    );
  },
  mutationFn: (id) => deleteClient(id),
});
```

### 4. ❌ Not Validating Data
```typescript
// BAD
const handleSubmit = (data) => {
  createClient(data); // No validation!
};

// GOOD
const clientSchema = z.object({
  name: z.string().min(2),
  email: z.string().email().optional(),
});

const form = useForm({
  resolver: zodResolver(clientSchema),
});
```

### 5. ❌ Inconsistent Error Handling
```typescript
// BAD
catch (error) {
  console.log('Error!');
}

// GOOD
catch (error) {
  console.error('Context:', error);
  
  if (error instanceof ClientServiceError) {
    toast.error(error.message);
  } else {
    toast.error('Unexpected error occurred');
  }
}
```

---

## Summary

This API integration pattern provides:

1. **Separation of Concerns**: Clear boundaries between layers
2. **Type Safety**: Full TypeScript support throughout
3. **Error Handling**: Consistent error handling and user feedback
4. **Caching**: Intelligent caching with React Query
5. **Optimistic Updates**: Instant UI feedback
6. **Reusability**: Custom hooks for data operations
7. **Maintainability**: Easy to test and extend
8. **Performance**: Efficient data fetching and caching
9. **User Experience**: Loading states, error handling, success feedback
10. **Multi-tenancy**: Enterprise-level support built-in

By following this pattern, you ensure consistency across the entire application and make it easier for new developers to understand and contribute to the codebase.

---

## Quick Reference

### File Structure
```
src/
├── pages/
│   └── ClientManagement.tsx          # Layer 1: Presentation
├── hooks/
│   └── useClients.ts                 # Layer 2: Custom Hooks
├── services/
│   ├── api.ts                        # Layer 4: API Client
│   ├── clientService.ts              # Layer 3: Service
│   └── encryptedClientService.ts     # Layer 3: Encrypted Service
└── types/
    └── client.d.ts                   # Type Definitions
```

### Key Technologies
- **React Query (@tanstack/react-query)**: Data fetching and caching
- **Zod**: Form validation
- **React Hook Form**: Form management
- **Sonner**: Toast notifications
- **TypeScript**: Type safety

### Essential Imports
```typescript
// Component
import { useClients } from '@/hooks/useClients';
import { toast } from 'sonner';

// Hook
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import clientService from '@/services/clientService';

// Service
import fetchApi from './api';
import { toast } from 'sonner';
```

---

**Last Updated:** October 2025  
**Version:** 1.0  
**Maintained by:** Development Team

