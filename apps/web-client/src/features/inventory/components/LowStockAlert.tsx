import React from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface LowStockAlertProps {
  itemCount: number;
  onViewDetails?: () => void;
}

const LowStockAlert: React.FC<LowStockAlertProps> = ({
  itemCount,
  onViewDetails,
}) => {
  const navigate = useNavigate();
  
  if (itemCount === 0) {
    return null;
  }
  
  return (
    <Alert className="bg-orange-50 border-orange-200">
      <AlertTriangle className="h-4 w-4 text-orange-600" />
      <AlertTitle className="text-orange-900">Low Stock Alert</AlertTitle>
      <AlertDescription className="text-orange-700">
        <div className="flex items-center justify-between">
          <span>
            {itemCount} {itemCount === 1 ? 'item is' : 'items are'} below their reorder point and need attention.
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={onViewDetails || (() => navigate('/inventory?filter=low-stock'))}
            className="ml-4"
          >
            <Eye className="h-3 w-3 mr-1" />
            View Items
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
};

export default LowStockAlert;

