import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/context/AuthProvider';
import { useInventoryItems } from '../hooks/useInventoryItems';
import { useWarehouses } from '../hooks/useWarehouses';

interface TransferFormProps {
  onSubmit: (data: any) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

const TransferForm: React.FC<TransferFormProps> = ({
  onSubmit,
  onCancel,
  isSubmitting = false,
}) => {
  const { user } = useAuth();
  const businessId = user?.businessId || '';
  
  const { items } = useInventoryItems(businessId, true); // Only active items
  const { warehouses } = useWarehouses(businessId, true); // Only active warehouses
  
  const [formData, setFormData] = useState({
    inventoryItemId: '',
    fromWarehouseId: '',
    toWarehouseId: '',
    quantity: '',
    reference: '',
    notes: '',
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const validate = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.inventoryItemId) {
      newErrors.inventoryItemId = 'Item is required';
    }
    if (!formData.fromWarehouseId) {
      newErrors.fromWarehouseId = 'Source warehouse is required';
    }
    if (!formData.toWarehouseId) {
      newErrors.toWarehouseId = 'Destination warehouse is required';
    }
    if (formData.fromWarehouseId === formData.toWarehouseId) {
      newErrors.toWarehouseId = 'Source and destination must be different';
    }
    if (!formData.quantity || parseFloat(formData.quantity) <= 0) {
      newErrors.quantity = 'Quantity must be greater than zero';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;
    
    onSubmit({
      inventoryItemId: formData.inventoryItemId,
      fromWarehouseId: formData.fromWarehouseId,
      toWarehouseId: formData.toWarehouseId,
      quantity: parseFloat(formData.quantity),
      reference: formData.reference || undefined,
      notes: formData.notes || undefined,
    });
  };
  
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="inventoryItemId">Inventory Item *</Label>
        <Select
          value={formData.inventoryItemId}
          onValueChange={(value) => setFormData({ ...formData, inventoryItemId: value })}
        >
          <SelectTrigger className={errors.inventoryItemId ? 'border-red-500' : ''}>
            <SelectValue placeholder="Select item" />
          </SelectTrigger>
          <SelectContent>
            {items.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.name} {item.sku && `(${item.sku})`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.inventoryItemId && <p className="text-sm text-red-500 mt-1">{errors.inventoryItemId}</p>}
      </div>
      
      <div>
        <Label htmlFor="fromWarehouseId">From Warehouse *</Label>
        <Select
          value={formData.fromWarehouseId}
          onValueChange={(value) => setFormData({ ...formData, fromWarehouseId: value })}
        >
          <SelectTrigger className={errors.fromWarehouseId ? 'border-red-500' : ''}>
            <SelectValue placeholder="Select source warehouse" />
          </SelectTrigger>
          <SelectContent>
            {warehouses.map((warehouse) => (
              <SelectItem key={warehouse.id} value={warehouse.id}>
                {warehouse.name} ({warehouse.code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.fromWarehouseId && <p className="text-sm text-red-500 mt-1">{errors.fromWarehouseId}</p>}
      </div>
      
      <div>
        <Label htmlFor="toWarehouseId">To Warehouse *</Label>
        <Select
          value={formData.toWarehouseId}
          onValueChange={(value) => setFormData({ ...formData, toWarehouseId: value })}
        >
          <SelectTrigger className={errors.toWarehouseId ? 'border-red-500' : ''}>
            <SelectValue placeholder="Select destination warehouse" />
          </SelectTrigger>
          <SelectContent>
            {warehouses.map((warehouse) => (
              <SelectItem key={warehouse.id} value={warehouse.id}>
                {warehouse.name} ({warehouse.code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.toWarehouseId && <p className="text-sm text-red-500 mt-1">{errors.toWarehouseId}</p>}
      </div>
      
      <div>
        <Label htmlFor="quantity">Quantity *</Label>
        <Input
          id="quantity"
          type="number"
          min="0.001"
          step="0.001"
          value={formData.quantity}
          onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
          placeholder="Enter quantity to transfer"
          className={errors.quantity ? 'border-red-500' : ''}
        />
        {errors.quantity && <p className="text-sm text-red-500 mt-1">{errors.quantity}</p>}
      </div>
      
      <div>
        <Label htmlFor="reference">Reference</Label>
        <Input
          id="reference"
          value={formData.reference}
          onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
          placeholder="e.g., TRF-2024-001"
          maxLength={255}
        />
      </div>
      
      <div>
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          placeholder="Additional notes"
          rows={3}
          maxLength={1000}
        />
      </div>
      
      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Initiating...' : 'Initiate Transfer'}
        </Button>
      </div>
    </form>
  );
};

export default TransferForm;

