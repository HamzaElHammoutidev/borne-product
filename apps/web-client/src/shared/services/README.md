# ClientService - Enterprise-Level API Service

## Overview

The `ClientService` is a comprehensive, enterprise-level service class that provides advanced CRUD operations, pagination, search, filtering, bulk operations, and multi-tenancy support for client management in the BizSecure Portal.

## Features

### ✅ Core CRUD Operations
- **Create**: Add new clients with validation
- **Read**: Get single client or paginated lists
- **Update**: Modify existing client data
- **Delete**: Remove clients with confirmation

### ✅ Advanced Querying
- **Pagination**: Configurable page size and navigation
- **Sorting**: Multi-field sorting with asc/desc options
- **Search**: Full-text search across multiple fields
- **Filtering**: Advanced filtering by date ranges, fields, and criteria

### ✅ Enterprise Features
- **Multi-Tenancy**: Business-scoped data access
- **Bulk Operations**: Batch create, update, and delete
- **Export**: CSV export with filtering
- **Statistics**: Real-time client analytics
- **Error Handling**: Comprehensive error management

### ✅ Performance & UX
- **Caching**: React Query integration with smart caching
- **Loading States**: Proper loading indicators
- **Offline Support**: LocalStorage fallback
- **Toast Notifications**: User-friendly feedback

## API Reference

### Service Methods

#### `getClients(params?: ClientQueryParams)`
Retrieve clients with pagination and filtering.

```typescript
const response = await clientService.getClients({
  page: 1,
  limit: 20,
  sortBy: 'createdAt',
  sortOrder: 'desc',
  name: 'John',
  createdAfter: '2024-01-01'
});
```

#### `getClientsByEnterprise(enterpriseId: string, params?: ClientQueryParams)`
Get clients for a specific enterprise (superadmin only).

```typescript
const response = await clientService.getClientsByEnterprise('enterprise-123', {
  page: 1,
  limit: 50
});
```

#### `getClient(id: string)`
Retrieve a single client by ID.

```typescript
const client = await clientService.getClient('client-123');
```

#### `createClient(clientData: CreateClientInput)`
Create a new client with validation.

```typescript
const newClient = await clientService.createClient({
  name: 'John Doe',
  email: 'john@example.com',
  phone: '+1234567890',
  ice: '123456789012345',
  address: '123 Main St'
});
```

#### `updateClient(id: string, clientData: UpdateClientInput)`
Update an existing client.

```typescript
const updatedClient = await clientService.updateClient('client-123', {
  name: 'John Smith',
  email: 'johnsmith@example.com'
});
```

#### `deleteClient(id: string)`
Delete a client permanently.

```typescript
await clientService.deleteClient('client-123');
```

#### `searchClients(query: string, params?: ClientQueryParams)`
Search clients with advanced filtering.

```typescript
const results = await clientService.searchClients('john', {
  limit: 50,
  sortBy: 'name'
});
```

#### `getClientStats(enterpriseId?: string)`
Get client statistics and analytics.

```typescript
const stats = await clientService.getClientStats();
// Returns: { total: 150, active: 120, inactive: 30, newThisMonth: 15, newThisWeek: 3 }
```

### Bulk Operations

#### `bulkCreateClients(clients: CreateClientInput[])`
Create multiple clients in batch.

```typescript
const result = await clientService.bulkCreateClients([
  { name: 'Client 1', email: 'client1@example.com' },
  { name: 'Client 2', email: 'client2@example.com' }
]);
// Returns: { success: 2, failed: 0, errors: [] }
```

#### `bulkUpdateClients(updates: Array<{id: string, data: UpdateClientInput}>)`
Update multiple clients in batch.

```typescript
const result = await clientService.bulkUpdateClients([
  { id: 'client-1', data: { name: 'Updated Name 1' } },
  { id: 'client-2', data: { name: 'Updated Name 2' } }
]);
```

#### `bulkDeleteClients(ids: string[])`
Delete multiple clients in batch.

```typescript
const result = await clientService.bulkDeleteClients(['client-1', 'client-2']);
```

#### `exportClients(params?: ClientQueryParams)`
Export clients to CSV format.

```typescript
const blob = await clientService.exportClients({ limit: 10000 });
const url = window.URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = 'clients-export.csv';
a.click();
```

## React Hooks Integration

### `useClients(params, options)`
Main hook for client data with pagination support.

```typescript
const { clientsQuery } = useClients({
  page: 1,
  limit: 20,
  sortBy: 'createdAt',
  sortOrder: 'desc'
});

const { data: response, isLoading, error } = clientsQuery;
const clients = response?.data || [];
const pagination = response?.pagination;
```

### `useClientStats(enterpriseId?)`
Hook for client statistics.

```typescript
const { data: stats, isLoading } = useClientStats();
```

### `useClientSearch(query, params)`
Hook for client search functionality.

```typescript
const { data: searchResults, isLoading } = useClientSearch('john', {
  limit: 50
});
```

### `useBulkClientOperations()`
Hook for bulk operations.

```typescript
const { bulkDelete, isBulkDeleting } = useBulkClientOperations();

const handleBulkDelete = async (ids: string[]) => {
  await bulkDelete(ids);
};
```

### `useClientExport()`
Hook for client export functionality.

```typescript
const { exportClients, isExporting } = useClientExport();

const handleExport = async () => {
  const blob = await exportClients({});
  // Handle blob download
};
```

## Type Definitions

### `ClientQueryParams`
Parameters for client queries with pagination and filtering.

