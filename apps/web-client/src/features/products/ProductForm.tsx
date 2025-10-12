/**
 * Product Form Component
 * Handles creating and editing products with comprehensive validation
 */

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { X, Save, AlertCircle } from 'lucide-react';

// UI Components
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Textarea } from '@/shared/components/ui/textarea';
import { Label } from '@/shared/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/shared/components/ui/select';
import { Switch } from '@/shared/components/ui/switch';
import { Alert, AlertDescription } from '@/shared/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog';

// Types and Services
import { Product, CreateProductInput, UpdateProductInput, ProductType, PRODUCT_CATEGORIES, PRODUCT_UNITS, VAT_RATES } from '@/shared/types/product';
import { productSchemas } from '@/shared/validation/validationSchemas';
import productService from '@/shared/services/productService';
import CategorySelector from '@/components/category/CategorySelector';

interface ProductFormProps {
  product?: Product | null;
  onSave: (data: CreateProductInput | UpdateProductInput) => void;
  onCancel: () => void;
  isOpen?: boolean;
}

// Form validation schema
const productFormSchema = z.object({
  code: z.string()
    .min(1, 'Code is required')
    .max(50, 'Code must not exceed 50 characters'),
  name: z.string()
    .min(2, 'Product name must be at least 2 characters')
    .max(150, 'Product name must not exceed 150 characters'),
  type: z.enum(['product', 'service']),
  category: z.string()
    .max(100, 'Category must not exceed 100 characters')
    .optional()
    .or(z.literal('')),
  description: z.string()
    .max(500, 'Description must not exceed 500 characters')
    .optional()
    .or(z.literal('')),
  priceHT: z.number()
    .min(0, 'Price must be non-negative')
    .max(999999.99, 'Price must not exceed 999,999.99'),
  tvaRate: z.number()
    .min(0, 'VAT rate must be non-negative')
    .max(30, 'VAT rate must not exceed 30'),
  costPrice: z.number()
    .min(0, 'Cost price must be non-negative')
    .max(999999.99, 'Cost price must not exceed 999,999.99')
    .optional()
    .or(z.null()),
  unit: z.string()
    .max(20, 'Unit must not exceed 20 characters')
    .optional()
    .or(z.literal('')),
  status: z.enum(['active', 'inactive']).default('active'),
  // Stock fields (products only)
  stock: z.number()
    .min(0, 'Stock must be non-negative')
    .optional()
    .or(z.null()),
  minThreshold: z.number()
    .min(0, 'Minimum threshold must be non-negative')
    .optional()
    .or(z.null()),
  // Additional fields
  supplier: z.string()
    .max(100, 'Supplier must not exceed 100 characters')
    .optional()
    .or(z.literal('')),
  barcode: z.string()
    .max(50, 'Barcode must not exceed 50 characters')
    .optional()
    .or(z.literal(''))
});

type ProductFormData = z.infer<typeof productFormSchema>;

