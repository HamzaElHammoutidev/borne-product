import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/shared/components/ui/dialog';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { Textarea } from '@/shared/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select';
import stockService, {
  CreateStockMovementInput,
  MovementType,
  MovementTypeInfo,
} from '@/shared/services/stockService';
import productService from '@/shared/services/productService';
import { toast } from 'sonner';

interface StockMovementDialogProps {
  open: boolean;
  onClose: (shouldRefresh?: boolean) => void;
  productId?: string;
}

const StockMovementDialog: React.FC<StockMovementDialogProps> = ({
  open,
  onClose,
  productId: initialProductId,
}) => {
  const [formData, setFormData] = useState<CreateStockMovementInput>({
    productId: initialProductId || '',
    movementType: MovementType.PURCHASE,
    quantity: 0,
    unitCost: undefined,
    reference: '',
    notes: '',
    movementDate: new Date().toISOString().slice(0, 16),
  });
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [movementTypes, setMovementTypes] = useState<MovementTypeInfo[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      loadProducts();
      loadMovementTypes();
      if (initialProductId) {
        setFormData(prev => ({ ...prev, productId: initialProductId }));
      }
    }
  }, [open, initialProductId]);

  const loadProducts = async () => {
    try {
      const response = await productService.getProducts({ size: 1000 });
      setProducts(response.items || []);
    } catch (error) {
      console.error('Failed to load products:', error);
      toast.error('Failed to load products');
    }
  };

  const loadMovementTypes = async () => {
    try {
      const types = await stockService.getMovementTypes();
      setMovementTypes(types);
    } catch (error) {
      console.error('Failed to load movement types:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      productId: initialProductId || '',
      movementType: MovementType.PURCHASE,
      quantity: 0,
      unitCost: undefined,
      reference: '',
      notes: '',
      movementDate: new Date().toISOString().slice(0, 16),
    });
    setErrors({});
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.productId) {
      newErrors.productId = 'Product is required';
    }

    if (!formData.movementType) {
      newErrors.movementType = 'Movement type is required';
    }

    if (formData.quantity <= 0) {
      newErrors.quantity = 'Quantity must be greater than 0';
    }

    if (formData.unitCost !== undefined && formData.unitCost < 0) {
      newErrors.unitCost = 'Unit cost cannot be negative';
    }

    if (formData.reference && formData.reference.length > 255) {
      newErrors.reference = 'Reference must not exceed 255 characters';
    }

    if (formData.notes && formData.notes.length > 500) {
      newErrors.notes = 'Notes must not exceed 500 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error('Please fix the validation errors');
      return;
    }

    try {
      setLoading(true);

      await stockService.createStockMovement({
        ...formData,
        reference: formData.reference?.trim() || undefined,
        notes: formData.notes?.trim() || undefined,
      });

      onClose(true);
      resetForm();
    } catch (error: any) {
      console.error('Failed to create stock movement:', error);
      toast.error(error.message || 'Failed to create stock movement');
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = (field: keyof CreateStockMovementInput, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>New Stock Movement</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Product */}
          {!initialProductId && (
            <div className="space-y-2">
              <Label htmlFor="productId">
                Product <span className="text-red-500">*</span>
              </Label>
              <Select
                value={formData.productId}
                onValueChange={(value) => handleFieldChange('productId', value)}
              >
                <SelectTrigger className={errors.productId ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Select a product" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.name} {product.code && `(${product.code})`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.productId && (
                <p className="text-sm text-red-500">{errors.productId}</p>
              )}
            </div>
          )}

          {/* Movement Type */}
          <div className="space-y-2">
            <Label htmlFor="movementType">
              Movement Type <span className="text-red-500">*</span>
            </Label>
            <Select
              value={formData.movementType}
              onValueChange={(value) => handleFieldChange('movementType', value as MovementType)}
            >
              <SelectTrigger className={errors.movementType ? 'border-red-500' : ''}>
                <SelectValue placeholder="Select movement type" />
              </SelectTrigger>
              <SelectContent>
                {movementTypes.map((type) => (
                  <SelectItem key={type.code} value={type.code}>
                    <div>
                      <div>{type.displayName}</div>
                      <div className="text-xs text-muted-foreground">
                        {type.description}
                      </div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.movementType && (
              <p className="text-sm text-red-500">{errors.movementType}</p>
            )}
          </div>

          {/* Quantity */}
          <div className="space-y-2">
            <Label htmlFor="quantity">
              Quantity <span className="text-red-500">*</span>
            </Label>
            <Input
              id="quantity"
              type="number"
              value={formData.quantity}
              onChange={(e) => handleFieldChange('quantity', parseFloat(e.target.value) || 0)}
              placeholder="0"
              className={errors.quantity ? 'border-red-500' : ''}
              min={0}
              step={0.001}
            />
            {errors.quantity && (
              <p className="text-sm text-red-500">{errors.quantity}</p>
            )}
          </div>

          {/* Unit Cost */}
          <div className="space-y-2">
            <Label htmlFor="unitCost">Unit Cost (Optional)</Label>
            <Input
              id="unitCost"
              type="number"
              value={formData.unitCost || ''}
              onChange={(e) => handleFieldChange('unitCost', e.target.value ? parseFloat(e.target.value) : undefined)}
              placeholder="0.00"
              className={errors.unitCost ? 'border-red-500' : ''}
              min={0}
              step={0.01}
            />
            {errors.unitCost && (
              <p className="text-sm text-red-500">{errors.unitCost}</p>
            )}
          </div>

          {/* Reference */}
          <div className="space-y-2">
            <Label htmlFor="reference">Reference</Label>
            <Input
              id="reference"
              value={formData.reference}
              onChange={(e) => handleFieldChange('reference', e.target.value)}
              placeholder="PO-2024-001, INV-001, etc."
              className={errors.reference ? 'border-red-500' : ''}
              maxLength={255}
            />
            {errors.reference && (
              <p className="text-sm text-red-500">{errors.reference}</p>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => handleFieldChange('notes', e.target.value)}
              placeholder="Additional notes..."
              className={errors.notes ? 'border-red-500' : ''}
              rows={3}
              maxLength={500}
            />
            {errors.notes && (
              <p className="text-sm text-red-500">{errors.notes}</p>
            )}
          </div>

          {/* Movement Date */}
          <div className="space-y-2">
            <Label htmlFor="movementDate">Movement Date</Label>
            <Input
              id="movementDate"
              type="datetime-local"
              value={formData.movementDate}
              onChange={(e) => handleFieldChange('movementDate', e.target.value)}
            />
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onClose()}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create Movement'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default StockMovementDialog;

