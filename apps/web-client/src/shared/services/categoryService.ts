/**
 * Category Service - Enterprise-level service for managing product categories
 * Handles all category-related operations with encrypted data
 */

import { toast } from 'sonner';
import fetchApi from './api';
import userDataService from './userDataService';

/**
 * Category interface
 */
export interface Category {
  id: string;
  businessId: string;
  name: string;  // Encrypted
  description?: string;  // Encrypted
  code?: string;  // Encrypted
  parentId?: string | null;
  sortOrder?: number;
  isActive: boolean;
  icon?: string;
  color?: string;
  productCount?: number;
  serviceCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Create category input
 */
export interface CreateCategoryInput {
  name: string;
  description?: string;
  code?: string;
  parentId?: string | null;
  sortOrder?: number;
  isActive?: boolean;
  icon?: string;
  color?: string;
}

/**
 * Update category input
 */
export interface UpdateCategoryInput {
  name?: string;
  description?: string;
  code?: string;
  parentId?: string | null;
  sortOrder?: number;
  isActive?: boolean;
  icon?: string;
  color?: string;
}

/**
 * Category list response
 */
export interface CategoryListResponse {
  categories: Category[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

/**
 * Category filters
 */
export interface CategoryFilters {
  page?: number;
  size?: number;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
  query?: string;
  parentId?: string | null;
}

/**
 * Category service error
 */
export class CategoryServiceError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode?: number,
    public details?: any
  ) {
    super(message);
    this.name = 'CategoryServiceError';
  }
}

class CategoryService {
  private readonly baseUrl = '/v1/catalog/categories';
  private readonly defaultPageSize = 50;
  private readonly maxPageSize = 200;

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
   * Get all categories with optional filtering and pagination
   */
  async getCategories(filters: CategoryFilters = {}): Promise<CategoryListResponse> {
    try {
      const queryParams = this.buildQueryParams(filters);
      const businessId = this.getBusinessId();
      
      if (!businessId) {
        throw new CategoryServiceError(
          'Valid business ID is required to fetch categories',
          'MISSING_BUSINESS_ID',
          400
        );
      }
      
      const response = await fetchApi(`${this.baseUrl}?${queryParams}`, {
        headers: {
          'X-Business-Id': businessId
        }
      });
      
      // Handle different response formats
      if (response.data) {
        return response.data;
      }
      
      return {
        categories: response.categories || [],
        totalElements: response.totalElements || 0,
        totalPages: response.totalPages || 0,
        currentPage: response.currentPage || 0,
        pageSize: response.pageSize || this.defaultPageSize
      };
    } catch (error) {
      this.handleError(error, 'Failed to fetch categories');
      throw error;
    }
  }

  /**
   * Get all categories without pagination
   */
  async getAllCategories(): Promise<Category[]> {
    try {
      const businessId = this.getBusinessId();
      
      if (!businessId) {
        throw new CategoryServiceError(
          'Valid business ID is required to fetch categories',
          'MISSING_BUSINESS_ID',
          400
        );
      }
      
      const response = await fetchApi(this.baseUrl, {
        headers: {
          'X-Business-Id': businessId
        }
      });
      
      if (Array.isArray(response)) {
        return response;
      }
      
      return response.data || response.categories || [];
    } catch (error) {
      this.handleError(error, 'Failed to fetch all categories');
      throw error;
    }
  }

  /**
   * Get a single category by ID
   */
  async getCategory(categoryId: string): Promise<Category> {
    try {
      if (!categoryId || typeof categoryId !== 'string') {
        throw new CategoryServiceError('Category ID is required', 'MISSING_ID', 400);
      }

      const response = await fetchApi(`${this.baseUrl}/${categoryId}`);
      return response.data || response;
    } catch (error) {
      this.handleError(error, `Failed to fetch category ${categoryId}`);
      throw error;
    }
  }

  /**
   * Create a new category
   */
  async createCategory(categoryData: CreateCategoryInput): Promise<Category> {
    try {
      this.validateCategoryInputData(categoryData);

      const response = await fetchApi(this.baseUrl, {
        method: 'POST',
        body: JSON.stringify(categoryData),
        headers: {
          'Content-Type': 'application/json',
        },
      });

      toast.success('Category created successfully', {
        description: `Category "${categoryData.name}" has been created.`,
      });

      return response.data || response;
    } catch (error) {
      this.handleError(error, 'Failed to create category');
      throw error;
    }
  }

  /**
   * Update an existing category
   */
  async updateCategory(categoryId: string, categoryData: UpdateCategoryInput): Promise<Category> {
    try {
      if (!categoryId || typeof categoryId !== 'string') {
        throw new CategoryServiceError('Category ID is required', 'MISSING_ID', 400);
      }

      this.validateCategoryInputData(categoryData, true);

      const response = await fetchApi(`${this.baseUrl}/${categoryId}`, {
        method: 'PUT',
        body: JSON.stringify(categoryData),
        headers: {
          'Content-Type': 'application/json',
        },
      });

      toast.success('Category updated successfully', {
        description: `Category has been updated.`,
      });

      return response.data || response;
    } catch (error) {
      this.handleError(error, `Failed to update category ${categoryId}`);
      throw error;
    }
  }

