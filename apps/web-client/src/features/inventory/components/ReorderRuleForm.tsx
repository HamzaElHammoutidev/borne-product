import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface ReorderRuleFormProps {
  currentReorderPoint?: number;
  currentReorderQuantity?: number;
  onSubmit: (data: { reorderPoint: number; reorderQuantity: number }) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

const ReorderRuleForm: React.FC<ReorderRuleFormProps> = ({
  currentReorderPoint,
  currentReorderQuantity,
  onSubmit,
  onCancel,
  isSubmitting = false,
}) => {
  const [formData, setFormData] = useState({
    reorderPoint: currentReorderPoint?.toString() || '',
    reorderQuantity: currentReorderQuantity?.toString() || '',
  });
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    onSubmit({
      reorderPoint: parseInt(formData.reorderPoint) || 0,
      reorderQuantity: parseInt(formData.reorderQuantity) || 0,
    });
  };
  
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="reorderPoint">Reorder Point *</Label>
        <Input
          id="reorderPoint"
          type="number"
          min="0"
          value={formData.reorderPoint}
          onChange={(e) => setFormData({ ...formData, reorderPoint: e.target.value })}
          placeholder="Minimum quantity threshold"
          required
        />
        <p className="text-sm text-gray-500 mt-1">
          Alert when stock falls to or below this level
        </p>
      </div>
      
      <div>
        <Label htmlFor="reorderQuantity">Reorder Quantity *</Label>
        <Input
          id="reorderQuantity"
          type="number"
          min="0"
          value={formData.reorderQuantity}
          onChange={(e) => setFormData({ ...formData, reorderQuantity: e.target.value })}
          placeholder="Quantity to reorder"
          required
        />
        <p className="text-sm text-gray-500 mt-1">
          Suggested quantity to order when reorder point is reached
        </p>
      </div>
      
      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : 'Save Rules'}
        </Button>
      </div>
    </form>
  );
};

export default ReorderRuleForm;