```typescript
interface ClientQueryParams {
  // Pagination
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  
  // Search and filters
  query?: string;
  name?: string;
  email?: string;
  phone?: string;
  ice?: string;
  rc?: string;
  address?: string;
  createdAfter?: string;
  createdBefore?: string;
  updatedAfter?: string;
  updatedBefore?: string;
  
  // Multi-tenancy
  enterpriseId?: string;
}
```

### `PaginatedResponse<T>`
Paginated response structure.

```typescript
interface PaginatedResponse<T> {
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
```

### `ClientStats`
Client statistics response.

```typescript
interface ClientStats {
  total: number;
  active: number;
  inactive: number;
  newThisMonth: number;
  newThisWeek: number;
}
```

### `BulkOperationResult`
Result of bulk operations.

```typescript
interface BulkOperationResult {
  success: number;
  failed: number;
  errors: Array<{
    index: number;
    error: string;
    data?: any;
  }>;
}
```

## Error Handling

The service includes comprehensive error handling with:

- **Custom Error Types**: `ClientServiceError` with specific error codes
- **HTTP Status Mapping**: Automatic error code generation from HTTP status
- **User-Friendly Messages**: Toast notifications for user feedback
- **Detailed Logging**: Console logging for debugging
- **Graceful Degradation**: Fallback to cached data when possible

### Error Codes

- `MISSING_ID`: Client ID is required
- `MISSING_NAME`: Client name is required
- `INVALID_EMAIL`: Invalid email format
- `INVALID_PHONE`: Invalid phone format
- `NAME_TOO_LONG`: Name exceeds character limit
- `ICE_TOO_LONG`: ICE exceeds character limit
- `RC_TOO_LONG`: RC exceeds character limit
- `EMPTY_BULK_DATA`: No data provided for bulk operation
- `BULK_LIMIT_EXCEEDED`: Bulk operation exceeds limit
- `INVALID_QUERY`: Search query is too short
- `BAD_REQUEST`: HTTP 400 error
- `UNAUTHORIZED`: HTTP 401 error
- `FORBIDDEN`: HTTP 403 error
- `NOT_FOUND`: HTTP 404 error
- `CONFLICT`: HTTP 409 error
- `VALIDATION_ERROR`: HTTP 422 error
- `RATE_LIMITED`: HTTP 429 error
- `SERVER_ERROR`: HTTP 500 error
- `SERVICE_UNAVAILABLE`: HTTP 503 error

## Validation Rules

### Client Data Validation

- **Name**: Required, 2-255 characters
- **Email**: Valid email format (optional)
- **Phone**: International format (optional)
- **ICE**: Maximum 50 characters (optional)
- **RC**: Maximum 50 characters (optional)
- **Address**: Maximum 500 characters (optional)

### Business Rules

- **Enterprise Isolation**: All operations are scoped to user's business
- **Superadmin Access**: Can access cross-enterprise data
- **Bulk Limits**: Maximum 100 items for bulk operations
- **Export Limits**: Maximum 10,000 records for export
- **Search Minimum**: Minimum 2 characters for search queries

## Performance Considerations

### Caching Strategy

- **React Query**: Automatic caching with configurable stale time
- **LocalStorage**: Offline fallback with encryption
- **Cache Keys**: Hierarchical cache invalidation
- **Background Refetch**: Automatic data refresh

### Optimization Features

- **Pagination**: Configurable page sizes (default: 20, max: 100)
- **Lazy Loading**: On-demand data fetching
- **Debounced Search**: Optimized search performance
- **Batch Operations**: Efficient bulk processing

## Security Features

### Multi-Tenancy

- **Business Scoping**: All data filtered by business ID
- **Role-Based Access**: Different permissions for different roles
- **Enterprise Isolation**: Complete data separation
- **Superadmin Override**: Cross-enterprise access for superadmins

### Data Protection

- **Input Validation**: Comprehensive client-side validation
- **Error Sanitization**: Safe error messages
- **Token Management**: Automatic JWT token handling
- **HTTPS Only**: Secure communication

## Usage Examples

See the complete usage examples in:
- `src/shared/services/__examples__/ClientServiceUsage.tsx`

## Migration Guide

### From Legacy Service

The new service is backward compatible but provides enhanced features:

```typescript
// Old way
const clients = await clientService.getClients();

// New way with pagination
const response = await clientService.getClients({
  page: 1,
  limit: 20,
  sortBy: 'createdAt',
  sortOrder: 'desc'
});
const clients = response.data;
```

### Hook Migration

```typescript
// Old hook usage
const { clients, isLoading } = useClients();

// New hook usage with pagination
const { clientsQuery } = useClients({ page: 1, limit: 20 });
const { data: response, isLoading } = clientsQuery;
const clients = response?.data || [];
```

## Best Practices

1. **Use Pagination**: Always implement pagination for large datasets
2. **Handle Loading States**: Show loading indicators during operations
3. **Error Boundaries**: Implement proper error handling
4. **Cache Management**: Use React Query for optimal caching
5. **Bulk Operations**: Use bulk operations for multiple items
6. **Search Debouncing**: Implement debounced search for better UX
7. **Export Limits**: Be mindful of export size limits
8. **Validation**: Always validate data before submission

## Troubleshooting

### Common Issues

1. **Import Errors**: Ensure correct import paths for shared types
2. **Pagination Issues**: Check page and limit parameters
3. **Search Not Working**: Verify minimum query length (2 characters)
4. **Bulk Operation Failures**: Check individual item validation
5. **Export Problems**: Verify blob handling and download logic

### Debug Mode

Enable debug logging by setting:
```typescript
localStorage.setItem('debug', 'ClientService');
```

This will provide detailed console logging for all service operations.
