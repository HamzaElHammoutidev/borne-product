import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowLeft, Edit, Package, TrendingUp, TrendingDown } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/context/AuthProvider';
import { useInventoryItem } from '../hooks/useInventoryItems';
import { useItemMovements } from '../hooks/useStockMovements';
import { useWarehouseStockLevels } from '../hooks/useWarehouses';

const InventoryItemDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const businessId = user?.businessId || '';
  
  const { item, isLoading } = useInventoryItem(id!, businessId);
  const { movements } = useItemMovements(id!, businessId);
  
  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse">Loading item details...</div>
      </div>
    );
  }
  
  if (!item) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">Item not found</div>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate('/inventory')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{item.name}</h1>
            {item.sku && (
              <p className="text-gray-500">SKU: {item.sku}</p>
            )}
          </div>
        </div>
        <Button variant="outline">
          <Edit className="h-4 w-4 mr-2" />
          Edit
        </Button>
      </div>
      
      {/* Item Details Card */}
      <Card>
        <CardHeader>
          <CardTitle>Item Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm font-medium text-gray-500">Category</div>
              <div>{item.category || '-'}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-500">Unit of Measure</div>
              <div>{item.unitOfMeasure}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-500">Reorder Point</div>
              <div>{item.reorderPoint || '-'}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-500">Reorder Quantity</div>
              <div>{item.reorderQuantity || '-'}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-500">Status</div>
              <Badge variant={item.isActive ? 'default' : 'secondary'}>
                {item.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-500">Created</div>
              <div>{format(new Date(item.createdAt), 'dd/MM/yyyy HH:mm')}</div>
            </div>
          </div>
          {item.description && (
            <div>
              <div className="text-sm font-medium text-gray-500 mb-1">Description</div>
              <div className="text-gray-700">{item.description}</div>
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* Recent Movements */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Stock Movements</CardTitle>
        </CardHeader>
        <CardContent>
          {movements && movements.length > 0 ? (
            <div className="space-y-2">
              {movements.slice(0, 10).map((movement) => (
                <div key={movement.id} className="flex justify-between items-center py-2 border-b last:border-0">
                  <div className="flex items-center gap-3">
                    {movement.quantity >= 0 ? (
                      <TrendingUp className="h-4 w-4 text-green-600" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-red-600" />
                    )}
                    <div>
                      <div className="font-medium">{movement.movementType.replace(/_/g, ' ')}</div>
                      <div className="text-sm text-gray-500">
                        {format(new Date(movement.movementDate), 'dd/MM/yyyy HH:mm')}
                      </div>
                    </div>
                  </div>
                  <div className={`font-medium ${movement.quantity >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {movement.quantity >= 0 ? '+' : ''}{movement.quantity}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-500 py-8">
              No movements recorded yet
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default InventoryItemDetails;

