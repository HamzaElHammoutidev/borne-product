import fetchApi from '@/shared/services/api';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';

/**
 * Warehouse interfaces
 */
export interface WarehouseLocation {
  id: string;
  businessId: string;
  name: string;
  code: string;
  address?: string;
  city?: string;
  postalCode?: string;
  country?: string;
  isPrimary: boolean;
  capacity?: number;
  isActive: boolean;
  managerId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateWarehouseRequest {
  name: string;
  code: string;
  address?: string;
  city?: string;
  postalCode?: string;
  country?: string;
  isPrimary?: boolean;
  capacity?: number;
  managerId?: string;
}

export interface UpdateWarehouseRequest {
  name?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  country?: string;
  capacity?: number;
  managerId?: string;
}

export interface StockLevelResponse {
  id: string;
  businessId: string;
  inventoryItemId: string;
  warehouseId: string;
  quantityOnHand: number;
  quantityReserved: number;
  quantityAvailable: number;
  lastCountedAt?: string;
  lastMovementAt?: string;
  itemName?: string;
  itemSku?: string;
  warehouseName?: string;
  warehouseCode?: string;
}

export interface WarehouseStockSummary {
  warehouseId: string;
  warehouseName: string;
  warehouseCode: string;
  totalItemsStocked: number;
  totalQuantityOnHand: number;
  totalQuantityReserved: number;
  totalQuantityAvailable: number;
  lowStockItemsCount: number;
}

/**
 * Warehouse Service
 * Enterprise-level service for warehouse management
 */
class WarehouseService {
  private readonly baseUrl = '/api/v1/inventory/warehouses';

  /**
   * Generate idempotency key for mutations
   */
  private generateIdempotencyKey(): string {
    return `warehouse-${uuidv4()}`;
  }

  /**
   * Get all warehouses for a business
   */
  async getWarehouses(businessId: string, isActive?: boolean): Promise<WarehouseLocation[]> {
    try {
      const url = isActive !== undefined 
        ? `${this.baseUrl}?isActive=${isActive}`
        : this.baseUrl;
      
      const response = await fetchApi(url, {
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, 'Failed to fetch warehouses');
      throw error;
    }
  }

  /**
   * Get a single warehouse by ID
   */
  async getWarehouse(warehouseId: string, businessId: string): Promise<WarehouseLocation> {
    try {
      const response = await fetchApi(`${this.baseUrl}/${warehouseId}`, {
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, `Failed to fetch warehouse ${warehouseId}`);
      throw error;
    }
  }

  /**
   * Create a new warehouse
   */
  async createWarehouse(data: CreateWarehouseRequest, businessId: string): Promise<WarehouseLocation> {
    try {
      this.validateWarehouseData(data);
      
      const response = await fetchApi(this.baseUrl, {
        method: 'POST',
        body: JSON.stringify(data),
        headers: {
          'Content-Type': 'application/json',
          'X-Business-Id': businessId,
          'Idempotency-Key': this.generateIdempotencyKey(),
        },
      });
      
      toast.success('Warehouse created', {
        description: `${data.name} has been added.`,
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, 'Failed to create warehouse');
      throw error;
    }
  }

  /**
   * Update an existing warehouse
   */
  async updateWarehouse(warehouseId: string, data: UpdateWarehouseRequest, businessId: string): Promise<WarehouseLocation> {
    try {
      this.validateWarehouseData(data, true);
      
      const response = await fetchApi(`${this.baseUrl}/${warehouseId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
        headers: {
          'Content-Type': 'application/json',
          'X-Business-Id': businessId,
          'Idempotency-Key': this.generateIdempotencyKey(),
        },
      });
      
      toast.success('Warehouse updated', {
        description: 'Changes have been saved.',
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, `Failed to update warehouse ${warehouseId}`);
      throw error;
    }
  }

  /**
   * Delete a warehouse
   */
  async deleteWarehouse(warehouseId: string, businessId: string): Promise<void> {
    try {
      await fetchApi(`${this.baseUrl}/${warehouseId}`, {
        method: 'DELETE',
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      toast.success('Warehouse deleted', {
        description: 'The warehouse has been removed.',
      });
    } catch (error) {
      this.handleError(error, `Failed to delete warehouse ${warehouseId}`);
      throw error;
    }
  }

  /**
   * Get stock levels for a warehouse
   */
  async getWarehouseStockLevels(warehouseId: string, businessId: string): Promise<StockLevelResponse[]> {
    try {
      const response = await fetchApi(`${this.baseUrl}/${warehouseId}/stock-levels`, {
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, `Failed to fetch stock levels for warehouse ${warehouseId}`);
      throw error;
    }
  }

  /**
   * Set a warehouse as primary
   */
  async setPrimaryWarehouse(warehouseId: string, businessId: string): Promise<WarehouseLocation> {
    try {
      const response = await fetchApi(`${this.baseUrl}/${warehouseId}/set-primary`, {
        method: 'POST',
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      toast.success('Primary warehouse set', {
        description: 'The warehouse has been set as primary.',
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, `Failed to set primary warehouse ${warehouseId}`);
      throw error;
    }
  }

  /**
   * Validate warehouse data
   */
  private validateWarehouseData(data: CreateWarehouseRequest | UpdateWarehouseRequest, isUpdate = false): void {
    if (!isUpdate) {
      const createData = data as CreateWarehouseRequest;
      if (!createData.name || createData.name.trim().length === 0) {
        throw new Error('Warehouse name is required');
      }
      if (!createData.code || createData.code.trim().length === 0) {
        throw new Error('Warehouse code is required');
      }
      if (!/^[A-Z0-9-]{2,50}$/.test(createData.code)) {
        throw new Error('Warehouse code must be 2-50 characters (A-Z, 0-9, hyphen)');
      }
    }
    
    if (data.name && (data.name.trim().length < 2 || data.name.trim().length > 255)) {
      throw new Error('Warehouse name must be between 2 and 255 characters');
    }
    
    if (data.capacity !== undefined && data.capacity <= 0) {
      throw new Error('Capacity must be greater than zero');
    }
  }

  /**
   * Handle service errors
   */
  private handleError(error: any, context: string): void {
    console.error(`WarehouseService Error [${context}]:`, error);
    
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
const warehouseService = new WarehouseService();
export default warehouseService;

