import fetchApi from '@/shared/services/api';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';

/**
 * Stock Movement interfaces
 */
export enum MovementType {
  PURCHASE = 'PURCHASE',
  SALE = 'SALE',
  RETURN_CUSTOMER = 'RETURN_CUSTOMER',
  RETURN_SUPPLIER = 'RETURN_SUPPLIER',
  ADJUSTMENT_IN = 'ADJUSTMENT_IN',
  ADJUSTMENT_OUT = 'ADJUSTMENT_OUT',
  ADJUSTMENT = 'ADJUSTMENT',
  TRANSFER_IN = 'TRANSFER_IN',
  TRANSFER_OUT = 'TRANSFER_OUT',
  RECOUNT = 'RECOUNT',
  LOSS = 'LOSS',
  REORDER_TRIGGER = 'REORDER_TRIGGER'
}

export interface StockMovement {
  id: string;
  businessId: string;
  inventoryItemId: string;
  warehouseId: string;
  movementType: MovementType;
  quantity: number;
  previousQuantity?: number;
  newQuantity?: number;
  unitCost?: number;
  reference?: string;
  notes?: string;
  movedBy: string;
  movementDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecordStockMovementRequest {
  inventoryItemId: string;
  warehouseId: string;
  movementType: MovementType;
  quantity: number;
  unitCost?: number;
  reference?: string;
  notes?: string;
}

export interface StockMovementFilterRequest {
  inventoryItemId?: string;
  warehouseId?: string;
  movementType?: MovementType;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  size?: number;
}

/**
 * Stock Movement Service
 * Enterprise-level service for stock movement operations
 */
class StockMovementService {
  private readonly baseUrl = '/api/v1/inventory/stock-movements';

  /**
   * Generate idempotency key for mutations
   */
  private generateIdempotencyKey(): string {
    return `stock-mov-${uuidv4()}`;
  }

  /**
   * Record a new stock movement
   */
  async recordMovement(data: RecordStockMovementRequest, businessId: string): Promise<StockMovement> {
    try {
      this.validateMovementData(data);
      
      const response = await fetchApi(this.baseUrl, {
        method: 'POST',
        body: JSON.stringify(data),
        headers: {
          'Content-Type': 'application/json',
          'X-Business-Id': businessId,
          'Idempotency-Key': this.generateIdempotencyKey(),
        },
      });
      
      toast.success('Stock movement recorded', {
        description: `${data.movementType} movement of ${data.quantity} units recorded.`,
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, 'Failed to record stock movement');
      throw error;
    }
  }

  /**
   * Get movements with pagination
   */
  async getMovements(businessId: string, page = 0, size = 20): Promise<StockMovement[]> {
    try {
      const response = await fetchApi(`${this.baseUrl}?page=${page}&size=${size}`, {
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, 'Failed to fetch stock movements');
      throw error;
    }
  }

  /**
   * Get a single movement by ID
   */
  async getMovementById(movementId: string, businessId: string): Promise<StockMovement> {
    try {
      const response = await fetchApi(`${this.baseUrl}/${movementId}`, {
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, `Failed to fetch movement ${movementId}`);
      throw error;
    }
  }

  /**
   * Get movements for a specific item
   */
  async getItemMovements(itemId: string, businessId: string): Promise<StockMovement[]> {
    try {
      const response = await fetchApi(`${this.baseUrl}/items/${itemId}`, {
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, `Failed to fetch movements for item ${itemId}`);
      throw error;
    }
  }

  /**
   * Get movements for a specific warehouse
   */
  async getWarehouseMovements(warehouseId: string, businessId: string): Promise<StockMovement[]> {
    try {
      const response = await fetchApi(`${this.baseUrl}/warehouses/${warehouseId}`, {
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, `Failed to fetch movements for warehouse ${warehouseId}`);
      throw error;
    }
  }

  /**
   * Filter movements with advanced criteria
   */
  async filterMovements(filter: StockMovementFilterRequest, businessId: string): Promise<StockMovement[]> {
    try {
      const response = await fetchApi(`${this.baseUrl}/filter`, {
        method: 'POST',
        body: JSON.stringify(filter),
        headers: {
          'Content-Type': 'application/json',
          'X-Business-Id': businessId,
        },
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, 'Failed to filter stock movements');
      throw error;
    }
  }

  /**
   * Validate movement data
   */
  private validateMovementData(data: RecordStockMovementRequest): void {
    if (!data.inventoryItemId) {
      throw new Error('Inventory item ID is required');
    }
    if (!data.warehouseId) {
      throw new Error('Warehouse ID is required');
    }
    if (!data.movementType) {
      throw new Error('Movement type is required');
    }
    if (data.quantity === undefined || data.quantity === null || data.quantity === 0) {
      throw new Error('Quantity must be greater than zero');
    }
    if (data.unitCost !== undefined && data.unitCost < 0) {
      throw new Error('Unit cost cannot be negative');
    }
    if (data.reference && data.reference.length > 255) {
      throw new Error('Reference cannot exceed 255 characters');
    }
    if (data.notes && data.notes.length > 500) {
      throw new Error('Notes cannot exceed 500 characters');
    }
  }

  /**
   * Handle service errors
   */
  private handleError(error: any, context: string): void {
    console.error(`StockMovementService Error [${context}]:`, error);
    
    let message = 'An unexpected error occurred';
    
    if (error.response?.data?.message) {
      message = error.response.data.message;
    } else if (error.message) {
      message = error.message;
    }
    
    toast.error('Operation Failed', {
      description: message,
    });
  }
}

// Export singleton instance
const stockMovementService = new StockMovementService();
export default stockMovementService;

