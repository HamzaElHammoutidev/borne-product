import React, { useState } from 'react';
import { format } from 'date-fns';
import { RefreshCw, TrendingUp, TrendingDown } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataTable, Column } from '@/components/ui/data-table';
import { useAuth } from '@/context/AuthProvider';
import { useStockMovements } from '../hooks/useStockMovements';
import { StockMovement, MovementType } from '../services/stockMovementService';

const StockMovements = () => {
  const { user } = useAuth();
  const businessId = user?.businessId || '';
  
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  
  const { movements, isLoading, refetch } = useStockMovements(businessId, page, size);
  
  // Get movement type badge variant
  const getMovementBadgeVariant = (type: MovementType) => {
    const inboundTypes = [
      MovementType.PURCHASE,
      MovementType.RETURN_CUSTOMER,
      MovementType.ADJUSTMENT_IN,
      MovementType.TRANSFER_IN,
    ];
    return inboundTypes.includes(type) ? 'default' : 'destructive';
  };
  
  // Columns
  const columns: Column<StockMovement>[] = [
    {
      key: 'movementDate',
      label: 'Date',
      render: (movement) => (
        <span className="text-sm">
          {format(new Date(movement.movementDate), 'dd/MM/yyyy HH:mm')}
        </span>
      ),
    },
    {
      key: 'movementType',
      label: 'Type',
      render: (movement) => (
        <Badge variant={getMovementBadgeVariant(movement.movementType)}>
          {movement.movementType.replace(/_/g, ' ')}
        </Badge>
      ),
    },
    {
      key: 'quantity',
      label: 'Quantity',
      render: (movement) => {
        const isInbound = getMovementBadgeVariant(movement.movementType) === 'default';
        return (
          <div className="flex items-center gap-1">
            {isInbound ? (
              <TrendingUp className="h-4 w-4 text-green-600" />
            ) : (
              <TrendingDown className="h-4 w-4 text-red-600" />
            )}
            <span className={isInbound ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
              {isInbound ? '+' : '-'}{Math.abs(movement.quantity)}
            </span>
          </div>
        );
      },
    },
    {
      key: 'reference',
      label: 'Reference',
      render: (movement) => (
        <span className="text-sm text-gray-600">{movement.reference || '-'}</span>
      ),
    },
    {
      key: 'notes',
      label: 'Notes',
      render: (movement) => (
        <span className="text-sm text-gray-500 truncate max-w-xs block">
          {movement.notes || '-'}
        </span>
      ),
    },
  ];
  
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Stock Movements</h1>
          <p className="text-gray-500">View stock movement history</p>
        </div>
        <Button variant="outline" onClick={() => refetch()}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>
      
      <div className="bg-white rounded-lg shadow">
        <DataTable
          data={movements}
          columns={columns}
          isLoading={isLoading}
          keyExtractor={(movement) => movement.id}
        />
      </div>
      
      {/* Pagination */}
      <div className="flex justify-between items-center">
        <Button 
          variant="outline" 
          disabled={page === 0}
          onClick={() => setPage(p => Math.max(0, p - 1))}
        >
          Previous
        </Button>
        <span className="text-sm text-gray-600">
          Page {page + 1}
        </span>
        <Button 
          variant="outline"
          onClick={() => setPage(p => p + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
};

export default StockMovements;

