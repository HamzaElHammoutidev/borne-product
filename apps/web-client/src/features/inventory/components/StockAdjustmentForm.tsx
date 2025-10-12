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
import { MovementType } from '../services/stockMovementService';

interface StockAdjustmentFormProps {
  itemId: string;
  warehouseId: string;
  onSubmit: (data: any) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

const StockAdjustmentForm: React.FC<StockAdjustmentFormProps> = ({
  itemId,
  warehouseId,
  onSubmit,
  onCancel,
  isSubmitting = false,
}) => {
  const [formData, setFormData] = useState({
    movementType: MovementType.ADJUSTMENT_IN,
    quantity: '',
    unitCost: '',
    reference: '',
    notes: '',
  });
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    onSubmit({
      inventoryItemId: itemId,
      warehouseId,
      movementType: formData.movementType,
      quantity: parseFloat(formData.quantity),
      unitCost: formData.unitCost ? parseFloat(formData.unitCost) : undefined,
      reference: formData.reference || undefined,
      notes: formData.notes || undefined,
    });
  };
  
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="movementType">Movement Type *</Label>
        <Select
          value={formData.movementType}
          onValueChange={(value) => setFormData({ ...formData, movementType: value as MovementType })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={MovementType.PURCHASE}>Purchase</SelectItem>
            <SelectItem value={MovementType.SALE}>Sale</SelectItem>
            <SelectItem value={MovementType.ADJUSTMENT_IN}>Adjustment In</SelectItem>
            <SelectItem value={MovementType.ADJUSTMENT_OUT}>Adjustment Out</SelectItem>
            <SelectItem value={MovementType.RETURN_CUSTOMER}>Return from Customer</SelectItem>
            <SelectItem value={MovementType.RETURN_SUPPLIER}>Return to Supplier</SelectItem>
            <SelectItem value={MovementType.LOSS}>Loss/Damage</SelectItem>
            <SelectItem value={MovementType.RECOUNT}>Physical Recount</SelectItem>
          </SelectContent>
        </Select>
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
          placeholder="Enter quantity"
          required
        />
      </div>
      
      <div>
        <Label htmlFor="unitCost">Unit Cost (optional)</Label>
        <Input
          id="unitCost"
          type="number"
          min="0"
          step="0.01"
          value={formData.unitCost}
          onChange={(e) => setFormData({ ...formData, unitCost: e.target.value })}
          placeholder="0.00"
        />
      </div>
      
      <div>
        <Label htmlFor="reference">Reference</Label>
        <Input
          id="reference"
          value={formData.reference}
          onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
          placeholder="e.g., PO-2024-001"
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
          maxLength={500}
        />
      </div>
      
      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Recording...' : 'Record Movement'}
        </Button>
      </div>
    </form>
  );
};

export default StockAdjustmentForm;