  /**
   * Delete a category
   */
  async deleteCategory(categoryId: string): Promise<void> {
    try {
      if (!categoryId || typeof categoryId !== 'string') {
        throw new CategoryServiceError('Category ID is required', 'MISSING_ID', 400);
      }

      await fetchApi(`${this.baseUrl}/${categoryId}`, {
        method: 'DELETE',
      });

      toast.success('Category deleted successfully', {
        description: 'The category has been permanently deleted.',
      });
    } catch (error) {
      this.handleError(error, `Failed to delete category ${categoryId}`);
      throw error;
    }
  }

  /**
   * Search categories
   */
  async searchCategories(query: string): Promise<Category[]> {
    try {
      if (!query || query.trim().length < 2) {
        throw new CategoryServiceError(
          'Search query must be at least 2 characters long',
          'INVALID_QUERY',
          400
        );
      }

      const response = await fetchApi(`${this.baseUrl}/search?query=${encodeURIComponent(query.trim())}`);
      
      if (Array.isArray(response)) {
        return response;
      }
      
      return response.data || response.categories || [];
    } catch (error) {
      this.handleError(error, 'Failed to search categories');
      throw error;
    }
  }

  /**
   * Get child categories
   */
  async getChildCategories(parentId: string): Promise<Category[]> {
    try {
      if (!parentId) {
        throw new CategoryServiceError('Parent ID is required', 'MISSING_PARENT_ID', 400);
      }

      const response = await fetchApi(`${this.baseUrl}/parent/${parentId}`);
      
      if (Array.isArray(response)) {
        return response;
      }
      
      return response.data || response.categories || [];
    } catch (error) {
      this.handleError(error, `Failed to fetch child categories for ${parentId}`);
      throw error;
    }
  }

  /**
   * Get root categories (categories without parent)
   */
  async getRootCategories(): Promise<Category[]> {
    try {
      const response = await fetchApi(`${this.baseUrl}/root`);
      
      if (Array.isArray(response)) {
        return response;
      }
      
      return response.data || response.categories || [];
    } catch (error) {
      this.handleError(error, 'Failed to fetch root categories');
      throw error;
    }
  }

  /**
   * Build query parameters string
   */
  private buildQueryParams(filters: CategoryFilters): string {
    const searchParams = new URLSearchParams();

    // Pagination
    if (filters.page !== undefined) searchParams.append('page', filters.page.toString());
    if (filters.size !== undefined) {
      const size = Math.min(filters.size, this.maxPageSize);
      searchParams.append('size', size.toString());
    } else {
      searchParams.append('size', this.defaultPageSize.toString());
    }
    if (filters.sortBy) searchParams.append('sortBy', filters.sortBy);
    if (filters.sortDirection) searchParams.append('sortDirection', filters.sortDirection);

    // Filters
    if (filters.query) searchParams.append('query', filters.query.trim());
    if (filters.parentId) searchParams.append('parentId', filters.parentId);

    return searchParams.toString();
  }

  /**
   * Validate category input data
   */
  private validateCategoryInputData(data: CreateCategoryInput | UpdateCategoryInput, isUpdate = false): void {
    if (!isUpdate && (!data.name || data.name.trim().length === 0)) {
      throw new CategoryServiceError('Category name is required', 'MISSING_NAME', 400);
    }

    if (data.name && data.name.trim().length > 100) {
      throw new CategoryServiceError('Category name must not exceed 100 characters', 'NAME_TOO_LONG', 400);
    }

    if (data.code && data.code.length > 20) {
      throw new CategoryServiceError('Category code must not exceed 20 characters', 'CODE_TOO_LONG', 400);
    }

    if (data.description && data.description.length > 1000) {
      throw new CategoryServiceError('Description must not exceed 1000 characters', 'DESCRIPTION_TOO_LONG', 400);
    }

    if (data.sortOrder !== undefined && (data.sortOrder < 0 || data.sortOrder > 9999)) {
      throw new CategoryServiceError('Sort order must be between 0 and 9999', 'INVALID_SORT_ORDER', 400);
    }
  }

  /**
   * Handle service errors with proper logging and user feedback
   */
  private handleError(error: any, context: string): void {
    console.error(`CategoryService Error [${context}]:`, error);
    
    let message = 'An unexpected error occurred';
    let code = 'UNKNOWN_ERROR';
    let statusCode = 500;
    
    if (error instanceof CategoryServiceError) {
      message = error.message;
      code = error.code;
      statusCode = error.statusCode || 500;
    } else if (error.response) {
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
}

// Export singleton instance
const categoryService = new CategoryService();
export default categoryService;

