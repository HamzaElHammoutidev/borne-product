/**
 * Product Service - Enterprise-level service with comprehensive error handling
 * Handles all product-related operations with real API integration
 */

import { 
  Product, 
  CreateProductInput, 
  UpdateProductInput, 
  ProductFilters, 
  ProductSearchResult,
  StockMovement,
  StockAdjustmentInput,
  BulkActionInput
} from '@/shared/types/product';
import { validateAndSanitize } from '@/shared/validation/validationSchemas';
import { productSchemas } from '@/shared/validation/validationSchemas';
import fetchApi from './api';
import { toast } from 'sonner';
import userDataService from './userDataService';

/**
 * Product statistics response
 */
export interface ProductStats {
  total: number;
  products: number;
  services: number;
  lowStock: number;
  outOfStock: number;
  totalValue: number;
}

/**
 * Product service error types
 */
export class ProductServiceError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode?: number,
    public details?: any
  ) {
    super(message);
    this.name = 'ProductServiceError';
  }
}

class ProductService {
  private readonly baseUrl = '/v1/catalog/products';
  private readonly defaultPageSize = 20;
  private readonly maxPageSize = 100;

  /**
   * Get business ID from multiple sources with fallback chain
   */
  private getBusinessId(enterpriseIdParam?: string): string | null {
    // Priority 1: Explicit parameter
    if (enterpriseIdParam && enterpriseIdParam !== 'default-enterprise') {
      return enterpriseIdParam;
    }
    
    // Priority 2: Direct localStorage key (used by SuperAdminContext)
    const localStorageId = localStorage.getItem('enterpriseId');
    if (localStorageId && localStorageId !== 'default-enterprise') {
      return localStorageId;
    }
    
    // Priority 3: UserDataService (from user object)
    const userServiceId = userDataService.getEnterpriseId();
    if (userServiceId && userServiceId !== 'default-enterprise') {
      return userServiceId;
    }
    
    return null;
  }

  /**
   * Get all products with optional filtering and pagination
   * Uses context-based filtering - backend automatically filters based on user's business context
   */
  async getProducts(filters: ProductFilters = {}): Promise<ProductSearchResult> {
    try {
      const queryParams = this.buildQueryParams(filters);
      const businessId = this.getBusinessId(filters.enterpriseId);
      
      // Always send X-Business-Id header if we have a valid business ID
      const options = businessId ? {
        headers: {
          'X-Business-Id': businessId
        }
      } : {};
      
      const response = await fetchApi(`${this.baseUrl}?${queryParams}`, options);
      
      // Handle both paginated and non-paginated responses
      if (Array.isArray(response)) {
        return {
          items: response,
          page: 1,
          size: response.length,
          total: response.length,
          totalPages: 1
        };
      }
      
      // Handle Spring Page format (from backend)
      if (response.content !== undefined) {
        return {
          items: response.content || [],
          page: (response.number || 0) + 1, // Spring uses 0-based, frontend uses 1-based
          size: response.size || this.defaultPageSize,
          total: response.totalElements || 0,
          totalPages: response.totalPages || 1
        };
      }
      
      // Handle legacy format
      return {
        items: response.data || response.items || [],
        page: response.page || filters.page || 1,
        size: response.size || response.limit || filters.size || this.defaultPageSize,
        total: response.total || response.totalElements || 0,
        totalPages: response.totalPages || Math.ceil((response.total || response.totalElements || 0) / (filters.size || this.defaultPageSize))
      };
    } catch (error) {
      this.handleError(error, 'Failed to fetch products');
      throw error;
    }
  }

