import fetchApi from './api';
import { Client, CreateClientInput, UpdateClientInput } from '../types/client.d';
import { toast } from 'sonner';

/**
 * Pagination parameters for client queries
 */
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

/**
 * Search and filter parameters for client queries
 */
export interface ClientSearchParams {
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
}

/**
 * Combined query parameters for client operations
 */
export interface ClientQueryParams extends PaginationParams, ClientSearchParams {
  enterpriseId?: string; // For superadmin cross-enterprise access
}

/**
 * Paginated response structure
 */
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

/**
 * Client statistics response
 */
export interface ClientStats {
  total: number;
  active: number;
  inactive: number;
  newThisMonth: number;
  newThisWeek: number;
}

/**
 * Bulk operation result
 */
export interface BulkOperationResult {
  success: number;
  failed: number;
  errors: Array<{
    index: number;
    error: string;
    data?: any;
  }>;
}

/**
 * Client service error types
 */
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

/**
 * Enterprise-level Client Service with comprehensive CRUD operations,
 * pagination, search, filtering, error handling, and multi-tenancy support
 */
class ClientService {
  private readonly baseUrl = '/v1/clients';
  private readonly defaultPageSize = 20;
  private readonly maxPageSize = 100;

  /**
   * Get clients with pagination, search, and filtering
   */
  async getClients(params: ClientQueryParams = {}): Promise<PaginatedResponse<Client>> {
    try {
      const queryParams = this.buildQueryParams(params);
      const response = await fetchApi(`${this.baseUrl}?${queryParams}`);
      
      // If response is not paginated, wrap it in pagination structure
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

  /**
   * Get clients by enterprise (superadmin only)
   * Enhanced with better error handling and enterprise validation
   */
  async getClientsByEnterprise(
    enterpriseId: string, 
    params: ClientQueryParams = {}
  ): Promise<PaginatedResponse<Client>> {
    try {
      // Validate enterprise ID format
      if (!enterpriseId || enterpriseId.trim().length === 0) {
        throw new ClientServiceError('Enterprise ID is required', 'MISSING_ENTERPRISE_ID', 400);
      }

      // Handle special enterprise IDs
      const normalizedEnterpriseId = this.normalizeEnterpriseId(enterpriseId);
      
      // Build query parameters without enterpriseId to avoid duplication in URL
      const queryParams = this.buildQueryParams(params);
      
      // Make the API call to enterprise-specific endpoint
      const response = await fetchApi(`${this.baseUrl}/enterprise/${normalizedEnterpriseId}?${queryParams}`);
      
      // Handle both paginated and non-paginated responses
      if (Array.isArray(response)) {
        return {
          data: response,
          pagination: {
            page: params.page || 1,
            limit: params.limit || this.defaultPageSize,
            total: response.length,
            totalPages: 1,
            hasNext: false,
            hasPrevious: false,
          },
        };
      }
      
      return response;
    } catch (error) {
      this.handleError(error, `Failed to fetch clients for enterprise ${enterpriseId}`);
      throw error;
    }
  }

  /**
   * Normalize enterprise ID for API calls
   */
  private normalizeEnterpriseId(enterpriseId: string): string {
    // Handle special case for default-enterprise
    if (enterpriseId === 'default-enterprise') {
      return 'default-enterprise';
    }
    
    // Handle UUID format validation
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(enterpriseId)) {
      throw new ClientServiceError(
        'Invalid enterprise ID format. Expected UUID or "default-enterprise"', 
        'INVALID_ENTERPRISE_ID', 
        400
      );
    }
    
    return enterpriseId;
  }

  /**
   * Get a single client by ID
   */
  async getClient(id: string): Promise<Client> {
    try {
      if (!id) {
        throw new ClientServiceError('Client ID is required', 'MISSING_ID', 400);
      }
      
      const client = await fetchApi(`${this.baseUrl}/${id}`);
      return client;
    } catch (error) {
      this.handleError(error, `Failed to fetch client ${id}`);
      throw error;
    }
  }

  /**
   * Create a new client
   */
  async createClient(clientData: CreateClientInput): Promise<Client> {
    try {
      this.validateClientData(clientData);
      
      const client = await fetchApi(this.baseUrl, {
        method: 'POST',
        body: JSON.stringify(clientData),
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      toast.success('Client created successfully', {
        description: `Client "${client.name}" has been created.`,
      });
      
      return client;
    } catch (error) {
      this.handleError(error, 'Failed to create client');
      throw error;
    }
  }

  /**
   * Update an existing client
   */
  async updateClient(id: string, clientData: UpdateClientInput): Promise<Client> {
    try {
      if (!id) {
        throw new ClientServiceError('Client ID is required', 'MISSING_ID', 400);
      }
      
      this.validateClientData(clientData, true);
      
      const client = await fetchApi(`${this.baseUrl}/${id}`, {
        method: 'PUT',
        body: JSON.stringify(clientData),
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      toast.success('Client updated successfully', {
        description: `Client "${client.name}" has been updated.`,
      });
      
      return client;
    } catch (error) {
      this.handleError(error, `Failed to update client ${id}`);
      throw error;
    }
  }

  /**
   * Delete a client
   */
  async deleteClient(id: string): Promise<void> {
    try {
      if (!id) {
        throw new ClientServiceError('Client ID is required', 'MISSING_ID', 400);
      }
      
      await fetchApi(`${this.baseUrl}/${id}`, {
        method: 'DELETE',
      });
      
      toast.success('Client deleted successfully', {
        description: 'The client has been permanently deleted.',
      });
    } catch (error) {
      this.handleError(error, `Failed to delete client ${id}`);
      throw error;
    }
  }

  /**
   * Search clients with advanced filtering
   */
  async searchClients(
    query: string, 
    params: ClientQueryParams = {}
  ): Promise<PaginatedResponse<Client>> {
    try {
      if (!query || query.trim().length < 2) {
        throw new ClientServiceError(
          'Search query must be at least 2 characters long', 
          'INVALID_QUERY', 
          400
        );
      }
      
      const searchParams = { ...params, query: query.trim() };
      return this.getClients(searchParams);
    } catch (error) {
      this.handleError(error, 'Failed to search clients');
      throw error;
    }
  }

  /**
   * Get client statistics
   */
  async getClientStats(enterpriseId?: string): Promise<ClientStats> {
    try {
      const url = enterpriseId 
        ? `${this.baseUrl}/stats?enterpriseId=${enterpriseId}`
        : `${this.baseUrl}/stats`;
      
      const stats = await fetchApi(url);
      return stats;
    } catch (error) {
      this.handleError(error, 'Failed to fetch client statistics');
      throw error;
    }
  }

  /**
   * Get clients with advanced filtering and pagination (NEW - Phase 6)
   * Uses the POST /filter endpoint for complex queries
   */
  async filterClients(filterRequest: {
    page?: number;
    size?: number;
    sortBy?: string;
    sortDirection?: 'asc' | 'desc';
    clientType?: string;
    industry?: string;
    tags?: string[];
    minBalance?: number;
    maxBalance?: number;
    searchQuery?: string;
    includeInactive?: boolean;
  } = {}): Promise<{
    content: Client[];
    pageNumber: number;
    pageSize: number;
    totalElements: number;
    totalPages: number;
    first: boolean;
    last: boolean;
    hasNext: boolean;
    hasPrevious: boolean;
  }> {
    try {
      const response = await fetchApi(`${this.baseUrl}/filter`, {
        method: 'POST',
        body: JSON.stringify({
          page: filterRequest.page || 0,
          size: filterRequest.size || this.defaultPageSize,
          sortBy: filterRequest.sortBy || 'createdAt',
          sortDirection: filterRequest.sortDirection || 'desc',
          clientType: filterRequest.clientType,
          industry: filterRequest.industry,
          tags: filterRequest.tags,
          minBalance: filterRequest.minBalance,
          maxBalance: filterRequest.maxBalance,
          searchQuery: filterRequest.searchQuery,
          includeInactive: filterRequest.includeInactive || false
        }),
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      return response;
    } catch (error) {
      this.handleError(error, 'Failed to filter clients');
      throw error;
    }
  }

  /**
   * Bulk create clients
   */
  async bulkCreateClients(clients: CreateClientInput[]): Promise<BulkOperationResult> {
    try {
      if (!clients || clients.length === 0) {
        throw new ClientServiceError('No clients provided for bulk creation', 'EMPTY_BULK_DATA', 400);
      }
      
      if (clients.length > 100) {
        throw new ClientServiceError('Bulk operation limited to 100 clients', 'BULK_LIMIT_EXCEEDED', 400);
      }
      
      const result: BulkOperationResult = {
        success: 0,
        failed: 0,
        errors: [],
      };
      
      for (let i = 0; i < clients.length; i++) {
        try {
          this.validateClientData(clients[i]);
          await this.createClient(clients[i]);
          result.success++;
        } catch (error) {
          result.failed++;
          result.errors.push({
            index: i,
            error: error instanceof Error ? error.message : 'Unknown error',
            data: clients[i],
          });
        }
      }
      
      toast.success('Bulk operation completed', {
        description: `${result.success} clients created, ${result.failed} failed.`,
      });
      
      return result;
    } catch (error) {
      this.handleError(error, 'Failed to perform bulk client creation');
      throw error;
    }
  }

  /**
   * Bulk update clients
   */
  async bulkUpdateClients(updates: Array<{ id: string; data: UpdateClientInput }>): Promise<BulkOperationResult> {
    try {
      if (!updates || updates.length === 0) {
        throw new ClientServiceError('No updates provided for bulk operation', 'EMPTY_BULK_DATA', 400);
      }
      
      if (updates.length > 100) {
        throw new ClientServiceError('Bulk operation limited to 100 updates', 'BULK_LIMIT_EXCEEDED', 400);
      }
      
      const result: BulkOperationResult = {
        success: 0,
        failed: 0,
        errors: [],
      };
      
      for (let i = 0; i < updates.length; i++) {
        try {
          const { id, data } = updates[i];
          this.validateClientData(data, true);
          await this.updateClient(id, data);
          result.success++;
        } catch (error) {
          result.failed++;
          result.errors.push({
            index: i,
            error: error instanceof Error ? error.message : 'Unknown error',
            data: updates[i],
          });
        }
      }
      
      toast.success('Bulk update completed', {
        description: `${result.success} clients updated, ${result.failed} failed.`,
      });
      
      return result;
    } catch (error) {
      this.handleError(error, 'Failed to perform bulk client update');
      throw error;
    }
  }

  /**
   * Bulk delete clients
   */
  async bulkDeleteClients(ids: string[]): Promise<BulkOperationResult> {
    try {
      if (!ids || ids.length === 0) {
        throw new ClientServiceError('No client IDs provided for bulk deletion', 'EMPTY_BULK_DATA', 400);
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
      
      toast.success('Bulk deletion completed', {
        description: `${result.success} clients deleted, ${result.failed} failed.`,
      });
      
      return result;
    } catch (error) {
      this.handleError(error, 'Failed to perform bulk client deletion');
      throw error;
    }
  }

  /**
   * Export clients to CSV (client-side implementation)
   */
  async exportClients(params: ClientQueryParams = {}): Promise<Blob> {
    try {
      // Get all clients for export (remove pagination limits)
      const exportParams = { ...params, limit: 10000, page: 1 };
      const response = await this.getClients(exportParams);
      
      // Convert clients to CSV
      const csvContent = this.convertToCSV(response.data);
      
      // Create blob
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      
      return blob;
    } catch (error) {
      this.handleError(error, 'Failed to export clients');
      throw error;
    }
  }

  /**
   * Convert client data to CSV format
   */
  private convertToCSV(clients: Client[]): string {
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
        this.escapeCSVField(client.id),
        this.escapeCSVField(client.name),
        this.escapeCSVField(client.email || ''),
        this.escapeCSVField(client.phone || ''),
        this.escapeCSVField(client.address || ''),
        this.escapeCSVField(client.city || ''),
        this.escapeCSVField(client.postalCode || ''),
        this.escapeCSVField(client.country || ''),
        this.escapeCSVField(client.ice || ''),
        this.escapeCSVField(client.rc || ''),
        this.escapeCSVField(client.createdAt ? new Date(client.createdAt).toISOString() : ''),
        this.escapeCSVField(client.enterpriseId || '')
      ];
      csvRows.push(row.join(','));
    });

    return csvRows.join('\n');
  }

  /**
   * Escape CSV field to handle commas, quotes, and newlines
   */
  private escapeCSVField(field: string): string {
    if (field === null || field === undefined) {
      return '';
    }
    
    const stringField = String(field);
    
    // If field contains comma, quote, or newline, wrap in quotes and escape internal quotes
    if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n')) {
      return `"${stringField.replace(/"/g, '""')}"`;
    }
    
    return stringField;
  }

  /**
   * Validate client data
   */
  private validateClientData(data: CreateClientInput | UpdateClientInput, isUpdate = false): void {
    if (!isUpdate && (!data.name || data.name.trim().length === 0)) {
      throw new ClientServiceError('Client name is required', 'MISSING_NAME', 400);
    }
    
    if (data.name && data.name.trim().length > 255) {
      throw new ClientServiceError('Client name must not exceed 255 characters', 'NAME_TOO_LONG', 400);
    }
    
    if (data.email && !this.isValidEmail(data.email)) {
      throw new ClientServiceError('Invalid email format', 'INVALID_EMAIL', 400);
    }
    
    if (data.phone && !this.isValidPhone(data.phone)) {
      throw new ClientServiceError('Invalid phone format', 'INVALID_PHONE', 400);
    }
    
    if (data.ice && data.ice.length > 50) {
      throw new ClientServiceError('ICE must not exceed 50 characters', 'ICE_TOO_LONG', 400);
    }
    
    if (data.rc && data.rc.length > 50) {
      throw new ClientServiceError('RC must not exceed 50 characters', 'RC_TOO_LONG', 400);
    }
  }

  /**
   * Build query parameters string
   */
  private buildQueryParams(params: ClientQueryParams): string {
    const searchParams = new URLSearchParams();
    
    // Pagination
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.limit) {
      const limit = Math.min(params.limit, this.maxPageSize);
      searchParams.append('limit', limit.toString());
    } else {
      searchParams.append('limit', this.defaultPageSize.toString());
    }
    if (params.sortBy) searchParams.append('sortBy', params.sortBy);
    if (params.sortOrder) searchParams.append('sortOrder', params.sortOrder);
    
    // Search and filters
    if (params.query) searchParams.append('q', params.query);
    if (params.name) searchParams.append('name', params.name);
    if (params.email) searchParams.append('email', params.email);
    if (params.phone) searchParams.append('phone', params.phone);
    if (params.ice) searchParams.append('ice', params.ice);
    if (params.rc) searchParams.append('rc', params.rc);
    if (params.address) searchParams.append('address', params.address);
    if (params.createdAfter) searchParams.append('createdAfter', params.createdAfter);
    if (params.createdBefore) searchParams.append('createdBefore', params.createdBefore);
    if (params.updatedAfter) searchParams.append('updatedAfter', params.updatedAfter);
    if (params.updatedBefore) searchParams.append('updatedBefore', params.updatedBefore);
    if (params.enterpriseId) searchParams.append('enterpriseId', params.enterpriseId);
    
    return searchParams.toString();
  }

  /**
   * Handle service errors with proper logging and user feedback
   */
  private handleError(error: any, context: string): void {
    console.error(`ClientService Error [${context}]:`, error);
    
    let message = 'An unexpected error occurred';
    let code = 'UNKNOWN_ERROR';
    let statusCode = 500;
    
    if (error instanceof ClientServiceError) {
      message = error.message;
      code = error.code;
      statusCode = error.statusCode || 500;
    } else if (error.response) {
      // HTTP error response
      statusCode = error.response.status;
      message = error.response.data?.message || error.response.statusText || message;
      code = this.getErrorCodeFromStatus(statusCode);
    } else if (error.message) {
      message = error.message;
    }
    
    // Show user-friendly error message
    toast.error('Operation Failed', {
      description: message,
    });
    
    // Log detailed error for debugging
    console.error('Detailed error:', {
      context,
      message,
      code,
      statusCode,
      originalError: error,
    });
  }

  /**
   * Get error code from HTTP status
   */
  private getErrorCodeFromStatus(status: number): string {
    switch (status) {
      case 400: return 'BAD_REQUEST';
      case 401: return 'UNAUTHORIZED';
      case 403: return 'FORBIDDEN';
      case 404: return 'NOT_FOUND';
      case 409: return 'CONFLICT';
      case 422: return 'VALIDATION_ERROR';
      case 429: return 'RATE_LIMITED';
      case 500: return 'SERVER_ERROR';
      case 503: return 'SERVICE_UNAVAILABLE';
      default: return 'UNKNOWN_ERROR';
    }
  }

  /**
   * Validate email format
   */
  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Validate phone format
   */
  private isValidPhone(phone: string): boolean {
    const phoneRegex = /^[+]?[\d\s\-\(\)]{7,20}$/;
    return phoneRegex.test(phone);
  }
}

// Export singleton instance
const clientService = new ClientService();
export default clientService;

// Export types for external use
export type {
  PaginationParams as ClientPaginationParams,
  ClientSearchParams as ClientSearchParamsType,
  ClientQueryParams as ClientQueryParamsType,
  PaginatedResponse as ClientPaginatedResponse,
  ClientStats as ClientStatsType,
  BulkOperationResult as ClientBulkOperationResult,
};
