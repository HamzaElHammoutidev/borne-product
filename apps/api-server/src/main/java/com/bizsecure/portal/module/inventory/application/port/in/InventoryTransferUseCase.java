package com.bizsecure.portal.module.inventory.application.port.in;

import com.bizsecure.portal.module.inventory.application.dto.InitiateTransferRequest;
import com.bizsecure.portal.module.inventory.application.dto.TransferResponse;
import com.bizsecure.portal.module.inventory.application.dto.TransferTrackingResponse;

import java.util.List;
import java.util.UUID;

/**
 * Use Case Interface for Inventory Transfer Operations
 * Defines all operations for managing inventory transfers between warehouses
 */
public interface InventoryTransferUseCase {
    
    /**
     * Initiate a new inventory transfer
     */
    TransferResponse initiateTransfer(InitiateTransferRequest request, UUID businessId, UUID userId);
    
    /**
     * Complete an inventory transfer
     */
    TransferResponse completeTransfer(UUID transferId, UUID businessId, UUID userId);
    
    /**
     * Cancel an inventory transfer
     */
    TransferResponse cancelTransfer(UUID transferId, String reason, UUID businessId, UUID userId);
    
    /**
     * Get transfer by ID
     */
    TransferResponse getTransferById(UUID transferId, UUID businessId);
    
    /**
     * List all transfers for a business
     */
    List<TransferResponse> listTransfers(UUID businessId);
    
    /**
     * List transfers filtered by status
     */
    List<TransferResponse> listTransfersByStatus(UUID businessId, String status);
    
    /**
     * Get pending transfers
     */
    List<TransferResponse> getPendingTransfers(UUID businessId);
    
    /**
     * Track a transfer (get detailed status)
     */
    TransferTrackingResponse trackTransfer(UUID transferId, UUID businessId);
}