  /**
   * Get products by enterprise (superadmin only)
   * Note: This uses context-based filtering. The backend automatically filters
   * products based on the authenticated user's business context from JWT claims.
   * For superadmin viewing a specific enterprise, the enterprise context should be
   * set via headers or impersonation mechanism.
   */
  async getProductsByEnterprise(
    enterpriseId: string,
    filters: ProductFilters = {}
  ): Promise<ProductSearchResult> {
    try {
      // Validate enterprise ID
      if (!enterpriseId || enterpriseId.trim().length === 0) {
        throw new ProductServiceError('Enterprise ID is required', 'MISSING_ENTERPRISE_ID', 400);
      }

      // Use the regular products endpoint with context-based filtering
      // The backend should handle enterprise filtering via JWT context
      const queryParams = this.buildQueryParams(filters);
      const response = await fetchApi(`${this.baseUrl}?${queryParams}`, {
        headers: {
          // Add business context header for multi-tenant isolation
          'X-Business-Id': enterpriseId
        }
      });
      
      // Handle both paginated and non-paginated responses
      if (Array.isArray(response)) {
        return {
          items: response,
          page: filters.page || 1,
          size: filters.size || this.defaultPageSize,
          total: response.length,
          totalPages: 1
        };
      }
      
      // Handle Spring Page format
      if (response.content !== undefined) {
        return {
          items: response.content || [],
          page: (response.number || 0) + 1,
          size: response.size || this.defaultPageSize,
          total: response.totalElements || 0,
          totalPages: response.totalPages || 1
        };
      }
      
      return {
        items: response.data || response.items || [],
        page: response.page || filters.page || 1,
        size: response.size || response.limit || filters.size || this.defaultPageSize,
        total: response.total || response.totalElements || 0,
        totalPages: response.totalPages || Math.ceil((response.total || response.totalElements || 0) / (filters.size || this.defaultPageSize))
      };
    } catch (error) {
      this.handleError(error, `Failed to fetch products for enterprise ${enterpriseId}`);
      throw error;
    }
  }

  /**
   * Get a single product by ID
   */
  async getProduct(productId: string): Promise<Product> {
    try {
      if (!productId || typeof productId !== 'string') {
        throw new ProductServiceError('Product ID is required', 'MISSING_ID', 400);
      }

      const product = await fetchApi(`${this.baseUrl}/${productId}`);
      return product;
    } catch (error) {
      this.handleError(error, `Failed to fetch product ${productId}`);
      throw error;
    }
  }

  /**
   * Create a new product
   */
  async createProduct(productData: CreateProductInput): Promise<Product> {
    try {
      this.validateProductInputData(productData);

      // Get business ID using the helper method with fallback chain
      const businessId = this.getBusinessId();
      
      if (!businessId) {
        throw new ProductServiceError(
          'Valid business ID is required to create product',
          'MISSING_BUSINESS_ID',
          400
        );
      }

      // Add businessId to the request body to satisfy backend validation
      const requestBody = {
        ...productData,
        businessId: businessId,
      };

      const product = await fetchApi(this.baseUrl, {
        method: 'POST',
        body: JSON.stringify(requestBody),
        headers: {
          'Content-Type': 'application/json',
          'X-Business-Id': businessId,
        },
      });

      toast.success('Product created successfully', {
        description: `Product "${productData.name}" has been created.`,
      });

      return product;
    } catch (error) {
      this.handleError(error, 'Failed to create product');
      throw error;
    }
  }

  /**
   * Update an existing product
   */
  async updateProduct(productId: string, productData: UpdateProductInput): Promise<Product> {
    try {
      if (!productId || typeof productId !== 'string') {
        throw new ProductServiceError('Product ID is required', 'MISSING_ID', 400);
      }

      this.validateProductInputData(productData, true);

      // Get business ID using the helper method with fallback chain
      const businessId = this.getBusinessId();
      
      if (!businessId) {
        throw new ProductServiceError(
          'Valid business ID is required to update product',
          'MISSING_BUSINESS_ID',
          400
        );
      }

      // Generate idempotency key for this update operation
      const idempotencyKey = crypto.randomUUID();

      const product = await fetchApi(`${this.baseUrl}/${productId}`, {
        method: 'PUT',
        body: JSON.stringify(productData),
        headers: {
          'Content-Type': 'application/json',
          'X-Business-Id': businessId,
          'Idempotency-Key': idempotencyKey,
        },
      });

      toast.success('Product updated successfully', {
        description: `Product "${productData.name || 'Unknown'}" has been updated.`,
      });

      return product;
    } catch (error) {
      this.handleError(error, `Failed to update product ${productId}`);
      throw error;
    }
  }

