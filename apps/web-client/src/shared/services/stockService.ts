/**
 * Stock Service - Enterprise-level service for managing inventory and stock movements
 * Handles all stock-related operations with encrypted data
 */

import { toast } from 'sonner';
import fetchApi from './api';

/**
 * Stock movement types
 */
export enum MovementType {
  PURCHASE = 'PURCHASE',
  SALE = 'SALE',
  RETURN_CUSTOMER = 'RETURN_CUSTOMER',
  RETURN_SUPPLIER = 'RETURN_SUPPLIER',
  ADJUSTMENT = 'ADJUSTMENT',
  ADJUSTMENT_IN = 'ADJUSTMENT_IN',
  ADJUSTMENT_OUT = 'ADJUSTMENT_OUT',
  LOSS = 'LOSS',
}

/**
 * Movement type info
 */
export interface MovementTypeInfo {
  code: string;
  displayName: string;
  description: string;
  incoming: boolean;
}

/**
 * Stock movement interface
 */
export interface StockMovement {
  id: string;
  businessId: string;
  productId: string;
  productName?: string;
  productCode?: string;
  movementType: MovementType;
  movementTypeDisplay: string;
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  unitCost?: number;
  reference?: string;  // Encrypted
  notes?: string;  // Encrypted
  movementDate: string;
  userId: string;
  userName?: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Current stock response
 */
export interface CurrentStockResponse {
  productId: string;
  productName: string;
  productCode: string;
  currentQuantity: number;
  stockAlertThreshold?: number;
  isLowStock: boolean;
  averageCost?: number;
  totalValue?: number;
  lastMovementDate?: string;
  lastMovementType?: string;
  totalMovements: number;
}

/**
 * Create stock movement input
 */
export interface CreateStockMovementInput {
  productId: string;
  movementType: MovementType;
  quantity: number;
  unitCost?: number;
  reference?: string;
  notes?: string;
  movementDate?: string;
}

/**
 * Update stock input (simplified adjustment)
 */
export interface UpdateStockInput {
  productId: string;
  newQuantity: number;
  reason?: string;
  reference?: string;
}

/**
 * Stock movement list response
 */
export interface StockMovementListResponse {
  movements: StockMovement[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

/**
 * Stock filters
 */
export interface StockFilters {
  page?: number;
  size?: number;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
  productId?: string;
  movementType?: MovementType;
  startDate?: string;
  endDate?: string;
}

/**
 * Stock service error
 */
export class StockServiceError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode?: number,
    public details?: any
  ) {
    super(message);
    this.name = 'StockServiceError';
  }
}

class StockService {
  private readonly baseUrl = '/stock';
  private readonly defaultPageSize = 50;
  private readonly maxPageSize = 200;

  /**
   * Create a new stock movement
   */
  async createStockMovement(movementData: CreateStockMovementInput): Promise<StockMovement> {
    try {
      this.validateStockMovementInputData(movementData);

      const response = await fetchApi(`${this.baseUrl}/movements`, {
        method: 'POST',
        body: JSON.stringify(movementData),
        headers: {
          'Content-Type': 'application/json',
        },
      });

      toast.success('Stock movement created successfully', {
        description: `Stock ${movementData.movementType} recorded.`,
      });

      return response.data || response;
    } catch (error) {
      this.handleError(error, 'Failed to create stock movement');
      throw error;
    }
  }

  /**
   * Adjust stock quantity (simplified)
   */
  async adjustStock(adjustmentData: UpdateStockInput): Promise<StockMovement> {
    try {
      if (!adjustmentData.productId) {
        throw new StockServiceError('Product ID is required', 'MISSING_PRODUCT_ID', 400);
      }

      if (adjustmentData.newQuantity < 0) {
        throw new StockServiceError('Quantity cannot be negative', 'INVALID_QUANTITY', 400);
      }

      const response = await fetchApi(`${this.baseUrl}/adjust`, {
        method: 'PUT',
        body: JSON.stringify(adjustmentData),
        headers: {
          'Content-Type': 'application/json',
        },
      });

      toast.success('Stock adjusted successfully');

      return response.data || response;
    } catch (error) {
      this.handleError(error, 'Failed to adjust stock');
      throw error;
    }
  }

