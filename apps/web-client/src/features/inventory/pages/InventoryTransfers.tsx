import React, { useState, useMemo, useCallback } from 'react';
import { format } from 'date-fns';
import { 
  PlusCircle, 
  RefreshCw,
  ArrowRightLeft,
  CheckCircle,
  XCircle,
  Clock,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DataTable, Column, Action } from '@/components/ui/data-table';
import { useAuth } from '@/context/AuthProvider';
import { useInventoryTransfers, usePendingTransfers } from '../hooks/useInventoryTransfers';
import { InventoryTransfer, TransferStatus } from '../services/inventoryTransferService';
import TransferForm from '../components/TransferForm';

const InventoryTransfers = () => {
  const { user } = useAuth();
  const businessId = user?.businessId || '';
  
  // State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<TransferStatus | undefined>(undefined);
  
  // Data fetching
  const {
    transfers,
    isLoading,
    refetch,
    initiateTransfer,
    completeTransfer,
    cancelTransfer,
    isInitiating,
  } = useInventoryTransfers(businessId, statusFilter);
  
  const { pendingTransfers } = usePendingTransfers(businessId);
  
  // Get status badge variant
  const getStatusBadgeVariant = (status: TransferStatus) => {
    switch (status) {
      case TransferStatus.COMPLETED:
        return 'default';
      case TransferStatus.IN_TRANSIT:
        return 'secondary';
      case TransferStatus.CANCELLED:
        return 'destructive';
      default:
        return 'outline';
    }
  };
  
  // Columns
  const columns: Column<InventoryTransfer>[] = useMemo(() => [
    {
      key: 'initiatedAt',
      label: 'Date',
      render: (transfer) => (
        <span className="text-sm">
          {format(new Date(transfer.initiatedAt), 'dd/MM/yyyy HH:mm')}
        </span>
      ),
    },
    {
      key: 'item',
      label: 'Item',
      render: (transfer) => (
        <div>
          <div className="font-medium">{transfer.itemName || 'Item'}</div>
          {transfer.itemSku && (
            <div className="text-sm text-gray-500">{transfer.itemSku}</div>
          )}
        </div>
      ),
    },
    {
      key: 'from',
      label: 'From',
      render: (transfer) => (
        <span className="text-sm text-gray-600">
          {transfer.fromWarehouseName || 'Warehouse'}
        </span>
      ),
    },
    {
      key: 'to',
      label: 'To',
      render: (transfer) => (
        <span className="text-sm text-gray-600">
          {transfer.toWarehouseName || 'Warehouse'}
        </span>
      ),
    },
    {
      key: 'quantity',
      label: 'Quantity',
      render: (transfer) => (
        <span className="font-medium">{transfer.quantity}</span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (transfer) => (
        <Badge variant={getStatusBadgeVariant(transfer.status)}>
          {transfer.status}
        </Badge>
      ),
    },
  ], []);
  
  // Actions
  const actions: Action<InventoryTransfer>[] = useMemo(() => [
    {
      label: 'Complete',
      icon: CheckCircle,
      onClick: (transfer) => completeTransfer(transfer.id),
      variant: 'ghost',
      className: 'text-green-600',
      hidden: (transfer) => transfer.status !== TransferStatus.PENDING && transfer.status !== TransferStatus.IN_TRANSIT,
    },
    {
      label: 'Cancel',
      icon: XCircle,
      onClick: (transfer) => {
        const reason = prompt('Reason for cancellation:');
        if (reason) {
          cancelTransfer({ transferId: transfer.id, reason });
        }
      },
      variant: 'ghost',
      className: 'text-red-600',
      hidden: (transfer) => transfer.status !== TransferStatus.PENDING && transfer.status !== TransferStatus.IN_TRANSIT,
    },
  ], [completeTransfer, cancelTransfer]);
  
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Inventory Transfers</h1>
          <p className="text-gray-500">Manage warehouse-to-warehouse transfers</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={() => setIsFormOpen(true)}>
            <PlusCircle className="h-4 w-4 mr-2" />
            New Transfer
          </Button>
        </div>
      </div>
      
      {/* Pending Transfers Alert */}
      {pendingTransfers && pendingTransfers.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-blue-600" />
            <div>
              <div className="font-medium text-blue-900">Pending Transfers</div>
              <div className="text-sm text-blue-700">
                {pendingTransfers.length} transfers waiting to be completed
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Status Filters */}
      <div className="flex gap-2">
        <Button
          variant={statusFilter === undefined ? 'default' : 'outline'}
          onClick={() => setStatusFilter(undefined)}
        >
          All
        </Button>
        <Button
          variant={statusFilter === TransferStatus.PENDING ? 'default' : 'outline'}
          onClick={() => setStatusFilter(TransferStatus.PENDING)}
        >
          Pending
        </Button>
        <Button
          variant={statusFilter === TransferStatus.IN_TRANSIT ? 'default' : 'outline'}
          onClick={() => setStatusFilter(TransferStatus.IN_TRANSIT)}
        >
          In Transit
        </Button>
        <Button
          variant={statusFilter === TransferStatus.COMPLETED ? 'default' : 'outline'}
          onClick={() => setStatusFilter(TransferStatus.COMPLETED)}
        >
          Completed
        </Button>
      </div>
      
      <div className="bg-white rounded-lg shadow">
        <DataTable
          data={transfers}
          columns={columns}
          actions={actions}
          isLoading={isLoading}
          keyExtractor={(transfer) => transfer.id}
        />
      </div>
      
      {/* Form Dialog */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>New Inventory Transfer</DialogTitle>
          </DialogHeader>
          <TransferForm
            onSubmit={(data) => {
              initiateTransfer(data);
              setIsFormOpen(false);
            }}
            onCancel={() => setIsFormOpen(false)}
            isSubmitting={isInitiating}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InventoryTransfers;