  /**
   * Delete a product
   */
  async deleteProduct(productId: string): Promise<void> {
    try {
      if (!productId || typeof productId !== 'string') {
        throw new ProductServiceError('Product ID is required', 'MISSING_ID', 400);
      }

      // Get business ID using the helper method with fallback chain
      const businessId = this.getBusinessId();
      
      if (!businessId) {
        throw new ProductServiceError(
          'Valid business ID is required to delete product',
          'MISSING_BUSINESS_ID',
          400
        );
      }

      await fetchApi(`${this.baseUrl}/${productId}`, {
        method: 'DELETE',
        headers: {
          'X-Business-Id': businessId,
        },
      });

      toast.success('Product archived successfully', {
        description: 'The product has been archived and is no longer active.',
      });
    } catch (error) {
      this.handleError(error, `Failed to delete product ${productId}`);
      throw error;
    }
  }

  /**
   * Get product categories
   * Fetches categories from the database - no hardcoded fallbacks
   */
  async getCategories(enterpriseId?: string): Promise<string[]> {
    try {
      // Get business ID using the helper method with fallback chain
      const businessId = this.getBusinessId(enterpriseId);
      
      if (!businessId) {
        throw new ProductServiceError(
          'Valid business ID is required to fetch categories',
          'MISSING_BUSINESS_ID',
          400
        );
      }
      
      // Always send X-Business-Id header for multi-tenant isolation
      const response = await fetchApi('/v1/catalog/categories', {
        headers: {
          'X-Business-Id': businessId
        }
      });
      
      if (!response.success && response.success !== undefined) {
        throw new Error(response.message || 'Failed to fetch categories');
      }

      // Extract category names from the response
      const categories = response.data || response || [];
      if (Array.isArray(categories)) {
        return categories.map((cat: any) => cat.name || cat);
      }

      return [];
    } catch (error) {
      console.error('Error fetching categories:', error);
      this.handleError(error, 'Failed to fetch categories from database');
      throw error;
    }
  }

  /**
   * Search products by name or description
   */
  async searchProducts(query: string, filters: Omit<ProductFilters, 'query'> = {}): Promise<ProductSearchResult> {
    try {
      if (!query || query.trim().length < 2) {
        throw new ProductServiceError(
          'Search query must be at least 2 characters long',
          'INVALID_QUERY',
          400
        );
      }

      return this.getProducts({
        ...filters,
        query: query.trim()
      });
    } catch (error) {
      this.handleError(error, 'Failed to search products');
      throw error;
    }
  }

  /**
   * Get products by category
   */
  async getProductsByCategory(category: string, filters: Omit<ProductFilters, 'category'> = {}): Promise<ProductSearchResult> {
    try {
      if (!category || category.trim().length === 0) {
        throw new ProductServiceError('Category is required', 'MISSING_CATEGORY', 400);
      }

      return this.getProducts({
        ...filters,
        category: category.trim()
      });
    } catch (error) {
      this.handleError(error, 'Failed to get products by category');
      throw error;
    }
  }

  /**
   * Get product statistics
   * Uses context-based filtering - backend automatically filters based on user's business context
   */
  async getProductStats(enterpriseId?: string): Promise<ProductStats> {
    try {
      const businessId = this.getBusinessId(enterpriseId);
      
      // Always send X-Business-Id header if we have a valid business ID
      const options = businessId ? {
        headers: {
          'X-Business-Id': businessId
        }
      } : {};
      
      const response = await fetchApi(`${this.baseUrl}/stats`, options);
      
      // Map backend ProductStatsResponse to frontend ProductStats format
      return {
        total: Number(response.totalProducts || 0) + Number(response.totalServices || 0),
        products: Number(response.totalProducts || 0),
        services: Number(response.totalServices || 0),
        lowStock: Number(response.lowStockProducts || 0),
        outOfStock: Number(response.outOfStockProducts || 0),
        totalValue: Number(response.totalInventoryValue || 0)
      };
    } catch (error) {
      this.handleError(error, 'Failed to fetch product statistics');
      throw error;
    }
  }

