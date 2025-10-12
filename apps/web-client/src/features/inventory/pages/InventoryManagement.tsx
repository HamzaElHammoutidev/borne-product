import React, { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { 
  PlusCircle, 
  Edit, 
  Trash2, 
  Search, 
  RefreshCw,
  Package,
  AlertTriangle,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog';
import { DataTable, Column, Action } from '@/components/ui/data-table';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthProvider';
import { 
  useInventoryItems,
  useInventoryStats,
  useLowStockItems 
} from '../hooks/useInventoryItems';
import { InventoryItem, UnitOfMeasure } from '../services/inventoryItemService';
import InventoryItemForm from '../components/InventoryItemForm';
import userDataService from '@/shared/services/userDataService';

const InventoryManagement = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  // Use userDataService to get the enterprise ID (works for both regular users and superadmin)
  const businessId = userDataService.getEnterpriseId() || '';
  
  // State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<boolean | undefined>(undefined);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<InventoryItem | null>(null);
  
  // Data fetching
  const { 
    items, 
    isLoading, 
    refetch,
    createItem,
    updateItem,
    deleteItem,
    isCreating,
    isUpdating,
    isDeleting 
  } = useInventoryItems(businessId, activeFilter);
  
  const { stats } = useInventoryStats(businessId);
  const { lowStockItems } = useLowStockItems(businessId);
  
  // Filtered items
  const filteredItems = useMemo(() => {
    if (!searchQuery) return items;
    
    const query = searchQuery.toLowerCase();
    return items.filter(item => 
      item.name.toLowerCase().includes(query) ||
      item.sku?.toLowerCase().includes(query) ||
      item.category?.toLowerCase().includes(query)
    );
  }, [items, searchQuery]);
  
  // Handlers (defined before columns/actions to avoid hoisting issues)
  const handleCreateItem = useCallback(() => {
    setSelectedItem(null);
    setIsFormOpen(true);
  }, []);
  
  const handleEditItem = useCallback((item: InventoryItem) => {
    setSelectedItem(item);
    setIsFormOpen(true);
  }, []);
  
  const handleDeleteItem = useCallback((item: InventoryItem) => {
    setItemToDelete(item);
    setIsDeleteDialogOpen(true);
  }, []);
  
  const confirmDelete = useCallback(() => {
    if (itemToDelete) {
      deleteItem(itemToDelete.id);
      setIsDeleteDialogOpen(false);
      setItemToDelete(null);
    }
  }, [itemToDelete, deleteItem]);
  
  const cancelDelete = useCallback(() => {
    setIsDeleteDialogOpen(false);
    setItemToDelete(null);
  }, []);
  
  const handleFormSubmit = useCallback((data: any) => {
    if (selectedItem) {
      updateItem({ id: selectedItem.id, data });
    } else {
      createItem(data);
    }
    setIsFormOpen(false);
  }, [selectedItem, createItem, updateItem]);
  
  const handleFormClose = useCallback(() => {
    setIsFormOpen(false);
    setSelectedItem(null);
  }, []);
  
  // DataTable columns
  const columns: Column<InventoryItem>[] = useMemo(() => [
    {
      header: 'SKU',
      accessorKey: 'sku',
      cell: (item) => (
        <div className="font-medium text-gray-900">
          {item.sku || '-'}
        </div>
      ),
    },
    {
      header: 'Item Name',
      accessorKey: 'name',
      cell: (item) => (
        <div>
          <div className="font-medium text-gray-900">{item.name}</div>
          {item.description && (
            <div className="text-sm text-gray-500 truncate max-w-xs">
              {item.description}
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Linked Product',
      accessorKey: 'productId',
      cell: (item) => (
        <div>
          {item.productId ? (
            <Badge variant="default" className="bg-blue-100 text-blue-800">
              Linked
            </Badge>
          ) : (
            <Badge variant="outline" className="text-gray-500">
              None
            </Badge>
          )}
        </div>
      ),
    },
    {
      header: 'Category',
      accessorKey: 'category',
      cell: (item) => (
        <Badge variant="outline">{item.category || 'Uncategorized'}</Badge>
      ),
    },
    {
      header: 'Unit',
      accessorKey: 'unitOfMeasure',
      cell: (item) => (
        <span className="text-sm text-gray-600">{item.unitOfMeasure}</span>
      ),
    },
    {
      header: 'Reorder Point',
      accessorKey: 'reorderPoint',
      cell: (item) => (
        <div className="text-center">
          {item.reorderPoint !== null && item.reorderPoint !== undefined ? (
            <span className="text-sm">{item.reorderPoint}</span>
          ) : (
            <span className="text-sm text-gray-400">-</span>
          )}
        </div>
      ),
    },
    {
      header: 'Status',
      accessorKey: 'isActive',
      cell: (item) => (
        <Badge variant={item.isActive ? 'default' : 'secondary'}>
          {item.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      header: 'Created',
      accessorKey: 'createdAt',
      cell: (item) => (
        <span className="text-sm text-gray-600">
          {format(new Date(item.createdAt), 'dd/MM/yyyy')}
        </span>
      ),
    },
  ], []);
  
  // Actions
  const actions: Action<InventoryItem>[] = useMemo(() => [
    {
      label: 'Edit',
      icon: <Edit className="h-4 w-4" />,
      onClick: handleEditItem,
    },
    {
      label: 'Delete',
      icon: <Trash2 className="h-4 w-4" />,
      onClick: handleDeleteItem,
    },
  ], [handleEditItem, handleDeleteItem]);
  
  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Inventory</h1>
          <p className="text-gray-500">Manage your inventory items and stock</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={handleCreateItem}>
            <PlusCircle className="h-4 w-4 mr-2" />
            New Item
          </Button>
        </div>
      </div>
      
      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg shadow border">
            <div className="text-sm font-medium text-gray-500">Total Items</div>
            <div className="text-2xl font-bold">{stats.totalItems}</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow border">
            <div className="text-sm font-medium text-gray-500">Active Items</div>
            <div className="text-2xl font-bold text-green-600">{stats.activeItems}</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow border">
            <div className="text-sm font-medium text-gray-500">Low Stock</div>
            <div className="text-2xl font-bold text-orange-600">{stats.lowStockCount}</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow border">
            <div className="text-sm font-medium text-gray-500">With Reorder Rules</div>
            <div className="text-2xl font-bold">{stats.itemsWithReorderRules}</div>
          </div>
        </div>
      )}
      
      {/* Low Stock Alert */}
      {lowStockItems && lowStockItems.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-orange-600" />
            <div>
              <div className="font-medium text-orange-900">Low Stock Alert</div>
              <div className="text-sm text-orange-700">
                {lowStockItems.length} items are below their reorder point
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Search and Filters */}
      <div className="flex gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search by name, SKU, or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <Button
          variant={activeFilter === undefined ? 'outline' : 'default'}
          onClick={() => setActiveFilter(undefined)}
        >
          All
        </Button>
        <Button
          variant={activeFilter === true ? 'default' : 'outline'}
          onClick={() => setActiveFilter(true)}
        >
          Active
        </Button>
        <Button
          variant={activeFilter === false ? 'default' : 'outline'}
          onClick={() => setActiveFilter(false)}
        >
          Inactive
        </Button>
      </div>
      
      {/* Data Table */}
      {isLoading ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <div className="animate-pulse">Loading inventory items...</div>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <Package className="h-12 w-12 mx-auto text-gray-400 mb-4" />
          <div className="text-lg font-medium text-gray-900 mb-2">No inventory items found</div>
          <div className="text-gray-500 mb-4">Get started by creating your first inventory item</div>
          <Button onClick={handleCreateItem}>
            <PlusCircle className="h-4 w-4 mr-2" />
            Create Item
          </Button>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow">
          <DataTable
            data={filteredItems}
            columns={columns}
            actions={actions}
            isLoading={isLoading}
            keyExtractor={(item) => item.id}
          />
        </div>
      )}
      
      {/* Form Dialog */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {selectedItem ? 'Edit Inventory Item' : 'New Inventory Item'}
            </DialogTitle>
          </DialogHeader>
          <InventoryItemForm
            item={selectedItem}
            onSubmit={handleFormSubmit}
            onCancel={handleFormClose}
            isSubmitting={isCreating || isUpdating}
          />
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-red-600" />
              Delete Inventory Item
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              <p>
                Are you sure you want to delete <span className="font-semibold text-gray-900">"{itemToDelete?.name}"</span>?
              </p>
              {itemToDelete && (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-600">SKU:</span>
                    <span className="font-medium text-gray-900">{itemToDelete.sku || '-'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Category:</span>
                    <span className="font-medium text-gray-900">{itemToDelete.category || 'Uncategorized'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Reorder Point:</span>
                    <span className="font-medium text-gray-900">{itemToDelete.reorderPoint ?? '-'}</span>
                  </div>
                </div>
              )}
              <p className="text-red-600 font-medium">
                ⚠️ This action cannot be undone.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelDelete}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {isDeleting ? 'Deleting...' : 'Delete Item'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default InventoryManagement;

