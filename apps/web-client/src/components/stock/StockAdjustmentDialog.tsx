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
import stockService, { UpdateStockInput } from '@/shared/services/stockService';
import productService from '@/shared/services/productService';
import { toast } from 'sonner';
import { AlertCircle } from 'lucide-react';

interface StockAdjustmentDialogProps {
  open: boolean;
  onClose: (shouldRefresh?: boolean) => void;
  productId?: string;
}

const StockAdjustmentDialog: React.FC<StockAdjustmentDialogProps> = ({
  open,
  onClose,
  productId: initialProductId,
}) => {
  const [formData, setFormData] = useState<UpdateStockInput>({
    productId: initialProductId || '',
    newQuantity: 0,
    reason: '',
    reference: '',
  });
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [currentStock, setCurrentStock] = useState<number | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      loadProducts();
      if (initialProductId) {
        setFormData(prev => ({ ...prev, productId: initialProductId }));
        loadCurrentStock(initialProductId);
      }
    }
  }, [open, initialProductId]);

  useEffect(() => {
    if (formData.productId) {
      loadCurrentStock(formData.productId);
    }
  }, [formData.productId]);

  const loadProducts = async () => {
    try {
      const response = await productService.getProducts({ size: 1000 });
      setProducts(response.items || []);
    } catch (error) {
      console.error('Failed to load products:', error);
      toast.error('Failed to load products');
    }
  };

  const loadCurrentStock = async (productId: string) => {
    try {
      const stockInfo = await stockService.getCurrentStock(productId);
      setCurrentStock(stockInfo.currentQuantity);
      setFormData(prev => ({ ...prev, newQuantity: stockInfo.currentQuantity }));
    } catch (error) {
      console.error('Failed to load current stock:', error);
      setCurrentStock(null);
    }
  };

  const resetForm = () => {
    setFormData({
      productId: initialProductId || '',
      newQuantity: 0,
      reason: '',
      reference: '',
    });
    setCurrentStock(null);
    setErrors({});
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.productId) {
      newErrors.productId = 'Product is required';
    }

    if (formData.newQuantity < 0) {
      newErrors.newQuantity = 'Quantity cannot be negative';
    }

    if (formData.reason && formData.reason.length > 500) {
      newErrors.reason = 'Reason must not exceed 500 characters';
    }

    if (formData.reference && formData.reference.length > 255) {
      newErrors.reference = 'Reference must not exceed 255 characters';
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

      await stockService.adjustStock({
        ...formData,
        reason: formData.reason?.trim() || undefined,
        reference: formData.reference?.trim() || undefined,
      });

      onClose(true);
      resetForm();
    } catch (error: any) {
      console.error('Failed to adjust stock:', error);
      toast.error(error.message || 'Failed to adjust stock');
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = (field: keyof UpdateStockInput, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const getDifference = () => {
    if (currentStock === null) return null;
    return formData.newQuantity - currentStock;
  };

  const difference = getDifference();

  return (
    <Dialog open={open} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Adjust Stock Quantity</DialogTitle>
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

          {/* Current Stock Info */}
          {currentStock !== null && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="w-4 h-4 text-blue-600" />
                <span className="font-medium text-blue-900">Current Stock</span>
              </div>
              <div className="text-2xl font-bold text-blue-900">{currentStock} units</div>
              {difference !== null && difference !== 0 && (
                <div className="mt-2 text-sm">
                  <span className={difference > 0 ? 'text-green-600' : 'text-red-600'}>
                    {difference > 0 ? '+' : ''}{difference} units
                  </span>
                  <span className="text-muted-foreground"> will be {difference > 0 ? 'added' : 'removed'}</span>
                </div>
              )}
            </div>
          )}

          {/* New Quantity */}
          <div className="space-y-2">
            <Label htmlFor="newQuantity">
              New Quantity <span className="text-red-500">*</span>
            </Label>
            <Input
              id="newQuantity"
              type="number"
              value={formData.newQuantity}
              onChange={(e) => handleFieldChange('newQuantity', parseFloat(e.target.value) || 0)}
              placeholder="0"
              className={errors.newQuantity ? 'border-red-500' : ''}
              min={0}
              step={0.001}
            />
            {errors.newQuantity && (
              <p className="text-sm text-red-500">{errors.newQuantity}</p>
            )}
            <p className="text-xs text-muted-foreground">
              Enter the final quantity after adjustment
            </p>
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">Reason for Adjustment</Label>
            <Textarea
              id="reason"
              value={formData.reason}
              onChange={(e) => handleFieldChange('reason', e.target.value)}
              placeholder="Inventory audit correction, damaged goods, etc."
              className={errors.reason ? 'border-red-500' : ''}
              rows={3}
              maxLength={500}
            />
            {errors.reason && (
              <p className="text-sm text-red-500">{errors.reason}</p>
            )}
          </div>

          {/* Reference */}
          <div className="space-y-2">
            <Label htmlFor="reference">Reference</Label>
            <Input
              id="reference"
              value={formData.reference}
              onChange={(e) => handleFieldChange('reference', e.target.value)}
              placeholder="ADJ-001, AUDIT-2024, etc."
              className={errors.reference ? 'border-red-500' : ''}
              maxLength={255}
            />
            {errors.reference && (
              <p className="text-sm text-red-500">{errors.reference}</p>
            )}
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
              {loading ? 'Adjusting...' : 'Adjust Stock'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default StockAdjustmentDialog;

