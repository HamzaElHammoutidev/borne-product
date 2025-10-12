import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle } from 'lucide-react';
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
import { InventoryItem, UnitOfMeasure } from '../services/inventoryItemService';
import { useProducts } from '@/shared/hooks/useProducts';
import { useAuth } from '@/context/AuthProvider';

interface InventoryItemFormProps {
  item?: InventoryItem | null;
  onSubmit: (data: any) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

const InventoryItemForm: React.FC<InventoryItemFormProps> = ({
  item,
  onSubmit,
  onCancel,
  isSubmitting = false,
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const businessId = user?.businessId || '';
  
  // Fetch products for the dropdown - Don't filter by enterpriseId for superadmin to show all products
  // This matches the logic in ProductsManagement component
  const { productsQuery } = useProducts(
    { size: 1000 },
    { staleTime: 1000 * 60 * 5 }
  );
  const products = productsQuery.data?.items || [];
  const productsLoading = productsQuery.isLoading;
  
  const [formData, setFormData] = useState({
    productId: item?.productId || '',
    name: item?.name || '',
    sku: item?.sku || '',
    description: item?.description || '',
    category: item?.category || '',
    unitOfMeasure: item?.unitOfMeasure || UnitOfMeasure.UNIT,
    reorderPoint: item?.reorderPoint?.toString() || '',
    reorderQuantity: item?.reorderQuantity?.toString() || '',
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // Auto-detect product when editing if productId is missing but we have SKU
  useEffect(() => {
    if (item && !item.productId && item.sku && products.length > 0 && !formData.productId) {
      const matchingProduct = products.find(p => p.sku === item.sku);
      if (matchingProduct) {
        console.log('Auto-detecting product based on SKU:', matchingProduct);
        setFormData(prev => ({
          ...prev,
          productId: matchingProduct.id,
        }));
      }
    }
  }, [item, products, formData.productId]);
  
  // Auto-fill fields when a product is selected
  useEffect(() => {
    if (formData.productId && !item) {
      const selectedProduct = products.find(p => p.id === formData.productId);
      if (selectedProduct) {
        setFormData(prev => ({
          ...prev,
          name: selectedProduct.name || prev.name,
          sku: selectedProduct.sku || prev.sku,
          description: selectedProduct.description || prev.description,
          category: selectedProduct.categoryName || selectedProduct.category || prev.category,
        }));
      }
    }
  }, [formData.productId, products, item]);
  
  const validate = () => {
    const newErrors: Record<string, string> = {};
    
    // Product must be selected
    if (!formData.productId) {
      newErrors.productId = 'Please select a product to link this inventory item';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;
    
    const submitData = {
      ...formData,
      productId: formData.productId || undefined,
      reorderPoint: formData.reorderPoint ? parseInt(formData.reorderPoint) : undefined,
      reorderQuantity: formData.reorderQuantity ? parseInt(formData.reorderQuantity) : undefined,
    };
    
    onSubmit(submitData);
  };
  
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Product Selection */}
      <div>
        <Label htmlFor="productId">Linked Product *</Label>
        <div className="flex gap-2">
          <div className="flex-1">
            <Select
              value={formData.productId || 'none'}
              onValueChange={(value) => setFormData({ ...formData, productId: value === 'none' ? '' : value })}
              disabled={productsLoading}
            >
              <SelectTrigger className={errors.productId ? 'border-red-500' : ''}>
                <SelectValue placeholder={productsLoading ? "Loading products..." : "Select a product *"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">-- Select a Product --</SelectItem>
                {products.map((product) => (
                  <SelectItem key={product.id} value={product.id}>
                    {product.name} {product.sku ? `(${product.sku})` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={() => {
              // Open product creation in new tab to avoid losing form data
              window.open('/products/new', '_blank');
            }}
            className="flex items-center gap-2 whitespace-nowrap"
          >
            <PlusCircle className="h-4 w-4" />
            Add Product
          </Button>
        </div>
        {errors.productId && <p className="text-sm text-red-500 mt-1">{errors.productId}</p>}
        <p className="text-xs text-gray-500 mt-1">
          Select an existing product or create a new one. Inventory items track stock levels for products.
        </p>
      </div>
      
      {/* Product Information - Only shown when a product is selected */}
      {formData.productId && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="h-2 w-2 rounded-full bg-blue-500"></div>
            <h3 className="text-sm font-semibold text-blue-900">Product Information</h3>
            <span className="text-xs text-blue-600">(Read-only)</span>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-blue-700">Product Name</Label>
              <div className="text-sm font-medium text-gray-900 mt-1 p-2 bg-white rounded border border-blue-100">
                {formData.name || '-'}
              </div>
            </div>
            
            <div>
              <Label className="text-xs text-blue-700">SKU</Label>
              <div className="text-sm font-medium text-gray-900 mt-1 p-2 bg-white rounded border border-blue-100">
                {formData.sku || '-'}
              </div>
            </div>
            
            <div>
              <Label className="text-xs text-blue-700">Category</Label>
              <div className="text-sm font-medium text-gray-900 mt-1 p-2 bg-white rounded border border-blue-100">
                {formData.category || '-'}
              </div>
            </div>
            
            <div>
              <Label className="text-xs text-blue-700">Description</Label>
              <div className="text-sm text-gray-700 mt-1 p-2 bg-white rounded border border-blue-100 max-h-20 overflow-y-auto">
                {formData.description || '-'}
              </div>
            </div>
          </div>
          
          <p className="text-xs text-blue-600 italic">
            To modify product details, edit the product in the Products module.
          </p>
        </div>
      )}
      
      {/* Warning when no product is selected */}
      {!formData.productId && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <div className="h-5 w-5 text-amber-600 mt-0.5">⚠️</div>
            <div>
              <h3 className="text-sm font-semibold text-amber-900 mb-1">No Product Selected</h3>
              <p className="text-xs text-amber-700">
                Please select a product from the dropdown above to continue. Inventory items must be linked to a product.
                If the product doesn't exist, use the "Add Product +" button to create one first.
              </p>
            </div>
          </div>
        </div>
      )}
      
      {/* Inventory Settings - Only show when product is selected */}
      {formData.productId && (
        <>
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Inventory Settings</h3>
          </div>
          
          <div>
        <Label htmlFor="unitOfMeasure">Unit of Measure *</Label>
        <Select
          value={formData.unitOfMeasure}
          onValueChange={(value) => setFormData({ ...formData, unitOfMeasure: value as UnitOfMeasure })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.values(UnitOfMeasure).map((unit) => (
              <SelectItem key={unit} value={unit}>
                {unit}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="reorderPoint">Reorder Point</Label>
          <Input
            id="reorderPoint"
            type="number"
            min="0"
            value={formData.reorderPoint}
            onChange={(e) => setFormData({ ...formData, reorderPoint: e.target.value })}
            placeholder="0"
          />
        </div>
        <div>
          <Label htmlFor="reorderQuantity">Reorder Quantity</Label>
          <Input
            id="reorderQuantity"
            type="number"
            min="0"
            value={formData.reorderQuantity}
            onChange={(e) => setFormData({ ...formData, reorderQuantity: e.target.value })}
            placeholder="0"
          />
        </div>
      </div>
        </>
      )}
      
      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting || !formData.productId}>
          {isSubmitting ? 'Saving...' : item ? 'Update Item' : 'Create Item'}
        </Button>
      </div>
    </form>
  );
};

export default InventoryItemForm;