  /**
   * Get stock movement by ID
   */
  async getStockMovement(movementId: string): Promise<StockMovement> {
    try {
      if (!movementId || typeof movementId !== 'string') {
        throw new StockServiceError('Movement ID is required', 'MISSING_ID', 400);
      }

      const response = await fetchApi(`${this.baseUrl}/movements/${movementId}`);
      return response.data || response;
    } catch (error) {
      this.handleError(error, `Failed to fetch stock movement ${movementId}`);
      throw error;
    }
  }

  /**
   * List stock movements with optional filtering and pagination
   */
  async getStockMovements(filters: StockFilters = {}): Promise<StockMovementListResponse> {
    try {
      const queryParams = this.buildQueryParams(filters);
      const response = await fetchApi(`${this.baseUrl}/movements?${queryParams}`);
      
      if (response.data) {
        return response.data;
      }
      
      return {
        movements: response.movements || [],
        totalElements: response.totalElements || 0,
        totalPages: response.totalPages || 0,
        currentPage: response.currentPage || 0,
        pageSize: response.pageSize || this.defaultPageSize
      };
    } catch (error) {
      this.handleError(error, 'Failed to fetch stock movements');
      throw error;
    }
  }

  /**
   * Get stock movements for a specific product
   */
  async getProductStockMovements(productId: string, page = 0, size = 50): Promise<StockMovement[]> {
    try {
      if (!productId) {
        throw new StockServiceError('Product ID is required', 'MISSING_PRODUCT_ID', 400);
      }

      const response = await fetchApi(`${this.baseUrl}/movements/product/${productId}?page=${page}&size=${size}`);
      
      if (Array.isArray(response)) {
        return response;
      }
      
      return response.data || response.movements || [];
    } catch (error) {
      this.handleError(error, `Failed to fetch stock movements for product ${productId}`);
      throw error;
    }
  }

  /**
   * Get current stock information for a product
   */
  async getCurrentStock(productId: string): Promise<CurrentStockResponse> {
    try {
      if (!productId) {
        throw new StockServiceError('Product ID is required', 'MISSING_PRODUCT_ID', 400);
      }

      const response = await fetchApi(`${this.baseUrl}/current/${productId}`);
      return response.data || response;
    } catch (error) {
      this.handleError(error, `Failed to fetch current stock for product ${productId}`);
      throw error;
    }
  }

  /**
   * Get stock movements by date range
   */
  async getMovementsByDateRange(startDate: string, endDate: string): Promise<StockMovement[]> {
    try {
      if (!startDate || !endDate) {
        throw new StockServiceError('Start and end dates are required', 'MISSING_DATES', 400);
      }

      const response = await fetchApi(
        `${this.baseUrl}/movements/date-range?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`
      );
      
      if (Array.isArray(response)) {
        return response;
      }
      
      return response.data || response.movements || [];
    } catch (error) {
      this.handleError(error, 'Failed to fetch movements by date range');
      throw error;
    }
  }

  /**
   * Get stock movements by type
   */
  async getMovementsByType(movementType: MovementType): Promise<StockMovement[]> {
    try {
      if (!movementType) {
        throw new StockServiceError('Movement type is required', 'MISSING_TYPE', 400);
      }

      const response = await fetchApi(`${this.baseUrl}/movements/type/${movementType}`);
      
      if (Array.isArray(response)) {
        return response;
      }
      
      return response.data || response.movements || [];
    } catch (error) {
      this.handleError(error, `Failed to fetch movements by type ${movementType}`);
      throw error;
    }
  }

  /**
   * Get available movement types
   */
  async getMovementTypes(): Promise<MovementTypeInfo[]> {
    try {
      const response = await fetchApi(`${this.baseUrl}/movement-types`);
      
      if (Array.isArray(response)) {
        return response;
      }
      
      return response.data || response.types || [];
    } catch (error) {
      this.handleError(error, 'Failed to fetch movement types');
      // Return default types if API fails
      return this.getDefaultMovementTypes();
    }
  }

