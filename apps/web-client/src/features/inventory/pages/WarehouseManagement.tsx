import React, { useState, useMemo, useCallback } from 'react';
import { format } from 'date-fns';
import { 
  PlusCircle, 
  Edit, 
  Trash2, 
  RefreshCw,
  Warehouse,
  MapPin,
  Star,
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
import { useWarehouses } from '../hooks/useWarehouses';
import { WarehouseLocation } from '../services/warehouseService';
import WarehouseForm from '../components/WarehouseForm';

const WarehouseManagement = () => {
  const { user } = useAuth();
  const businessId = user?.businessId || '';
  
  // State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedWarehouse, setSelectedWarehouse] = useState<WarehouseLocation | null>(null);
  
  // Data fetching
  const {
    warehouses,
    isLoading,
    refetch,
    createWarehouse,
    updateWarehouse,
    deleteWarehouse,
    setPrimaryWarehouse,
    isCreating,
    isUpdating,
  } = useWarehouses(businessId);
  
  // Handlers (defined before columns/actions to avoid hoisting issues)
  const handleCreateWarehouse = useCallback(() => {
    setSelectedWarehouse(null);
    setIsFormOpen(true);
  }, []);
  
  const handleEditWarehouse = useCallback((warehouse: WarehouseLocation) => {
    setSelectedWarehouse(warehouse);
    setIsFormOpen(true);
  }, []);
  
  const handleDeleteWarehouse = useCallback(async (warehouse: WarehouseLocation) => {
    if (warehouse.isPrimary) {
      alert('Cannot delete primary warehouse. Set another warehouse as primary first.');
      return;
    }
    
    if (confirm(`Are you sure you want to delete "${warehouse.name}"?`)) {
      deleteWarehouse(warehouse.id);
    }
  }, [deleteWarehouse]);
  
  const handleFormSubmit = useCallback((data: any) => {
    if (selectedWarehouse) {
      updateWarehouse({ id: selectedWarehouse.id, data });
    } else {
      createWarehouse(data);
    }
    setIsFormOpen(false);
  }, [selectedWarehouse, createWarehouse, updateWarehouse]);
  
  const handleFormClose = useCallback(() => {
    setIsFormOpen(false);
    setSelectedWarehouse(null);
  }, []);
  
  // DataTable columns
  const columns: Column<WarehouseLocation>[] = useMemo(() => [
    {
      key: 'code',
      label: 'Code',
      render: (warehouse) => (
        <div className="font-medium text-gray-900 flex items-center gap-2">
          {warehouse.code}
          {warehouse.isPrimary && (
            <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
          )}
        </div>
      ),
    },
    {
      key: 'name',
      label: 'Warehouse Name',
      render: (warehouse) => (
        <div>
          <div className="font-medium text-gray-900">{warehouse.name}</div>
          {warehouse.city && (
            <div className="text-sm text-gray-500 flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {warehouse.city}, {warehouse.country}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'address',
      label: 'Address',
      render: (warehouse) => (
        <span className="text-sm text-gray-600">
          {warehouse.address || '-'}
        </span>
      ),
    },
    {
      key: 'capacity',
      label: 'Capacity',
      render: (warehouse) => (
        <span className="text-sm text-gray-600">
          {warehouse.capacity ? `${warehouse.capacity} units` : '-'}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (warehouse) => (
        <div className="flex flex-col gap-1">
          <Badge variant={warehouse.isActive ? 'default' : 'secondary'}>
            {warehouse.isActive ? 'Active' : 'Inactive'}
          </Badge>
          {warehouse.isPrimary && (
            <Badge variant="outline" className="text-yellow-600 border-yellow-600">
              Primary
            </Badge>
          )}
        </div>
      ),
    },
    {
      key: 'createdAt',
      label: 'Created',
      render: (warehouse) => (
        <span className="text-sm text-gray-600">
          {format(new Date(warehouse.createdAt), 'dd/MM/yyyy')}
        </span>
      ),
    },
  ], []);
  
  // Actions
  const actions: Action<WarehouseLocation>[] = useMemo(() => [
    {
      label: 'Set as Primary',
      icon: Star,
      onClick: (warehouse) => setPrimaryWarehouse(warehouse.id),
      variant: 'ghost',
      hidden: (warehouse) => warehouse.isPrimary,
    },
    {
      label: 'Edit',
      icon: Edit,
      onClick: handleEditWarehouse,
      variant: 'ghost',
    },
    {
      label: 'Delete',
      icon: Trash2,
      onClick: handleDeleteWarehouse,
      variant: 'ghost',
      className: 'text-red-600 hover:text-red-700',
      hidden: (warehouse) => warehouse.isPrimary,
    },
  ], [setPrimaryWarehouse, handleEditWarehouse, handleDeleteWarehouse]);
  
  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Warehouses</h1>
          <p className="text-gray-500">Manage warehouse locations</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={handleCreateWarehouse}>
            <PlusCircle className="h-4 w-4 mr-2" />
            New Warehouse
          </Button>
        </div>
      </div>
      
      {/* Warehouse Count */}
      <div className="bg-white p-4 rounded-lg shadow border">
        <div className="flex items-center gap-4">
          <Warehouse className="h-8 w-8 text-blue-600" />
          <div>
            <div className="text-sm font-medium text-gray-500">Total Warehouses</div>
            <div className="text-2xl font-bold">{warehouses.length}</div>
          </div>
        </div>
      </div>
      
      {/* Data Table */}
      {isLoading ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <div className="animate-pulse">Loading warehouses...</div>
        </div>
      ) : warehouses.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <Warehouse className="h-12 w-12 mx-auto text-gray-400 mb-4" />
          <div className="text-lg font-medium text-gray-900 mb-2">No warehouses found</div>
          <div className="text-gray-500 mb-4">Create your first warehouse location</div>
          <Button onClick={handleCreateWarehouse}>
            <PlusCircle className="h-4 w-4 mr-2" />
            Create Warehouse
          </Button>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow">
          <DataTable
            data={warehouses}
            columns={columns}
            actions={actions}
            isLoading={isLoading}
            keyExtractor={(warehouse) => warehouse.id}
          />
        </div>
      )}
      
      {/* Form Dialog */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {selectedWarehouse ? 'Edit Warehouse' : 'New Warehouse'}
            </DialogTitle>
          </DialogHeader>
          <WarehouseForm
            warehouse={selectedWarehouse}
            onSubmit={handleFormSubmit}
            onCancel={handleFormClose}
            isSubmitting={isCreating || isUpdating}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WarehouseManagement;

