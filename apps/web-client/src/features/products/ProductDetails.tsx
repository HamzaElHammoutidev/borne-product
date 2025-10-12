/**
 * Product Details Component
 * Displays comprehensive product information in a modal
 */

import React from 'react';
import { format } from 'date-fns';
import { Edit, X, Package, Tag, DollarSign, Calendar, Hash, FileText } from 'lucide-react';

// UI Components
import { Button } from '@/shared/components/ui/button';
import { Badge } from '@/shared/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Separator } from '@/shared/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog';

// Types and Services
import { Product } from '@/shared/types/product';
import productService from '@/shared/services/productService';

interface ProductDetailsProps {
  product: Product;
  onClose: () => void;
  onEdit: () => void;
}

const ProductDetails: React.FC<ProductDetailsProps> = ({
  product,
  onClose,
  onEdit
}) => {
  // Calculate pricing details
  const vatAmount = productService.calculateVatAmount(product.price, product.vatRate);
  const priceWithVat = productService.calculatePriceWithVat(product.price, product.vatRate);

  // Format dates
  const formatDate = (date: string | Date) => {
    try {
      return format(new Date(date), 'MMM dd, yyyy');
    } catch {
      return 'Invalid Date';
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-2xl flex items-center gap-2">
                <Package className="h-6 w-6" />
                {product.name}
              </DialogTitle>
              <DialogDescription className="mt-2">
                Product details and information
              </DialogDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Header Information */}
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-semibold">{product.name}</h2>
                <Badge variant={product.isActive !== false ? 'default' : 'secondary'}>
                  {product.isActive !== false ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              {product.description && (
                <p className="text-muted-foreground">{product.description}</p>
              )}
            </div>
            <Button onClick={onEdit} className="gap-2">
              <Edit className="h-4 w-4" />
              Edit Product
            </Button>
          </div>

          <Separator />

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Basic Information */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Basic Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Product Name</label>
                    <p className="text-sm font-semibold">{product.name}</p>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">SKU</label>
                    <p className="text-sm font-semibold">{product.sku || 'Not specified'}</p>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Category</label>
                    <div className="flex items-center gap-2 mt-1">
                      <Tag className="h-4 w-4 text-muted-foreground" />
                      <Badge variant="outline">{product.category}</Badge>
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Unit</label>
                    <p className="text-sm font-semibold">{product.unit}</p>
                  </div>
                </div>

                {product.description && (
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Description</label>
                    <p className="text-sm mt-1 leading-relaxed">{product.description}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Created</label>
                    <div className="flex items-center gap-2 mt-1">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <p className="text-sm">{formatDate(product.createdAt)}</p>
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Last Updated</label>
                    <div className="flex items-center gap-2 mt-1">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <p className="text-sm">{formatDate(product.updatedAt)}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Pricing Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Pricing Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Price (excl. VAT)</span>
                    <span className="font-semibold">{productService.formatPrice(product.price)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">VAT Rate</span>
                    <span className="font-semibold">{product.vatRate}%</span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">VAT Amount</span>
                    <span className="font-semibold">{productService.formatPrice(vatAmount)}</span>
                  </div>
                  
                  <Separator />
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-semibold">Total (incl. VAT)</span>
                    <span className="text-lg font-bold text-primary">
                      {productService.formatPrice(priceWithVat)}
                    </span>
                  </div>
                </div>

                {/* Pricing Breakdown */}
                <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                  <h4 className="text-sm font-medium mb-2">Price Breakdown</h4>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span>Base Price:</span>
                      <span>{productService.formatPrice(product.price)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>VAT ({product.vatRate}%):</span>
                      <span>+{productService.formatPrice(vatAmount)}</span>
                    </div>
                    <div className="flex justify-between font-semibold pt-1 border-t">
                      <span>Total:</span>
                      <span>{productService.formatPrice(priceWithVat)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Additional Information */}
          <Card>
            <CardHeader>
              <CardTitle>Additional Information</CardTitle>
              <CardDescription>Technical and administrative details</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Product ID</label>
                  <div className="flex items-center gap-2 mt-1">
                    <Hash className="h-4 w-4 text-muted-foreground" />
                    <p className="text-sm font-mono">{product.id}</p>
                  </div>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Enterprise ID</label>
                  <p className="text-sm font-mono mt-1">{product.enterpriseId}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Status</label>
                  <div className="mt-1">
                    <Badge variant={product.isActive !== false ? 'default' : 'secondary'}>
                      {product.isActive !== false ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Type</label>
                  <p className="text-sm mt-1 capitalize">{product.category}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Usage Statistics (if available) */}
          {product.id && (
            <Card>
              <CardHeader>
                <CardTitle>Usage Statistics</CardTitle>
                <CardDescription>How this product is being used</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Usage statistics will be available soon</p>
                  <p className="text-sm">Track how often this product appears in quotes and invoices</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ProductDetails;




