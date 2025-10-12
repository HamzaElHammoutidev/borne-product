import fetchApi from '@/shared/services/api';
import { toast } from 'sonner';

/**
 * Inventory Item interfaces
 */
export enum UnitOfMeasure {
  UNIT = 'UNIT',
  PIECE = 'PIECE',
  BOX = 'BOX',
  CARTON = 'CARTON',
  PALLET = 'PALLET',
  KG = 'KG',
  GRAM = 'GRAM',
  TON = 'TON',
  LITER = 'LITER',
  ML = 'ML',
  GALLON = 'GALLON',
  METER = 'METER',
  CM = 'CM',
  FOOT = 'FOOT',
  HOUR = 'HOUR',
  DAY = 'DAY'
}

export interface InventoryItem {
  id: string;
  businessId: string;
  productId?: string;
  name: string;
  sku?: string;
  description?: string;
  category?: string;
  unitOfMeasure: UnitOfMeasure;
  reorderPoint?: number;
  reorderQuantity?: number;
  isActive: boolean;
  createdBy: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateInventoryItemRequest {
  productId?: string;
  name: string;
  sku?: string;
  description?: string;
  category?: string;
  unitOfMeasure: UnitOfMeasure;
  reorderPoint?: number;
  reorderQuantity?: number;
}

export interface UpdateInventoryItemRequest {
  productId?: string;
  name?: string;
  sku?: string;
  description?: string;
  category?: string;
  unitOfMeasure?: UnitOfMeasure;
  reorderPoint?: number;
  reorderQuantity?: number;
}

export interface InventoryItemStats {
  totalItems: number;
  activeItems: number;
  inactiveItems: number;
  lowStockCount: number;
  totalStockValue: number;
  itemsWithReorderRules: number;
}

/**
 * Inventory Item Service
 * Enterprise-level service for inventory item management
 */
class InventoryItemService {
  private readonly baseUrl = '/api/v1/inventory/items';

  /**
   * Get all inventory items for a business
   */
  async getItems(businessId: string, isActive?: boolean): Promise<InventoryItem[]> {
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
      this.handleError(error, 'Failed to fetch inventory items');
      throw error;
    }
  }

  /**
   * Get a single inventory item by ID
   */
  async getItem(itemId: string, businessId: string): Promise<InventoryItem> {
    try {
      const response = await fetchApi(`${this.baseUrl}/${itemId}`, {
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, `Failed to fetch inventory item ${itemId}`);
      throw error;
    }
  }

  /**
   * Create a new inventory item
   */
  async createItem(data: CreateInventoryItemRequest, businessId: string): Promise<InventoryItem> {
    try {
      this.validateItemData(data);
      
      const response = await fetchApi(this.baseUrl, {
        method: 'POST',
        body: JSON.stringify(data),
        headers: {
          'Content-Type': 'application/json',
          'X-Business-Id': businessId,
        },
      });
      
      toast.success('Inventory item created', {
        description: `${data.name} has been added to inventory.`,
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, 'Failed to create inventory item');
      throw error;
    }
  }

  /**
   * Update an existing inventory item
   */
  async updateItem(itemId: string, data: UpdateInventoryItemRequest, businessId: string): Promise<InventoryItem> {
    try {
      this.validateItemData(data, true);
      
      const response = await fetchApi(`${this.baseUrl}/${itemId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
        headers: {
          'Content-Type': 'application/json',
          'X-Business-Id': businessId,
        },
      });
      
      toast.success('Inventory item updated', {
        description: `Changes have been saved.`,
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, `Failed to update inventory item ${itemId}`);
      throw error;
    }
  }

  /**
   * Delete an inventory item
   */
  async deleteItem(itemId: string, businessId: string): Promise<void> {
    try {
      await fetchApi(`${this.baseUrl}/${itemId}`, {
        method: 'DELETE',
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      toast.success('Inventory item deleted', {
        description: 'The item has been removed from inventory.',
      });
    } catch (error) {
      this.handleError(error, `Failed to delete inventory item ${itemId}`);
      throw error;
    }
  }

  /**
   * Search inventory items by name or SKU
   */
  async searchItems(query: string, businessId: string): Promise<InventoryItem[]> {
    try {
      if (!query || query.trim().length < 2) {
        throw new Error('Search query must be at least 2 characters long');
      }
      
      const response = await fetchApi(`${this.baseUrl}/search?q=${encodeURIComponent(query)}`, {
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, 'Failed to search inventory items');
      throw error;
    }
  }

  /**
   * Get low stock items
   */
  async getLowStockItems(businessId: string): Promise<InventoryItem[]> {
    try {
      const response = await fetchApi(`${this.baseUrl}/low-stock`, {
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, 'Failed to fetch low stock items');
      throw error;
    }
  }

  /**
   * Get inventory statistics
   */
  async getItemStats(businessId: string): Promise<InventoryItemStats> {
    try {
      const response = await fetchApi(`${this.baseUrl}/stats`, {
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, 'Failed to fetch inventory statistics');
      throw error;
    }
  }

  /**
   * Validate inventory item data
   */
  private validateItemData(data: CreateInventoryItemRequest | UpdateInventoryItemRequest, isUpdate = false): void {
    if (!isUpdate && (!data.name || data.name.trim().length === 0)) {
      throw new Error('Item name is required');
    }
    
    if (data.name && (data.name.trim().length < 2 || data.name.trim().length > 255)) {
      throw new Error('Item name must be between 2 and 255 characters');
    }
    
    if (data.sku && !/^[A-Z0-9-]{3,100}$/.test(data.sku)) {
      throw new Error('SKU must be 3-100 characters (A-Z, 0-9, hyphen only)');
    }
    
    if (data.description && data.description.length > 5000) {
      throw new Error('Description cannot exceed 5000 characters');
    }
    
    if (data.reorderPoint !== undefined && data.reorderPoint < 0) {
      throw new Error('Reorder point cannot be negative');
    }
    
    if (data.reorderQuantity !== undefined && data.reorderQuantity < 0) {
      throw new Error('Reorder quantity cannot be negative');
    }
  }

  /**
   * Handle service errors with proper logging and user feedback
   */
  private handleError(error: any, context: string): void {
    console.error(`InventoryItemService Error [${context}]:`, error);
    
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
const inventoryItemService = new InventoryItemService();
export default inventoryItemService;

