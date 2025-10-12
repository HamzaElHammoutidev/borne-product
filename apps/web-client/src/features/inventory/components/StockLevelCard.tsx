import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Package, AlertTriangle } from 'lucide-react';

interface StockLevelCardProps {
  warehouseName: string;
  warehouseCode: string;
  quantityOnHand: number;
  quantityReserved: number;
  quantityAvailable: number;
  reorderPoint?: number;
  lastMovementAt?: string;
}

const StockLevelCard: React.FC<StockLevelCardProps> = ({
  warehouseName,
  warehouseCode,
  quantityOnHand,
  quantityReserved,
  quantityAvailable,
  reorderPoint,
  lastMovementAt,
}) => {
  const isLowStock = reorderPoint !== undefined && quantityAvailable <= reorderPoint;
  
  return (
    <Card className={isLowStock ? 'border-orange-300 bg-orange-50' : ''}>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            {warehouseName}
          </div>
          <Badge variant="outline">{warehouseCode}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">On Hand:</span>
            <span className="font-medium">{quantityOnHand}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Reserved:</span>
            <span className="font-medium text-orange-600">{quantityReserved}</span>
          </div>
          <div className="flex justify-between border-t pt-2">
            <span className="text-sm font-medium">Available:</span>
            <span className={`font-bold ${isLowStock ? 'text-orange-600' : 'text-green-600'}`}>
              {quantityAvailable}
            </span>
          </div>
          {isLowStock && (
            <div className="flex items-center gap-1 text-sm text-orange-700 mt-2">
              <AlertTriangle className="h-3 w-3" />
              <span>Below reorder point ({reorderPoint})</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default StockLevelCard;