  /**
   * Get stock movements for a product
   */
  async getStockMovements(productId: string, limit: number = 50): Promise<StockMovement[]> {
    try {
      if (!productId || typeof productId !== 'string') {
        throw new ProductServiceError('Product ID is required', 'MISSING_ID', 400);
      }

      const response = await fetchApi(`${this.baseUrl}/${productId}/stock/movements?limit=${limit}`);
      return response.data || response || [];
    } catch (error) {
      this.handleError(error, `Failed to fetch stock movements for product ${productId}`);
      throw error;
    }
  }

  /**
   * Adjust stock for a product
   */
  async adjustStock(adjustment: StockAdjustmentInput): Promise<void> {
    try {
      if (!adjustment.productId) {
        throw new ProductServiceError('Product ID is required', 'MISSING_PRODUCT_ID', 400);
      }

      // Get business ID using the helper method with fallback chain
      const businessId = this.getBusinessId();
      
      if (!businessId) {
        throw new ProductServiceError(
          'Valid business ID is required to adjust stock',
          'MISSING_BUSINESS_ID',
          400
        );
      }

      await fetchApi(`${this.baseUrl}/${adjustment.productId}/stock/adjust`, {
        method: 'POST',
        body: JSON.stringify(adjustment),
        headers: {
          'Content-Type': 'application/json',
          'X-Business-Id': businessId,
        },
      });

      toast.success('Stock adjusted successfully');
    } catch (error) {
      this.handleError(error, 'Failed to adjust stock');
      throw error;
    }
  }

  /**
   * Perform bulk actions
   */
  async bulkAction(action: BulkActionInput): Promise<void> {
    try {
      if (!action.productIds || action.productIds.length === 0) {
        throw new ProductServiceError('No product IDs provided', 'MISSING_PRODUCT_IDS', 400);
      }

      // Get business ID using the helper method with fallback chain
      const businessId = this.getBusinessId();
      
      if (!businessId) {
        throw new ProductServiceError(
          'Valid business ID is required for bulk actions',
          'MISSING_BUSINESS_ID',
          400
        );
      }

      await fetchApi(`${this.baseUrl}/bulk/${action.action}`, {
        method: 'POST',
        body: JSON.stringify({ productIds: action.productIds }),
        headers: {
          'Content-Type': 'application/json',
          'X-Business-Id': businessId,
        },
      });

      const actionLabels = {
        archive: 'archived',
        export: 'exported',
        import: 'imported'
      };

      toast.success(`Products ${actionLabels[action.action]} successfully`);
    } catch (error) {
      this.handleError(error, 'Failed to perform bulk action');
      throw error;
    }
  }

  /**
   * Export products to CSV
   */
  async exportProducts(filters?: ProductFilters): Promise<Blob> {
    try {
      const queryParams = this.buildQueryParams(filters || {});
      const response = await fetchApi(`${this.baseUrl}/export?${queryParams}`, {
        method: 'GET',
        headers: {
          'Accept': 'text/csv',
        },
      });

      // If response is already a Blob, return it
      if (response instanceof Blob) {
        return response;
      }

      // Otherwise, create CSV from data
      const csvContent = this.convertToCSV(response.data || response);
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      
      toast.success('Products exported successfully');
      return blob;
    } catch (error) {
      this.handleError(error, 'Failed to export products');
      throw error;
    }
  }