  /**
   * Get default movement types
   */
  private getDefaultMovementTypes(): MovementTypeInfo[] {
    return [
      { code: 'PURCHASE', displayName: 'Purchase', description: 'Stock received from supplier', incoming: true },
      { code: 'SALE', displayName: 'Sale', description: 'Product sold to customer', incoming: false },
      { code: 'RETURN_CUSTOMER', displayName: 'Customer Return', description: 'Product returned by customer', incoming: true },
      { code: 'RETURN_SUPPLIER', displayName: 'Supplier Return', description: 'Product returned to supplier', incoming: false },
      { code: 'ADJUSTMENT', displayName: 'Adjustment', description: 'Manual stock adjustment', incoming: false },
      { code: 'ADJUSTMENT_IN', displayName: 'Stock Adjustment In', description: 'Manual stock increase', incoming: true },
      { code: 'ADJUSTMENT_OUT', displayName: 'Stock Adjustment Out', description: 'Manual stock decrease', incoming: false },
      { code: 'LOSS', displayName: 'Loss/Damage', description: 'Product lost or damaged', incoming: false },
    ];
  }

  /**
   * Build query parameters string
   */
  private buildQueryParams(filters: StockFilters): string {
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
    if (filters.productId) searchParams.append('productId', filters.productId);
    if (filters.movementType) searchParams.append('movementType', filters.movementType);
    if (filters.startDate) searchParams.append('startDate', filters.startDate);
    if (filters.endDate) searchParams.append('endDate', filters.endDate);

    return searchParams.toString();
  }

  /**
   * Validate stock movement input data
   */
  private validateStockMovementInputData(data: CreateStockMovementInput): void {
    if (!data.productId) {
      throw new StockServiceError('Product ID is required', 'MISSING_PRODUCT_ID', 400);
    }

    if (!data.movementType) {
      throw new StockServiceError('Movement type is required', 'MISSING_MOVEMENT_TYPE', 400);
    }

    if (data.quantity === undefined || data.quantity === null) {
      throw new StockServiceError('Quantity is required', 'MISSING_QUANTITY', 400);
    }

    if (data.quantity <= 0) {
      throw new StockServiceError('Quantity must be greater than 0', 'INVALID_QUANTITY', 400);
    }

    if (data.unitCost !== undefined && data.unitCost < 0) {
      throw new StockServiceError('Unit cost cannot be negative', 'INVALID_UNIT_COST', 400);
    }

    if (data.reference && data.reference.length > 255) {
      throw new StockServiceError('Reference must not exceed 255 characters', 'REFERENCE_TOO_LONG', 400);
    }

    if (data.notes && data.notes.length > 500) {
      throw new StockServiceError('Notes must not exceed 500 characters', 'NOTES_TOO_LONG', 400);
    }
  }

  /**
   * Handle service errors with proper logging and user feedback
   */
  private handleError(error: any, context: string): void {
    console.error(`StockService Error [${context}]:`, error);
    
    let message = 'An unexpected error occurred';
    let code = 'UNKNOWN_ERROR';
    let statusCode = 500;
    
    if (error instanceof StockServiceError) {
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

  /**
   * Format movement type display name
   */
  formatMovementType(type: MovementType): string {
    const types: Record<MovementType, string> = {
      [MovementType.PURCHASE]: 'Purchase',
      [MovementType.SALE]: 'Sale',
      [MovementType.RETURN_CUSTOMER]: 'Customer Return',
      [MovementType.RETURN_SUPPLIER]: 'Supplier Return',
      [MovementType.ADJUSTMENT]: 'Adjustment',
      [MovementType.ADJUSTMENT_IN]: 'Adjustment In',
      [MovementType.ADJUSTMENT_OUT]: 'Adjustment Out',
      [MovementType.LOSS]: 'Loss/Damage',
    };
    return types[type] || type;
  }

  /**
   * Check if movement type is incoming
   */
  isIncomingMovement(type: MovementType): boolean {
    return [
      MovementType.PURCHASE,
      MovementType.RETURN_CUSTOMER,
      MovementType.ADJUSTMENT_IN,
    ].includes(type);
  }

  /**
   * Check if movement type is outgoing
   */
  isOutgoingMovement(type: MovementType): boolean {
    return [
      MovementType.SALE,
      MovementType.RETURN_SUPPLIER,
      MovementType.ADJUSTMENT_OUT,
      MovementType.LOSS,
    ].includes(type);
  }
}

// Export singleton instance
const stockService = new StockService();
export default stockService;