const ProductForm: React.FC<ProductFormProps> = ({
  product,
  onSave,
  onCancel,
  isOpen = true
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEditing = !!product;

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    reset,
    watch,
    setValue,
    getValues
  } = useForm<ProductFormData>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      code: '',
      name: '',
      type: 'product' as ProductType,
      category: '',
      description: '',
      priceHT: 0,
      tvaRate: 20,
      costPrice: null,
      unit: '',
      status: 'active' as const,
      stock: null,
      minThreshold: null,
      supplier: '',
      barcode: ''
    }
  });

  // Watch form values for real-time updates
  const watchedValues = watch();

  // Reset form when product changes
  useEffect(() => {
    if (product) {
      reset({
        code: product.code || '',
        name: product.name || '',
        type: product.type || 'product',
        category: product.category || product.categoryName || '',
        description: product.description || '',
        // Handle both field naming conventions (frontend: priceHT, backend: unitPrice)
        priceHT: product.priceHT || product.unitPrice || 0,
        // Handle both field naming conventions (frontend: tvaRate, backend: vatRate)
        tvaRate: product.tvaRate || product.vatRate || 20,
        costPrice: product.costPrice || null,
        unit: product.unit || '',
        // Handle both field naming conventions
        status: product.status || (product.isActive !== undefined ? (product.isActive ? 'active' : 'inactive') : 'active'),
        // Handle both stock field formats
        stock: product.stockQuantity ?? product.stock?.onHand ?? null,
        minThreshold: product.stockAlertThreshold ?? product.stock?.minThreshold ?? null,
        supplier: product.supplier || '',
        barcode: product.barcode || ''
      });
    } else {
      reset({
        code: '',
        name: '',
        type: 'product',
        category: '',
        description: '',
        priceHT: 0,
        tvaRate: 20,
        costPrice: null,
        unit: '',
        status: 'active',
        stock: null,
        minThreshold: null,
        supplier: '',
        barcode: ''
      });
    }
  }, [product, reset]);

  // Handle form submission
  const onSubmit = async (data: ProductFormData) => {
    try {
      setIsSubmitting(true);

      // Map frontend field names to backend field names
      const submitData: any = {
        code: data.code,
        name: data.name,
        type: data.type.toUpperCase(), // Backend expects uppercase
        categoryId: data.category || undefined, // Backend expects 'categoryId' not 'category'
        description: data.description || undefined,
        // Map frontend priceHT to backend unitPrice
        unitPrice: data.priceHT,
        // Map frontend tvaRate to backend vatRate
        vatRate: Math.round(data.tvaRate), // Backend expects integer
        costPrice: data.costPrice || undefined,
        unit: data.unit || undefined,
        status: data.status,
        // Map frontend stock to backend stockQuantity
        stockQuantity: data.type === 'product' ? (data.stock || 0) : undefined,
        // Map frontend minThreshold to backend stockAlertThreshold
        stockAlertThreshold: data.type === 'product' ? (data.minThreshold || 0) : undefined,
        trackInventory: data.type === 'product',
        supplier: data.supplier || undefined,
        barcode: data.barcode || undefined,
      };

      onSave(submitData);
      
    } catch (error) {
      console.error('Error submitting form:', error);
      toast.error('Failed to save product');
    } finally {
      setIsSubmitting(false);
    }
  };


  // Calculate price with VAT
  const calculatePriceWithVat = (price: number, vatRate: number) => {
    return price * (1 + vatRate / 100);
  };

  const priceWithVat = calculatePriceWithVat(watchedValues.priceHT || 0, watchedValues.tvaRate || 0);

  const formContent = (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Section 1: General Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Informations générales</CardTitle>
              <CardDescription>Détails essentiels de l'article</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="code">Code / Référence interne *</Label>
                  <Input
                    id="code"
                    {...register('code')}
                    placeholder="P-001, S-CONS-001..."
                    className={errors.code ? 'border-destructive' : ''}
                  />
                  {errors.code && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.code.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="name">Désignation *</Label>
                  <Input
                    id="name"
                    {...register('name')}
                    placeholder="Nom du produit ou service"
                    className={errors.name ? 'border-destructive' : ''}
                  />
                  {errors.name && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="type">Type *</Label>
                  <Select value={watchedValues.type} onValueChange={(value: ProductType) => setValue('type', value)}>
                    <SelectTrigger className={errors.type ? 'border-destructive' : ''}>
                      <SelectValue placeholder="Sélectionner le type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="product">Produit</SelectItem>
                      <SelectItem value="service">Service</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.type && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.type.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Catégorie</Label>
                  <CategorySelector
                    value={watchedValues.category || null}
                    onChange={(categoryId) => setValue('category', categoryId || '')}
                    placeholder="Sélectionner une catégorie"
                    error={errors.category?.message}
                  />
                  {errors.category && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.category.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  {...register('description')}
                  placeholder="Description du produit ou service (optionnel)"
                  rows={3}
                  className={errors.description ? 'border-destructive' : ''}
                />
                {errors.description && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {errors.description.message}
                  </p>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="status"
                  checked={watchedValues.status === 'active'}
                  onCheckedChange={(checked) => setValue('status', checked ? 'active' : 'inactive')}
                />
                <Label htmlFor="status">Article actif</Label>
              </div>
            </CardContent>
          </Card>

          {/* Section 2: Pricing & VAT */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Prix & TVA</CardTitle>
              <CardDescription>Tarification et taux de TVA</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="priceHT">Prix HT *</Label>
                  <Input
                    id="priceHT"
                    type="number"
                    step="0.01"
                    min="0"
                    {...register('priceHT', { valueAsNumber: true })}
                    placeholder="0.00"
                    className={errors.priceHT ? 'border-destructive' : ''}
                  />
                  {errors.priceHT && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.priceHT.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tvaRate">Taux TVA (%) *</Label>
                  <Select 
                    value={watchedValues.tvaRate?.toString()} 
                    onValueChange={(value) => setValue('tvaRate', parseFloat(value))}
                  >
                    <SelectTrigger className={errors.tvaRate ? 'border-destructive' : ''}>
                      <SelectValue placeholder="Sélectionner le taux" />
                    </SelectTrigger>
                    <SelectContent>
                      {VAT_RATES.map((rate) => (
                        <SelectItem key={rate} value={rate.toString()}>
                          {rate}%
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.tvaRate && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.tvaRate.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="costPrice">Prix de revient</Label>
                  <Input
                    id="costPrice"
                    type="number"
                    step="0.01"
                    min="0"
                    {...register('costPrice', { valueAsNumber: true })}
                    placeholder="0.00"
                    className={errors.costPrice ? 'border-destructive' : ''}
                  />
                  {errors.costPrice && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.costPrice.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="unit">Unité de mesure</Label>
                <Select value={watchedValues.unit || ''} onValueChange={(value) => setValue('unit', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner une unité" />
                  </SelectTrigger>
                  <SelectContent>
                    {PRODUCT_UNITS.map((unit) => (
                      <SelectItem key={unit.value} value={unit.value}>
                        {unit.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Section 3: Stock Management (Products only) */}
          {watchedValues.type === 'product' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Gestion du stock</CardTitle>
                <CardDescription>Quantités et seuils d'alerte (produits uniquement)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="stock">Quantité en stock</Label>
                    <Input
                      id="stock"
                      type="number"
                      min="0"
                      {...register('stock', { valueAsNumber: true })}
                      placeholder="0"
                      className={errors.stock ? 'border-destructive' : ''}
                    />
                    {errors.stock && (
                      <p className="text-sm text-destructive flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {errors.stock.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="minThreshold">Seuil minimum</Label>
                    <Input
                      id="minThreshold"
                      type="number"
                      min="0"
                      {...register('minThreshold', { valueAsNumber: true })}
                      placeholder="0"
                      className={errors.minThreshold ? 'border-destructive' : ''}
                    />
                    {errors.minThreshold && (
                      <p className="text-sm text-destructive flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {errors.minThreshold.message}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Section 4: Additional Options */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Options supplémentaires</CardTitle>
              <CardDescription>Informations complémentaires</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="supplier">Fournisseur principal</Label>
                  <Input
                    id="supplier"
                    {...register('supplier')}
                    placeholder="Nom du fournisseur"
                    className={errors.supplier ? 'border-destructive' : ''}
                  />
                  {errors.supplier && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.supplier.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="barcode">Code-barres (EAN, UPC)</Label>
                  <Input
                    id="barcode"
                    {...register('barcode')}
                    placeholder="Code-barres"
                    className={errors.barcode ? 'border-destructive' : ''}
                  />
                  {errors.barcode && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.barcode.message}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Price Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Résumé des prix</CardTitle>
              <CardDescription>Aperçu des calculs de tarification</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Prix HT</p>
                  <p className="font-semibold">{productService.formatPrice(watchedValues.priceHT || 0)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">TVA ({watchedValues.tvaRate || 0}%)</p>
                  <p className="font-semibold">
                    {productService.formatPrice(productService.calculateVatAmount(watchedValues.priceHT || 0, watchedValues.tvaRate || 0))}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Total TTC</p>
                  <p className="font-semibold text-lg">{productService.formatPrice(priceWithVat)}</p>
                </div>
              </div>
              
              {watchedValues.costPrice && watchedValues.costPrice > 0 && (
                <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Prix de revient</p>
                      <p className="font-semibold">{productService.formatPrice(watchedValues.costPrice)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Marge</p>
                      <p className="font-semibold">
                        {productService.formatPrice((watchedValues.priceHT || 0) - watchedValues.costPrice)}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Form Actions */}
          <div className="flex justify-end gap-2 pt-6">
            <Button type="button" variant="outline" onClick={onCancel}>
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={!isValid || isSubmitting}
              className="gap-2"
            >
              <Save className="h-4 w-4" />
              {isSubmitting ? 'Enregistrement...' : (isEditing ? 'Modifier l\'article' : 'Créer l\'article')}
            </Button>
          </div>
        </form>
      );

  // If isOpen is false, render without Dialog wrapper (for use inside parent Dialog)
  if (!isOpen) {
    return formContent;
  }

  // Original Dialog wrapper for standalone use
  return (
    <Dialog open={isOpen} onOpenChange={onCancel}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Modifier l\'article' : 'Nouvel article'}
          </DialogTitle>
          <DialogDescription>
            {isEditing 
              ? 'Modifiez les informations de l\'article ci-dessous.' 
              : 'Ajoutez un nouveau produit ou service à votre catalogue.'
            }
          </DialogDescription>
        </DialogHeader>
        {formContent}
      </DialogContent>
    </Dialog>
  );
};

export default ProductForm;