  /**
   * Import products from CSV
   */
  async importProducts(file: File): Promise<{ success: number; errors: any[] }> {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetchApi(`${this.baseUrl}/import`, {
        method: 'POST',
        body: formData,
        // Don't set Content-Type, let the browser set it with boundary
      });

      toast.success(`Import completed: ${response.success} products imported`);
      
      return {
        success: response.success || 0,
        errors: response.errors || []
      };
    } catch (error) {
      this.handleError(error, 'Failed to import products');
      throw error;
    }
  }

  /**
   * Sanitize and validate filter parameters
   */
  private sanitizeFilters(filters: ProductFilters): ProductFilters {
    const sanitized: ProductFilters = {};

    if (filters.query && typeof filters.query === 'string') {
      sanitized.query = filters.query.trim().substring(0, 255);
    }

    if (filters.type && ['product', 'service'].includes(filters.type)) {
      sanitized.type = filters.type;
    }

    if (filters.status && ['active', 'inactive'].includes(filters.status)) {
      sanitized.status = filters.status;
    }

    if (filters.category && typeof filters.category === 'string') {
      sanitized.category = filters.category.trim().substring(0, 100);
    }

    if (filters.supplier && typeof filters.supplier === 'string') {
      sanitized.supplier = filters.supplier.trim().substring(0, 255);
    }

    if (filters.stockFilter && ['low', 'negative', 'ok'].includes(filters.stockFilter)) {
      sanitized.stockFilter = filters.stockFilter;
    }

    if (typeof filters.page === 'number' && filters.page > 0) {
      sanitized.page = Math.floor(filters.page);
    }

    if (typeof filters.size === 'number' && filters.size > 0 && filters.size <= this.maxPageSize) {
      sanitized.size = Math.floor(filters.size);
    }

    const validSortFields = ['name', 'code', 'priceHT', 'type', 'category', 'stock', 'updatedAt'];
    if (filters.sortBy && validSortFields.includes(filters.sortBy)) {
      sanitized.sortBy = filters.sortBy as any;
    }

    const validSortOrders = ['asc', 'desc'];
    if (filters.sortOrder && validSortOrders.includes(filters.sortOrder)) {
      sanitized.sortOrder = filters.sortOrder as any;
    }

    return sanitized;
  }

  /**
   * Build query parameters string
   */
  private buildQueryParams(filters: ProductFilters): string {
    const sanitizedFilters = this.sanitizeFilters(filters);
    const searchParams = new URLSearchParams();

    // Pagination
    if (sanitizedFilters.page) searchParams.append('page', sanitizedFilters.page.toString());
    if (sanitizedFilters.size) {
      const size = Math.min(sanitizedFilters.size, this.maxPageSize);
      searchParams.append('size', size.toString());
    } else {
      searchParams.append('size', this.defaultPageSize.toString());
    }
    if (sanitizedFilters.sortBy) searchParams.append('sortBy', sanitizedFilters.sortBy);
    if (sanitizedFilters.sortOrder) searchParams.append('sortOrder', sanitizedFilters.sortOrder);

    // Filters
    if (sanitizedFilters.query) searchParams.append('q', sanitizedFilters.query);
    if (sanitizedFilters.type) searchParams.append('type', sanitizedFilters.type);
    // Status filter: 
    // - If status is explicitly provided (active/inactive), send it
    // - If status is undefined (meaning "all" was selected), don't send it (backend will return all)
    // Note: Frontend defaults to showing 'active' products only
    if (sanitizedFilters.status) {
      searchParams.append('status', sanitizedFilters.status);
    }
    if (sanitizedFilters.category) searchParams.append('category', sanitizedFilters.category);
    if (sanitizedFilters.supplier) searchParams.append('supplier', sanitizedFilters.supplier);
    if (sanitizedFilters.stockFilter) searchParams.append('stockFilter', sanitizedFilters.stockFilter);

    return searchParams.toString();
  }

  /**
   * Convert products to CSV format
   */
  private convertToCSV(products: Product[]): string {
    if (!products || products.length === 0) {
      return 'No data available';
    }

    // Define CSV headers
    const headers = [
      'ID',
      'Code',
      'Name',
      'Type',
      'Category',
      'Price HT',
      'TVA Rate',
      'Unit',
      'Stock',
      'Min Threshold',
      'Status',
      'Supplier',
      'Created At'
    ];

    // Create CSV content
    const csvRows = [headers.join(',')];

    products.forEach(product => {
      const row = [
        this.escapeCSVField(product.id),
        this.escapeCSVField(product.code),
        this.escapeCSVField(product.name),
        this.escapeCSVField(product.type),
        this.escapeCSVField(product.category || ''),
        this.escapeCSVField(product.priceHT.toString()),
        this.escapeCSVField(product.tvaRate.toString()),
        this.escapeCSVField(product.unit || ''),
        this.escapeCSVField(product.stock?.onHand?.toString() || ''),
        this.escapeCSVField(product.stock?.minThreshold?.toString() || ''),
        this.escapeCSVField(product.status),
        this.escapeCSVField(product.supplier || ''),
        this.escapeCSVField(product.createdAt ? new Date(product.createdAt).toISOString() : '')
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
   * Validate product data before submission
   */
  validateProductData(data: CreateProductInput | UpdateProductInput): { isValid: boolean; errors: string[] } {
    const schema = 'id' in data ? productSchemas.updateProduct : productSchemas.createProduct;
    const validation = validateAndSanitize(schema, data);
    
    return {
      isValid: validation.success,
      errors: validation.errors || []
    };
  }

  /**
   * Validate product input data
   */
  private validateProductInputData(data: CreateProductInput | UpdateProductInput, isUpdate = false): void {
    if (!isUpdate && (!data.name || data.name.trim().length === 0)) {
      throw new ProductServiceError('Product name is required', 'MISSING_NAME', 400);
    }

    if (data.name && data.name.trim().length > 255) {
      throw new ProductServiceError('Product name must not exceed 255 characters', 'NAME_TOO_LONG', 400);
    }

    if (!isUpdate && !data.code) {
      throw new ProductServiceError('Product code is required', 'MISSING_CODE', 400);
    }

    if (!isUpdate && !data.type) {
      throw new ProductServiceError('Product type is required', 'MISSING_TYPE', 400);
    }

    if (data.priceHT !== undefined && data.priceHT < 0) {
      throw new ProductServiceError('Price must be a positive number', 'INVALID_PRICE', 400);
    }

    if (data.tvaRate !== undefined && (data.tvaRate < 0 || data.tvaRate > 100)) {
      throw new ProductServiceError('VAT rate must be between 0 and 100', 'INVALID_VAT', 400);
    }
  }

  /**
   * Handle service errors with proper logging and user feedback
   */
  private handleError(error: any, context: string): void {
    console.error(`ProductService Error [${context}]:`, error);
    
    let message = 'An unexpected error occurred';
    let code = 'UNKNOWN_ERROR';
    let statusCode = 500;
    
    if (error instanceof ProductServiceError) {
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
   * Format product price for display
   */
  formatPrice(price: number, currency: string = 'EUR'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(price);
  }

  /**
   * Calculate price with VAT
   */
  calculatePriceWithVat(price: number, vatRate: number): number {
    return price * (1 + vatRate / 100);
  }

  /**
   * Calculate VAT amount
   */
  calculateVatAmount(price: number, vatRate: number): number {
    return price * (vatRate / 100);
  }

  /**
   * Get stock status for a product
   */
  getStockStatus(product: Product): 'ok' | 'low' | 'negative' {
    if (product.type === 'service' || !product.stock) {
      return 'ok';
    }

    const onHand = product.stock.onHand;
    const minThreshold = product.stock.minThreshold;

    if (onHand < 0) return 'negative';
    if (onHand <= minThreshold) return 'low';
    return 'ok';
  }

  /**
   * Check if product is low stock
   */
  isLowStock(product: Product): boolean {
    return this.getStockStatus(product) === 'low';
  }

  /**
   * Check if product has negative stock
   */
  hasNegativeStock(product: Product): boolean {
    return this.getStockStatus(product) === 'negative';
  }
}

// Export singleton instance
const productService = new ProductService();
export default productService;

// Export types for external use
export type {
  ProductStats as ProductStatsType,
};
