import fetchApi from '@/shared/services/api';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';

/**
 * Inventory Transfer interfaces
 */
export enum TransferStatus {
  PENDING = 'PENDING',
  IN_TRANSIT = 'IN_TRANSIT',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export interface InventoryTransfer {
  id: string;
  businessId: string;
  inventoryItemId: string;
  fromWarehouseId: string;
  toWarehouseId: string;
  quantity: number;
  status: TransferStatus;
  reference?: string;
  notes?: string;
  initiatedBy: string;
  initiatedAt: string;
  completedBy?: string;
  completedAt?: string;
  cancelledBy?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
  // Display fields
  itemName?: string;
  itemSku?: string;
  fromWarehouseName?: string;
  toWarehouseName?: string;
}

export interface InitiateTransferRequest {
  inventoryItemId: string;
  fromWarehouseId: string;
  toWarehouseId: string;
  quantity: number;
  reference?: string;
  notes?: string;
}

export interface TransferTrackingResponse {
  id: string;
  businessId: string;
  inventoryItemId: string;
  itemName: string;
  itemSku?: string;
  fromWarehouseId: string;
  fromWarehouseName: string;
  fromWarehouseCode: string;
  toWarehouseId: string;
  toWarehouseName: string;
  toWarehouseCode: string;
  quantity: number;
  status: TransferStatus;
  reference?: string;
  initiatedAt: string;
  completedAt?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  transferDurationMinutes?: number;
  transferAgeHours?: number;
}

/**
 * Inventory Transfer Service
 * Enterprise-level service for inventory transfers between warehouses
 */
class InventoryTransferService {
  private readonly baseUrl = '/api/v1/inventory/transfers';

  /**
   * Generate idempotency key for mutations
   */
  private generateIdempotencyKey(): string {
    return `transfer-${uuidv4()}`;
  }

  /**
   * Initiate a new inventory transfer
   */
  async initiateTransfer(data: InitiateTransferRequest, businessId: string): Promise<InventoryTransfer> {
    try {
      this.validateTransferData(data);
      
      const response = await fetchApi(this.baseUrl, {
        method: 'POST',
        body: JSON.stringify(data),
        headers: {
          'Content-Type': 'application/json',
          'X-Business-Id': businessId,
          'Idempotency-Key': this.generateIdempotencyKey(),
        },
      });
      
      toast.success('Transfer initiated', {
        description: `Transfer of ${data.quantity} units has been initiated.`,
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, 'Failed to initiate transfer');
      throw error;
    }
  }

  /**
   * Complete an inventory transfer
   */
  async completeTransfer(transferId: string, businessId: string): Promise<InventoryTransfer> {
    try {
      const response = await fetchApi(`${this.baseUrl}/${transferId}/complete`, {
        method: 'POST',
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      toast.success('Transfer completed', {
        description: 'The transfer has been completed successfully.',
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, `Failed to complete transfer ${transferId}`);
      throw error;
    }
  }

  /**
   * Cancel an inventory transfer
   */
  async cancelTransfer(transferId: string, reason: string, businessId: string): Promise<InventoryTransfer> {
    try {
      const url = reason 
        ? `${this.baseUrl}/${transferId}/cancel?reason=${encodeURIComponent(reason)}`
        : `${this.baseUrl}/${transferId}/cancel`;
      
      const response = await fetchApi(url, {
        method: 'POST',
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      toast.success('Transfer cancelled', {
        description: 'The transfer has been cancelled.',
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, `Failed to cancel transfer ${transferId}`);
      throw error;
    }
  }

  /**
   * Get a single transfer by ID
   */
  async getTransfer(transferId: string, businessId: string): Promise<InventoryTransfer> {
    try {
      const response = await fetchApi(`${this.baseUrl}/${transferId}`, {
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, `Failed to fetch transfer ${transferId}`);
      throw error;
    }
  }

  /**
   * Get all transfers for a business
   */
  async getTransfers(businessId: string, status?: TransferStatus): Promise<InventoryTransfer[]> {
    try {
      const url = status 
        ? `${this.baseUrl}?status=${status}`
        : this.baseUrl;
      
      const response = await fetchApi(url, {
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, 'Failed to fetch transfers');
      throw error;
    }
  }

  /**
   * Get pending transfers
   */
  async getPendingTransfers(businessId: string): Promise<InventoryTransfer[]> {
    try {
      const response = await fetchApi(`${this.baseUrl}/pending`, {
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, 'Failed to fetch pending transfers');
      throw error;
    }
  }

  /**
   * Track a transfer (get detailed status)
   */
  async trackTransfer(transferId: string, businessId: string): Promise<TransferTrackingResponse> {
    try {
      const response = await fetchApi(`${this.baseUrl}/${transferId}/track`, {
        headers: {
          'X-Business-Id': businessId,
        },
      });
      
      return response.data || response;
    } catch (error) {
      this.handleError(error, `Failed to track transfer ${transferId}`);
      throw error;
    }
  }

  /**
   * Validate transfer data
   */
  private validateTransferData(data: InitiateTransferRequest): void {
    if (!data.inventoryItemId) {
      throw new Error('Inventory item ID is required');
    }
    if (!data.fromWarehouseId) {
      throw new Error('Source warehouse ID is required');
    }
    if (!data.toWarehouseId) {
      throw new Error('Destination warehouse ID is required');
    }
    if (data.fromWarehouseId === data.toWarehouseId) {
      throw new Error('Source and destination warehouses must be different');
    }
    if (data.quantity === undefined || data.quantity === null || data.quantity <= 0) {
      throw new Error('Quantity must be greater than zero');
    }
    if (data.reference && data.reference.length > 255) {
      throw new Error('Reference cannot exceed 255 characters');
    }
    if (data.notes && data.notes.length > 1000) {
      throw new Error('Notes cannot exceed 1000 characters');
    }
  }

  /**
   * Handle service errors
   */
  private handleError(error: any, context: string): void {
    console.error(`InventoryTransferService Error [${context}]:`, error);
    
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
const inventoryTransferService = new InventoryTransferService();
export default inventoryTransferService;

