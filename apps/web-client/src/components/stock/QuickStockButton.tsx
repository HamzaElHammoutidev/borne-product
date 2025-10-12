import React, { useState } from 'react';
import { Package, Plus, TrendingUp, TrendingDown } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu';
import StockMovementDialog from './StockMovementDialog';
import StockAdjustmentDialog from './StockAdjustmentDialog';

interface QuickStockButtonProps {
  productId: string;
  productName?: string;
  currentStock?: number;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  className?: string;
  onStockUpdated?: () => void;
}

const QuickStockButton: React.FC<QuickStockButtonProps> = ({
  productId,
  productName,
  currentStock,
  variant = 'outline',
  size = 'sm',
  className,
  onStockUpdated,
}) => {
  const [isMovementDialogOpen, setIsMovementDialogOpen] = useState(false);
  const [isAdjustmentDialogOpen, setIsAdjustmentDialogOpen] = useState(false);

  const handleMovementDialogClose = (shouldRefresh?: boolean) => {
    setIsMovementDialogOpen(false);
    if (shouldRefresh && onStockUpdated) {
      onStockUpdated();
    }
  };

  const handleAdjustmentDialogClose = (shouldRefresh?: boolean) => {
    setIsAdjustmentDialogOpen(false);
    if (shouldRefresh && onStockUpdated) {
      onStockUpdated();
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant={variant} size={size} className={className}>
            <Package className="w-4 h-4 mr-2" />
            Stock
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>
            <div>
              <div className="font-semibold text-sm">Stock Actions</div>
              {productName && (
                <div className="text-xs text-muted-foreground mt-1 font-normal">
                  {productName}
                </div>
              )}
              {currentStock !== undefined && (
                <div className="text-xs text-muted-foreground mt-1 font-normal">
                  Current: {currentStock} units
                </div>
              )}
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          
          <DropdownMenuItem onClick={() => setIsMovementDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Record Movement
          </DropdownMenuItem>
          
          <DropdownMenuItem onClick={() => setIsAdjustmentDialogOpen(true)}>
            <TrendingUp className="w-4 h-4 mr-2" />
            Adjust Quantity
          </DropdownMenuItem>
          
          <DropdownMenuSeparator />
          
          <DropdownMenuItem 
            onClick={() => {
              // Navigate to stock movements for this product
              window.location.href = `/stock/movements?productId=${productId}`;
            }}
          >
            <TrendingDown className="w-4 h-4 mr-2" />
            View History
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <StockMovementDialog
        open={isMovementDialogOpen}
        onClose={handleMovementDialogClose}
        productId={productId}
      />

      <StockAdjustmentDialog
        open={isAdjustmentDialogOpen}
        onClose={handleAdjustmentDialogClose}
        productId={productId}
      />
    </>
  );
};

export default QuickStockButton;

