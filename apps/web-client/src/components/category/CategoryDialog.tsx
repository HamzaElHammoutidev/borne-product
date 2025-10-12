import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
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
import { Switch } from '@/shared/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select';
import categoryService, {
  Category,
  CreateCategoryInput,
  UpdateCategoryInput,
} from '@/shared/services/categoryService';
import { toast } from 'sonner';

interface CategoryDialogProps {
  open: boolean;
  onClose: (shouldRefresh?: boolean) => void;
  category?: Category | null;
  categories: Category[];
}

const PRESET_COLORS = [
  '#3B82F6', // Blue
  '#8B5CF6', // Purple
  '#10B981', // Green
  '#F59E0B', // Amber
  '#EC4899', // Pink
  '#6366F1', // Indigo
  '#14B8A6', // Teal
  '#F97316', // Orange
  '#EF4444', // Red
  '#06B6D4', // Cyan
];

const CategoryDialog: React.FC<CategoryDialogProps> = ({
  open,
  onClose,
  category,
  categories,
}) => {
  const [formData, setFormData] = useState<CreateCategoryInput>({
    name: '',
    description: '',
    code: '',
    parentId: null,
    sortOrder: 0,
    isActive: true,
    icon: '',
    color: PRESET_COLORS[0],
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (category) {
      setFormData({
        name: category.name || '',
        description: category.description || '',
        code: category.code || '',
        parentId: category.parentId || null,
        sortOrder: category.sortOrder || 0,
        isActive: category.isActive ?? true,
        icon: category.icon || '',
        color: category.color || PRESET_COLORS[0],
      });
    } else {
      resetForm();
    }
    setErrors({});
  }, [category, open]);

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      code: '',
      parentId: null,
      sortOrder: 0,
      isActive: true,
      icon: '',
      color: PRESET_COLORS[0],
    });
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name || formData.name.trim().length === 0) {
      newErrors.name = 'Category name is required';
    } else if (formData.name.trim().length > 100) {
      newErrors.name = 'Category name must not exceed 100 characters';
    }

    if (formData.code && formData.code.length > 20) {
      newErrors.code = 'Category code must not exceed 20 characters';
    }

    if (formData.description && formData.description.length > 1000) {
      newErrors.description = 'Description must not exceed 1000 characters';
    }

    if (formData.sortOrder !== undefined && (formData.sortOrder < 0 || formData.sortOrder > 9999)) {
      newErrors.sortOrder = 'Sort order must be between 0 and 9999';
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

      const dataToSubmit = {
        ...formData,
        name: formData.name.trim(),
        code: formData.code?.trim() || undefined,
        description: formData.description?.trim() || undefined,
        parentId: formData.parentId || null,
      };

      if (category) {
        await categoryService.updateCategory(category.id, dataToSubmit as UpdateCategoryInput);
      } else {
        await categoryService.createCategory(dataToSubmit);
      }

      onClose(true);
      resetForm();
    } catch (error: any) {
      console.error('Failed to save category:', error);
      toast.error(error.message || 'Failed to save category');
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = (field: keyof CreateCategoryInput, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error for this field
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const availableParentCategories = categories.filter(
    c => !category || c.id !== category.id
  );

  return (
    <Dialog open={open} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {category ? 'Edit Category' : 'Create New Category'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="name">
              Category Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleFieldChange('name', e.target.value)}
              placeholder="Electronics, Office Supplies, etc."
              className={errors.name ? 'border-red-500' : ''}
              maxLength={100}
            />
            {errors.name && (
              <p className="text-sm text-red-500">{errors.name}</p>
            )}
          </div>

          {/* Code */}
          <div className="space-y-2">
            <Label htmlFor="code">Category Code</Label>
            <Input
              id="code"
              value={formData.code}
              onChange={(e) => handleFieldChange('code', e.target.value.toUpperCase())}
              placeholder="ELEC, OFFSUP, etc."
              className={errors.code ? 'border-red-500' : ''}
              maxLength={20}
            />
            {errors.code && (
              <p className="text-sm text-red-500">{errors.code}</p>
            )}
            <p className="text-xs text-muted-foreground">
              Optional unique code for this category
            </p>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleFieldChange('description', e.target.value)}
              placeholder="Describe this category..."
              className={errors.description ? 'border-red-500' : ''}
              rows={3}
              maxLength={1000}
            />
            {errors.description && (
              <p className="text-sm text-red-500">{errors.description}</p>
            )}
          </div>

          {/* Parent Category */}
          <div className="space-y-2">
            <Label htmlFor="parentId">Parent Category</Label>
            <Select
              value={formData.parentId || 'none'}
              onValueChange={(value) => 
                handleFieldChange('parentId', value === 'none' ? null : value)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select parent category (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None (Root Category)</SelectItem>
                {availableParentCategories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Create hierarchical category structure
            </p>
          </div>

          {/* Sort Order */}
          <div className="space-y-2">
            <Label htmlFor="sortOrder">Sort Order</Label>
            <Input
              id="sortOrder"
              type="number"
              value={formData.sortOrder}
              onChange={(e) => handleFieldChange('sortOrder', parseInt(e.target.value) || 0)}
              placeholder="0"
              className={errors.sortOrder ? 'border-red-500' : ''}
              min={0}
              max={9999}
            />
            {errors.sortOrder && (
              <p className="text-sm text-red-500">{errors.sortOrder}</p>
            )}
            <p className="text-xs text-muted-foreground">
              Lower numbers appear first (0-9999)
            </p>
          </div>

          {/* Color Picker */}
          <div className="space-y-2">
            <Label>Category Color</Label>
            <div className="flex gap-2 flex-wrap">
              {PRESET_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={`w-10 h-10 rounded-lg border-2 transition-all ${
                    formData.color === color
                      ? 'border-primary scale-110'
                      : 'border-transparent hover:scale-105'
                  }`}
                  style={{ backgroundColor: color }}
                  onClick={() => handleFieldChange('color', color)}
                  title={color}
                />
              ))}
            </div>
            <Input
              type="color"
              value={formData.color}
              onChange={(e) => handleFieldChange('color', e.target.value)}
              className="w-24 h-10"
            />
          </div>

          {/* Active Status */}
          <div className="flex items-center justify-between space-y-0">
            <div className="space-y-0.5">
              <Label htmlFor="isActive">Active Status</Label>
              <p className="text-xs text-muted-foreground">
                Inactive categories won't appear in product forms
              </p>
            </div>
            <Switch
              id="isActive"
              checked={formData.isActive}
              onCheckedChange={(checked) => handleFieldChange('isActive', checked)}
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
              {loading ? 'Saving...' : category ? 'Update Category' : 'Create Category'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CategoryDialog;

