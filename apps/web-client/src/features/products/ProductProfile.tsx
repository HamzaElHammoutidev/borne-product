/**
 * Product Profile Component - Redesigned for Better UX
 * Modern, efficient product detail view with tabbed interface
 */

import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { 
  Edit, 
  X, 
  Package, 
  Tag, 
  DollarSign, 
  Calendar, 
  Hash, 
  FileText,
  TrendingUp,
  TrendingDown,
  Plus,
  AlertTriangle,
  CheckCircle,
  Clock,
  User,
  Copy,
  Check,
  Barcode,
  Truck,
  Info,
  Activity,
  BarChart3
} from 'lucide-react';

// UI Components
import { Button } from '@/shared/components/ui/button';
import { Badge } from '@/shared/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Separator } from '@/shared/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table';
import { Alert, AlertDescription } from '@/shared/components/ui/alert';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { Progress } from '@/shared/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select';
import { toast } from 'sonner';

// Types and Services
import { Product, StockMovement, STOCK_MOVEMENT_TYPES } from '@/shared/types/product';
import productService from '@/shared/services/productService';

interface ProductProfileProps {
  product: Product;
  onClose: () => void;
  onEdit: () => void;
}

const ProductProfile: React.FC<ProductProfileProps> = ({
  product,
  onClose,
  onEdit
}) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);
  const [loadingMovements, setLoadingMovements] = useState(false);
  const [showStockAdjustment, setShowStockAdjustment] = useState(false);
  const [adjustmentQty, setAdjustmentQty] = useState(0);
  const [adjustmentType, setAdjustmentType] = useState<'INVENTORY' | 'ADJUSTMENT'>('ADJUSTMENT');
  const [adjustmentNotes, setAdjustmentNotes] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Load stock movements on mount
  useEffect(() => {
    if (product.type === 'product') {
      loadStockMovements();
    }
  }, [product.id]);

  const loadStockMovements = async () => {
    try {
      setLoadingMovements(true);
      const movements = await productService.getStockMovements(product.id);
      setStockMovements(movements);
    } catch (error) {
      console.error('Error loading stock movements:', error);
    } finally {
      setLoadingMovements(false);
    }
  };

  // Calculate pricing details
  const productPrice = product.unitPrice || product.priceHT || 0;
  const productVatRate = product.vatRate !== undefined ? product.vatRate : (product.tvaRate || 0);
  const vatAmount = productService.calculateVatAmount(productPrice, productVatRate);
  const priceWithVat = productService.calculatePriceWithVat(productPrice, productVatRate);

  // Determine product status
  const isProductActive = product.isActive !== undefined ? product.isActive : (product.status === 'active');
  
  // Determine category name
  const categoryDisplayName = product.categoryName || product.category;

  // Get stock status
  const stockStatus = productService.getStockStatus(product);
  const isLowStock = productService.isLowStock(product);
  const hasNegativeStock = productService.hasNegativeStock(product);
  
  // Calculate stock percentage for progress bar
  const currentStock = product.stock?.onHand ?? product.stockQuantity ?? 0;
  const minThreshold = product.stock?.minThreshold ?? product.stockAlertThreshold ?? 0;
  const stockPercentage = minThreshold > 0 ? Math.min((currentStock / (minThreshold * 3)) * 100, 100) : 50;

  // Format dates
  const formatDate = (date: string | Date) => {
    try {
      return format(new Date(date), 'dd/MM/yyyy HH:mm');
    } catch {
      return 'Date invalide';
    }
  };
  
  // Copy to clipboard handler
  const copyToClipboard = async (text: string, fieldName: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      toast.success(`${fieldName} copié !`);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      toast.error('Erreur lors de la copie');
    }
  };

  // Handle stock adjustment
  const handleStockAdjustment = async () => {
    if (adjustmentQty === 0) {
      toast.error('Veuillez saisir une quantité');
      return;
    }

    try {
      await productService.adjustStock({
        productId: product.id,
        qty: adjustmentQty,
        notes: adjustmentNotes,
        docType: adjustmentType
      });

      setShowStockAdjustment(false);
      setAdjustmentQty(0);
      setAdjustmentNotes('');
      toast.success('Stock ajusté avec succès');
      
      // Reload stock movements
      loadStockMovements();
    } catch (error) {
      console.error('Error adjusting stock:', error);
      toast.error('Erreur lors de l\'ajustement du stock');
    }
  };

  // Get movement type label
  const getMovementTypeLabel = (type: string) => {
    const movementType = STOCK_MOVEMENT_TYPES.find(t => t.value === type);
    return movementType?.label || type;
  };

  // Get movement icon
  const getMovementIcon = (qty: number) => {
    if (qty > 0) {
      return <TrendingUp className="h-4 w-4 text-green-600" />;
    } else {
      return <TrendingDown className="h-4 w-4 text-red-600" />;
    }
  };

  return (
    <div className="space-y-4">
      <DialogHeader className="pb-4 border-b">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2.5 bg-primary/10 rounded-xl">
                <Package className="h-6 w-6 text-primary" />
              </div>
              <div>
                <DialogTitle className="text-2xl font-bold leading-none mb-1.5">
                  {product.name}
                </DialogTitle>
                <DialogDescription className="text-base">
                  {product.code || product.sku || 'Sans code'} 
                  <span className="mx-2">•</span>
                  {product.type === 'product' ? 'Produit' : 'Service'}
                </DialogDescription>
              </div>
            </div>
            
            {/* Status badges row */}
            <div className="flex items-center gap-2 ml-14">
              <Badge variant={isProductActive ? 'default' : 'secondary'} className="font-medium">
                {isProductActive ? 'Actif' : 'Inactif'}
              </Badge>
              {product.type === 'product' && (
                <Badge 
                  variant={
                    hasNegativeStock ? 'destructive' : 
                    isLowStock ? 'destructive' : 'default'
                  }
                  className="font-medium"
                >
                  {hasNegativeStock ? 'Stock négatif' : 
                   isLowStock ? 'Stock bas' : 'Stock OK'}
                </Badge>
              )}
              {categoryDisplayName && (
                <Badge variant="outline" className="font-medium">
                  {categoryDisplayName}
                </Badge>
              )}
            </div>
          </div>
          
          <Button onClick={onEdit} size="sm" className="gap-2">
            <Edit className="h-4 w-4" />
            Modifier
          </Button>
        </div>
      </DialogHeader>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full mt-4">
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger value="overview" className="gap-2">
            <Info className="h-4 w-4" />
            Vue d'ensemble
          </TabsTrigger>
          {product.type === 'product' && (
            <TabsTrigger value="stock" className="gap-2">
              <Package className="h-4 w-4" />
              Stock
            </TabsTrigger>
          )}
          {product.type === 'product' ? (
            <TabsTrigger value="movements" className="gap-2">
              <Activity className="h-4 w-4" />
              Mouvements
            </TabsTrigger>
          ) : (
            <TabsTrigger value="analytics" className="gap-2">
              <BarChart3 className="h-4 w-4" />
              Analytiques
            </TabsTrigger>
          )}
        </TabsList>

        {/* OVERVIEW TAB */}
        <TabsContent value="overview" className="mt-0 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: Pricing Card - More prominent */}
            <Card className="border-2">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <DollarSign className="h-5 w-5 text-green-600" />
                  Tarification
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Main price display */}
                <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-lg p-5 border border-primary/20">
                  <div className="text-sm text-muted-foreground mb-1">Prix de vente TTC</div>
                  <div className="text-4xl font-bold text-primary">
                    {productService.formatPrice(priceWithVat)}
                  </div>
                </div>

                {/* Price breakdown */}
                <div className="space-y-2.5 pt-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Prix HT</span>
                    <span className="font-semibold">{productService.formatPrice(productPrice)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">TVA ({productVatRate}%)</span>
                    <span className="font-semibold">{productService.formatPrice(vatAmount)}</span>
                  </div>
                </div>

                {/* Cost & Margin */}
                {product.costPrice && (
                  <>
                    <Separator />
                    <div className="space-y-2.5">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Prix de revient</span>
                        <span className="font-semibold">{productService.formatPrice(product.costPrice)}</span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
                        <span className="text-sm font-medium text-green-700 dark:text-green-400">
                          Marge bénéficiaire
                        </span>
                        <div className="text-right">
                          <div className="font-bold text-lg text-green-700 dark:text-green-300">
                            {productService.formatPrice(productPrice - (product.costPrice || 0))}
                          </div>
                          {product.profitMarginPercentage !== undefined && (
                            <div className="text-xs text-green-600 dark:text-green-400">
                              +{product.profitMarginPercentage.toFixed(1)}%
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Right: Product Details */}
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <FileText className="h-5 w-5" />
                  Détails produit
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Compact info grid */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
                  <div>
                    <div className="text-xs text-muted-foreground mb-1.5">Type</div>
                    <Badge variant={product.type === 'product' ? 'default' : 'secondary'} className="text-xs">
                      {product.type === 'product' ? 'Produit' : 'Service'}
                    </Badge>
                  </div>
                  
                  <div>
                    <div className="text-xs text-muted-foreground mb-1.5">Unité</div>
                    <div className="font-medium text-sm">{product.unit || '—'}</div>
                  </div>
                  
                  {product.sku && (
                    <div className="col-span-2">
                      <div className="text-xs text-muted-foreground mb-1.5">SKU</div>
                      <div className="font-mono text-sm font-medium">{product.sku}</div>
                    </div>
                  )}
                  
                  {product.brand && (
                    <div className="col-span-2">
                      <div className="text-xs text-muted-foreground mb-1.5">Marque</div>
                      <div className="font-medium text-sm">{product.brand}</div>
                    </div>
                  )}
                </div>

                {product.description && (
                  <>
                    <Separator />
                    <div>
                      <div className="text-xs text-muted-foreground mb-2">Description</div>
                      <p className="text-sm leading-relaxed text-foreground/90">{product.description}</p>
                    </div>
                  </>
                )}

                <Separator />

                {/* Supplier & Barcode - More prominent with copy buttons */}
                <div className="space-y-2.5">
                  {product.supplier && (
                    <div className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-800">
                      <Truck className="h-5 w-5 text-blue-600 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs text-blue-700 dark:text-blue-400 mb-0.5">Fournisseur</div>
                        <div className="font-semibold text-sm truncate">{product.supplier}</div>
                      </div>
                    </div>
                  )}
                  
                  {product.barcode && (
                    <div className="flex items-center gap-3 p-3 bg-purple-50 dark:bg-purple-950/30 rounded-lg border border-purple-200 dark:border-purple-800">
                      <Barcode className="h-5 w-5 text-purple-600 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs text-purple-700 dark:text-purple-400 mb-0.5">Code-barres</div>
                        <div className="font-mono font-semibold text-sm">{product.barcode}</div>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => copyToClipboard(product.barcode!, 'Code-barres')}
                        className="h-8 w-8 p-0 flex-shrink-0"
                      >
                        {copiedField === 'barcode' ? (
                          <Check className="h-4 w-4 text-green-600" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  )}
                  
                  {/* ID Article with copy button */}
                  <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg border">
                    <Hash className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-muted-foreground mb-0.5">ID Article</div>
                      <div className="font-mono text-xs truncate">{product.id}</div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => copyToClipboard(product.id, 'ID')}
                      className="h-8 w-8 p-0 flex-shrink-0"
                    >
                      {copiedField === 'id' ? (
                        <Check className="h-4 w-4 text-green-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                <Separator />

                {/* Timestamps - compact */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="flex items-start gap-2">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-muted-foreground">Créé le</div>
                      <div className="font-medium text-foreground">{formatDate(product.createdAt)}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-muted-foreground">Modifié le</div>
                      <div className="font-medium text-foreground">{formatDate(product.updatedAt)}</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* STOCK TAB - Only for products */}
        {product.type === 'product' && (
          <TabsContent value="stock" className="mt-0 space-y-6">
            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    Gestion du stock
                  </CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowStockAdjustment(true)}
                    className="gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Ajuster
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {(product.stock || product.stockQuantity !== undefined) ? (
                  <div className="space-y-6">
                    {/* Stock visualization with progress bar */}
                    <div className="space-y-3">
                      <div className="flex justify-between items-end mb-2">
                        <div>
                          <div className="text-sm text-muted-foreground">Niveau de stock actuel</div>
                          <div className="text-4xl font-bold">{currentStock}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm text-muted-foreground">Seuil minimum</div>
                          <div className="text-2xl font-bold text-orange-600">{minThreshold}</div>
                        </div>
                      </div>
                      
                      <Progress 
                        value={stockPercentage} 
                        className="h-3"
                      />
                      
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Critique</span>
                        <span>Optimal</span>
                      </div>
                    </div>

                    {/* Stock metrics cards */}
                    <div className="grid grid-cols-3 gap-4">
                      <div className="p-4 bg-green-50 dark:bg-green-950/30 rounded-lg border border-green-200 dark:border-green-800">
                        <div className="text-xs text-green-700 dark:text-green-400 mb-1">Disponible</div>
                        <div className="text-2xl font-bold text-green-800 dark:text-green-300">
                          {currentStock}
                        </div>
                      </div>
                      <div className="p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-800">
                        <div className="text-xs text-blue-700 dark:text-blue-400 mb-1">Réservé</div>
                        <div className="text-2xl font-bold text-blue-800 dark:text-blue-300">
                          {product.stock?.reserved ?? 0}
                        </div>
                      </div>
                      <div className="p-4 bg-orange-50 dark:bg-orange-950/30 rounded-lg border border-orange-200 dark:border-orange-800">
                        <div className="text-xs text-orange-700 dark:text-orange-400 mb-1">Seuil alerte</div>
                        <div className="text-2xl font-bold text-orange-800 dark:text-orange-300">
                          {minThreshold}
                        </div>
                      </div>
                    </div>

                    {/* Stock status alert */}
                    {hasNegativeStock && (
                      <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>
                          <strong>Stock négatif !</strong> Vérifiez les mouvements récents et procédez à un réapprovisionnement.
                        </AlertDescription>
                      </Alert>
                    )}

                    {isLowStock && !hasNegativeStock && (
                      <Alert>
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>
                          <strong>Stock bas !</strong> Le niveau actuel est en dessous du seuil minimum. Envisagez une commande fournisseur.
                        </AlertDescription>
                      </Alert>
                    )}

                    {!isLowStock && !hasNegativeStock && (
                      <Alert className="border-green-200 bg-green-50 dark:bg-green-950/30 dark:border-green-800">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <AlertDescription className="text-green-800 dark:text-green-300">
                          <strong>Stock OK</strong> - Niveau de stock satisfaisant
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <Package className="h-16 w-16 mx-auto mb-3 opacity-30" />
                    <p className="font-medium">Aucune information de stock</p>
                    <p className="text-sm">Le suivi de stock n'est pas activé pour cet article</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* MOVEMENTS TAB */}
        {product.type === 'product' && (
            <TabsContent value="movements" className="mt-0">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="h-5 w-5" />
                    Historique des mouvements de stock
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingMovements ? (
                    <div className="space-y-3">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className="flex items-center space-x-4 p-3 bg-muted/30 rounded-lg animate-pulse">
                          <div className="h-10 w-10 bg-muted rounded" />
                          <div className="flex-1 space-y-2">
                            <div className="h-4 w-32 bg-muted rounded" />
                            <div className="h-3 w-24 bg-muted rounded" />
                          </div>
                          <div className="h-6 w-16 bg-muted rounded" />
                        </div>
                      ))}
                    </div>
                  ) : stockMovements.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <Clock className="h-16 w-16 mx-auto mb-3 opacity-30" />
                      <p className="font-medium">Aucun mouvement enregistré</p>
                      <p className="text-sm">Les mouvements de stock apparaîtront ici</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {stockMovements.map((movement) => (
                        <div 
                          key={movement.id}
                          className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-center gap-3 flex-1">
                            <div className={`p-2.5 rounded-lg ${
                              movement.qty > 0 
                                ? 'bg-green-100 dark:bg-green-950/50 border border-green-200 dark:border-green-800' 
                                : 'bg-red-100 dark:bg-red-950/50 border border-red-200 dark:border-red-800'
                            }`}>
                              {getMovementIcon(movement.qty)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm">{getMovementTypeLabel(movement.docType)}</div>
                              <div className="text-xs text-muted-foreground">
                                {formatDate(movement.createdAt)}
                                {movement.createdBy && (
                                  <>
                                    <span className="mx-1.5">•</span>
                                    {movement.createdBy}
                                  </>
                                )}
                              </div>
                              {movement.docRef && (
                                <div className="text-xs font-mono text-muted-foreground mt-0.5">
                                  {movement.docRef}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="text-right ml-4">
                            <div className={`text-xl font-bold ${
                              movement.qty > 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {movement.qty > 0 ? '+' : ''}{movement.qty}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
        )}

        {/* ANALYTICS TAB (placeholder for services) */}
        {product.type === 'service' && (
            <TabsContent value="analytics" className="mt-0">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Analytiques de vente
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-16 text-muted-foreground">
                    <BarChart3 className="h-20 w-20 mx-auto mb-4 opacity-20" />
                    <p className="font-medium text-lg mb-2">Fonctionnalité en développement</p>
                    <p className="text-sm">Statistiques de vente et utilisation du service</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
        )}
      </Tabs>

      {/* Stock Adjustment Dialog */}
      <Dialog open={showStockAdjustment} onOpenChange={setShowStockAdjustment}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajustement de stock</DialogTitle>
            <DialogDescription>
              Modifier le stock pour {product.name}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="adjustment-type">Type d'ajustement</Label>
                <Select value={adjustmentType} onValueChange={(value: any) => setAdjustmentType(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ADJUSTMENT">Ajustement manuel</SelectItem>
                    <SelectItem value="INVENTORY">Inventaire</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="adjustment-qty">Quantité</Label>
                <Input
                  id="adjustment-qty"
                  type="number"
                  value={adjustmentQty}
                  onChange={(e) => setAdjustmentQty(parseInt(e.target.value) || 0)}
                  placeholder="Ex: +10 ou -5"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="adjustment-notes">Notes</Label>
              <Input
                id="adjustment-notes"
                value={adjustmentNotes}
                onChange={(e) => setAdjustmentNotes(e.target.value)}
                placeholder="Raison de l'ajustement (optionnel)"
              />
            </div>

            {/* Preview of adjustment */}
            {adjustmentQty !== 0 && (
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  Nouveau stock après ajustement: <strong>{currentStock + adjustmentQty}</strong>
                  {adjustmentQty < 0 && currentStock + adjustmentQty < 0 && (
                    <span className="text-red-600"> (Stock négatif !)</span>
                  )}
                </AlertDescription>
              </Alert>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowStockAdjustment(false)}>
              Annuler
            </Button>
            <Button onClick={handleStockAdjustment} disabled={adjustmentQty === 0}>
              Confirmer l'ajustement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProductProfile;
