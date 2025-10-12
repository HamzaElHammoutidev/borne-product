import React from 'react';
import { format } from 'date-fns';
import { TrendingUp, TrendingDown, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { StockMovement, MovementType } from '../services/stockMovementService';

interface MovementTimelineProps {
  movements: StockMovement[];
  maxItems?: number;
}

const MovementTimeline: React.FC<MovementTimelineProps> = ({
  movements,
  maxItems = 10,
}) => {
  const displayMovements = movements.slice(0, maxItems);
  
  const isInboundMovement = (type: MovementType) => {
    return [
      MovementType.PURCHASE,
      MovementType.RETURN_CUSTOMER,
      MovementType.ADJUSTMENT_IN,
      MovementType.TRANSFER_IN,
    ].includes(type);
  };
  
  return (
    <div className="space-y-4">
      {displayMovements.map((movement, index) => {
        const isInbound = isInboundMovement(movement.movementType);
        
        return (
          <div key={movement.id} className="relative pl-8">
            {/* Timeline connector */}
            {index < displayMovements.length - 1 && (
              <div className="absolute left-3 top-8 h-full w-0.5 bg-gray-200"></div>
            )}
            
            {/* Timeline dot */}
            <div className={`absolute left-0 top-1 p-1 rounded-full ${isInbound ? 'bg-green-100' : 'bg-red-100'}`}>
              {isInbound ? (
                <TrendingUp className="h-4 w-4 text-green-600" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-600" />
              )}
            </div>
            
            {/* Movement content */}
            <div className="bg-white border rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <Badge variant={isInbound ? 'default' : 'destructive'}>
                  {movement.movementType.replace(/_/g, ' ')}
                </Badge>
                <span className={`font-medium ${isInbound ? 'text-green-600' : 'text-red-600'}`}>
                  {isInbound ? '+' : '-'}{Math.abs(movement.quantity)}
                </span>
              </div>
              
              <div className="text-sm text-gray-600 flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {format(new Date(movement.movementDate), 'dd/MM/yyyy HH:mm')}
              </div>
              
              {movement.reference && (
                <div className="text-sm text-gray-500 mt-1">
                  Ref: {movement.reference}
                </div>
              )}
              
              {movement.notes && (
                <div className="text-sm text-gray-500 mt-1">
                  {movement.notes}
                </div>
              )}
            </div>
          </div>
        );
      })}
      
      {movements.length === 0 && (
        <div className="text-center text-gray-500 py-8">
          No movements recorded
        </div>
      )}
    </div>
  );
};

export default MovementTimeline;

