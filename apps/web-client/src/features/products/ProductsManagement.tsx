/**
 * Products & Services Management Page - Enhanced Specification
 * Complete product catalog management with stock tracking and advanced filtering
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from '@/context/TranslationContext';
import { toast } from 'sonner';
import { 
  Plus, 
  Search, 
  Filter, 
  MoreHorizontal, 
  Edit, 
  Trash2, 
  Eye,
  Package,
  Tag,
  DollarSign,
  TrendingUp,
  Grid,
  List,
  Download,
  Upload,
  Archive,
  CheckSquare,
  Square,
  AlertTriangle,
  Minus,
  RefreshCw
} from 'lucide-react';

// UI Components
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Badge } from '@/shared/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/shared/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
  DialogFooter,
} from '@/shared/components/ui/dialog';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/shared/components/ui/select';
import { Checkbox } from '@/shared/components/ui/checkbox';
import { Separator } from '@/shared/components/ui/separator';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { Alert, AlertDescription } from '@/shared/components/ui/alert';

// Services and Types
import encryptedProductService from '@/shared/services/encryptedProductService';
import { 
  Product, 
  ProductFilters, 
  ProductType,
  ProductStatus,
  PRODUCT_CATEGORIES, 
  PRODUCT_UNITS, 
  VAT_RATES,
  BulkActionInput
} from '@/shared/types/product';
import { useAuth } from '@/context/AuthProvider';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import userDataService from '@/shared/services/userDataService';

// Hooks
import { 
  useProducts, 
  useEnterpriseProducts,
  useProductStats, 
  useBulkProductOperations, 
  useProductExport,
  useProductImport,
  useProductCategories
} from '@/shared/hooks/useProducts';

// Local Components
import ProductForm from '@/features/products/ProductForm';
import ProductProfile from '@/features/products/ProductProfile';

interface ProductsManagementProps {
  className?: string;
}

const ProductsManagement: React.FC<ProductsManagementProps> = ({ className }) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { selectedEnterprise } = useSuperAdmin();
  
  // Check if business context is valid (like SequentialNumbering does)
  const businessId = userDataService.getEnterpriseId();
  const userRole = userDataService.getUserRole();
  const hasValidBusinessContext = businessId && businessId !== 'default-enterprise';
  const isSuperadminWithoutBusiness = userRole === 'superadmin' && !hasValidBusinessContext;
  
  // State management
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');
  
  // Filters and search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<ProductType | 'all'>('all');
  const [selectedSupplier, setSelectedSupplier] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<'active' | 'inactive' | 'all'>('active');
  const [stockFilter, setStockFilter] = useState<'low' | 'negative' | 'ok' | 'all'>('all');
  
  // Sorting
  const [sortBy, setSortBy] = useState<'name' | 'code' | 'priceHT' | 'type' | 'category' | 'stock' | 'updatedAt'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  
  // Pagination (using 0-based for Spring compatibility)
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const pageSize = 20;
  
  // Selection and bulk actions
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set());
  const [selectAll, setSelectAll] = useState(false);
  
  // Modal states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);

  // Build filters for API query
  const queryFilters: ProductFilters = useMemo(() => ({
    page: currentPage,
    size: pageSize,
    sortBy,
    sortOrder,
    query: searchQuery || undefined,
    type: selectedType !== 'all' ? selectedType : undefined,
    supplier: selectedSupplier !== 'all' ? selectedSupplier : undefined,
    category: selectedCategory !== 'all' ? selectedCategory : undefined,
    status: selectedStatus !== 'all' ? selectedStatus : undefined,
    stockFilter: stockFilter !== 'all' ? stockFilter : undefined,
    enterpriseId: user?.role === 'superadmin' && selectedEnterprise ? selectedEnterprise.id : undefined
  }), [currentPage, pageSize, sortBy, sortOrder, searchQuery, selectedType, selectedSupplier, selectedCategory, selectedStatus, stockFilter, user?.role, selectedEnterprise]);

  // Determine if we should use enterprise-specific hook
  const isEnterpriseView = user?.role === 'superadmin' && selectedEnterprise;
  const enterpriseId = selectedEnterprise?.id;

  // Hooks - use enterprise-specific hook for superadmin with selected enterprise
  const regularProducts = useProducts(queryFilters);
  const enterpriseProducts = useEnterpriseProducts(enterpriseId || '', queryFilters);
  
  // Select the appropriate query
  const productsQuery = isEnterpriseView 
    ? enterpriseProducts.enterpriseProductsQuery 
    : regularProducts.productsQuery;
  
  // Get mutation methods from regular products hook
  const { createProduct, updateProduct, deleteProduct } = regularProducts;
  
  // Get stats from the appropriate hook
  const { data: regularStats } = useProductStats(isEnterpriseView ? undefined : enterpriseId);
  const stats = isEnterpriseView ? enterpriseProducts.stats : regularStats;
  
  const { bulkAction, isBulkActing } = useBulkProductOperations();
  const { exportProducts, isExporting } = useProductExport();
  const { importProducts, isImporting } = useProductImport();
  
  // Fetch categories from database
  const { data: categories = [], isLoading: categoriesLoading } = useProductCategories();

  const { data: response, isLoading, error, refetch } = productsQuery;
  
  // Extract products from response
  const products = response?.items || [];
  
  // Extract unique suppliers from products
  const uniqueSuppliers = useMemo(() => {
    const suppliersSet = new Set<string>();
    products.forEach(product => {
      if (product.supplier && product.supplier.trim()) {
        suppliersSet.add(product.supplier.trim());
      }
    });
    return Array.from(suppliersSet).sort();
  }, [products]);
  
  // Separate products and services
  const productItems = useMemo(() => 
    products.filter(p => p.type?.toLowerCase() === 'product'),
    [products]
  );
  
  const serviceItems = useMemo(() => 
    products.filter(p => p.type?.toLowerCase() === 'service'),
    [products]
  );
  
  // Update pagination state when response changes
  useEffect(() => {
    if (response) {
      setTotalPages(response.totalPages || Math.ceil(response.total / pageSize));
      setTotalProducts(response.total);
    }
  }, [response, pageSize]);

  // Reset selection when page or filters change
  useEffect(() => {
    setSelectedProducts(new Set());
    setSelectAll(false);
  }, [currentPage, searchQuery, selectedType, selectedSupplier, selectedCategory, selectedStatus, stockFilter]);

  // Handle product creation/update
  const handleSaveProduct = async (productData: any) => {
    try {
      if (editingProduct) {
        updateProduct({ id: editingProduct.id, product: productData });
      } else {
        createProduct(productData);
      }
      
      setIsFormOpen(false);
      setEditingProduct(null);
      
    } catch (err) {
      console.error('Error saving product:', err);
      toast.error('Failed to save product');
    }
  };

  // Handle product deletion - Open confirmation modal
  const handleDeleteProduct = (product: Product) => {
    setProductToDelete(product);
    setIsDeleteModalOpen(true);
  };

  // Confirm and execute deletion
  const confirmDeleteProduct = async () => {
    if (!productToDelete) return;

    try {
      deleteProduct(productToDelete.id);
      setIsDeleteModalOpen(false);
      setProductToDelete(null);
    } catch (err) {
      console.error('Error deleting product:', err);
      toast.error('Failed to delete product');
    }
  };

  // Handle search
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setCurrentPage(0); // Reset to first page (0-based)
  };

  // Handle filter changes
  const handleFilterChange = (filterType: string, value: string) => {
    switch (filterType) {
      case 'type':
        setSelectedType(value as ProductType | 'all');
        break;
      case 'supplier':
        setSelectedSupplier(value);
        break;
      case 'category':
        setSelectedCategory(value);
        break;
      case 'status':
        setSelectedStatus(value as 'active' | 'inactive' | 'all');
        break;
      case 'stock':
        setStockFilter(value as any);
        break;
    }
    setCurrentPage(0); // Reset to first page (0-based)
  };

  // Handle sorting
  const handleSort = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  // Handle selection
  const handleSelectProduct = (productId: string, checked: boolean) => {
    const newSelected = new Set(selectedProducts);
    if (checked) {
      newSelected.add(productId);
    } else {
      newSelected.delete(productId);
    }
    setSelectedProducts(newSelected);
    setSelectAll(newSelected.size === products.length);
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedProducts(new Set(products.map(p => p.id)));
    } else {
      setSelectedProducts(new Set());
    }
    setSelectAll(checked);
  };

  // Handle bulk actions
  const handleBulkAction = async (action: 'archive' | 'export') => {
    if (selectedProducts.size === 0) {
      toast.error('Please select products first');
      return;
    }

    try {
      if (action === 'archive') {
        setIsBulkDeleteModalOpen(true);
      } else if (action === 'export') {
        exportProducts(queryFilters);
      }
      
    } catch (err) {
      console.error('Error performing bulk action:', err);
      toast.error('Failed to perform bulk action');
    }
  };

  // Confirm and execute bulk archive
  const confirmBulkArchive = async () => {
    try {
        bulkAction({
          action: 'archive',
          productIds: Array.from(selectedProducts)
        });
        setSelectedProducts(new Set());
        setSelectAll(false);
      setIsBulkDeleteModalOpen(false);
    } catch (err) {
      console.error('Error performing bulk archive:', err);
      toast.error('Failed to archive products');
    }
  };

  // Handle export for specific table type (products or services)
  const handleTableExport = async (tableType: 'product' | 'service') => {
    try {
      // Create filters specific to the table type
      const tableFilters: ProductFilters = {
        ...queryFilters,
        type: tableType,
      };
      
      await exportProducts(tableFilters);
      toast.success(`${tableType === 'product' ? 'Produits' : 'Services'} exportés avec succès`);
    } catch (err) {
      console.error('Error exporting:', err);
      toast.error('Échec de l\'export');
    }
  };

  // Handle import
  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      importProducts(file);
      // Reset file input
      event.target.value = '';
    } catch (err) {
      console.error('Error importing products:', err);
      toast.error('Failed to import products');
    }
  };

  // Open product form for editing
  const openEditForm = (product: Product) => {
    setEditingProduct(product);
    setIsFormOpen(true);
  };

  // Open product profile
  const openProductProfile = (product: Product) => {
    setSelectedProduct(product);
    setIsProfileOpen(true);
  };

  // Close form handler (following client pattern)
  const handleCloseForm = () => {
    setEditingProduct(null);
    setIsFormOpen(false);
    refetch(); // Refresh data after form operations
  };

  // Close profile handler
  const handleCloseProfile = () => {
    setSelectedProduct(null);
    setIsProfileOpen(false);
  };

  // Get stock status badge
  const getStockStatusBadge = (product: Product) => {
    if (product.type?.toUpperCase() === 'SERVICE') {
      return null; // Don't show badge for services
    }

    const stockQty = product.stockQuantity ?? product.stock?.onHand ?? 0;
    const threshold = product.stockAlertThreshold ?? product.stock?.minThreshold ?? 0;

    if (stockQty < 0) {
      return <Badge variant="destructive">Stock négatif</Badge>;
    } else if (threshold > 0 && stockQty <= threshold) {
      return <Badge variant="destructive">Stock bas</Badge>;
    } else if (stockQty === 0) {
      return <Badge variant="destructive">Rupture</Badge>;
    }
    
    return <Badge variant="default">OK</Badge>;
  };

  // Get type badge
  const getTypeBadge = (type: ProductType) => {
    const typeUpper = typeof type === 'string' ? type.toUpperCase() : type;
    return (
      <Badge variant={typeUpper === 'PRODUCT' ? 'default' : 'secondary'}>
        {typeUpper === 'PRODUCT' ? 'Produit' : 'Service'}
      </Badge>
    );
  };

  // Render grid for a specific list of products
  const renderProductGrid = (items: Product[], gridTitle: string, tableType: 'product' | 'service') => {
    if (items.length === 0) return null;

    return (
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{gridTitle}</CardTitle>
              <CardDescription>
                {items.length} article(s) trouvé(s)
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => document.getElementById(`import-file-grid-${tableType}`)?.click()}
                className="gap-2"
              >
                <Upload className="h-4 w-4" />
                Importer CSV
              </Button>
              <input
                id={`import-file-grid-${tableType}`}
                type="file"
                accept=".csv"
                onChange={handleImport}
                className="hidden"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleTableExport(tableType)}
                disabled={isExporting}
                className="gap-2"
              >
                <Download className="h-4 w-4" />
                {isExporting ? 'Export...' : 'Exporter CSV'}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {items.map((product) => (
              <Card 
                key={product.id} 
                className="hover:shadow-lg transition-shadow cursor-pointer relative group"
                onClick={() => openProductProfile(product)}
              >
                {/* Selection Checkbox - Top Left */}
                <div 
                  className="absolute top-3 left-3 z-10"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Checkbox
                    checked={selectedProducts.has(product.id)}
                    onCheckedChange={(checked) => handleSelectProduct(product.id, !!checked)}
                    className="bg-background"
                  />
                </div>

                {/* Actions Menu - Top Right */}
                <div 
                  className="absolute top-3 right-3 z-10 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => e.stopPropagation()}
                >
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="secondary" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem onClick={() => openProductProfile(product)}>
                        <Eye className="mr-2 h-4 w-4" />
                        Voir
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => openEditForm(product)}>
                        <Edit className="mr-2 h-4 w-4" />
                        Éditer
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem 
                        onClick={() => handleDeleteProduct(product)}
                        className="text-destructive"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Archiver
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <CardContent className="p-6 pt-12">
                  {/* Type & Category Badges */}
                  <div className="flex gap-2 mb-3">
                    {getTypeBadge(product.type)}
                    {(product.categoryName || product.category) && (
                      <Badge variant="outline" className="text-xs">
                        {product.categoryName || product.category}
                      </Badge>
                    )}
                  </div>

                  {/* Product Name */}
                  <h3 className="font-semibold text-lg mb-1 line-clamp-2 min-h-[3.5rem]">
                    {product.name}
                  </h3>

                  {/* Product Code */}
                  <p className="text-sm text-muted-foreground mb-3">
                    {product.code}
                  </p>

                  {/* Description */}
                  {product.description && (
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2 min-h-[2.5rem]">
                      {product.description}
                    </p>
                  )}

                  <Separator className="my-4" />

                  {/* Pricing Section */}
                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Prix HT</span>
                      <span className="font-semibold">
                        {encryptedProductService.formatPrice(product.unitPrice || product.priceHT)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">
                        TVA ({product.vatRate || product.tvaRate}%)
                      </span>
                      <span className="text-sm">
                        {encryptedProductService.formatPrice(
                          encryptedProductService.calculateVatAmount(product.unitPrice || product.priceHT, product.vatRate || product.tvaRate)
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t">
                      <span className="font-medium">Prix TTC</span>
                      <span className="font-bold text-lg text-primary">
                        {encryptedProductService.formatPrice(
                          encryptedProductService.calculatePriceWithVat(product.unitPrice || product.priceHT, product.vatRate || product.tvaRate)
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Stock Section - Products Only */}
                  {product.type === 'product' && (
                    <>
                      <Separator className="my-4" />
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Stock</span>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{product.stockQuantity ?? product.stock?.onHand ?? 0}</span>
                            {getStockStatusBadge(product)}
                          </div>
                        </div>
                        {(product.stockAlertThreshold ?? product.stock?.minThreshold) ? (
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Seuil min.</span>
                            <span className="text-sm">{product.stockAlertThreshold ?? product.stock?.minThreshold}</span>
                          </div>
                        ) : null}
                      </div>
                    </>
                  )}

                  {/* Supplier */}
                  {product.supplier && (
                    <>
                      <Separator className="my-4" />
                      <div className="flex items-center gap-2 text-sm">
                        <Tag className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground truncate">
                          {product.supplier}
                        </span>
                      </div>
                    </>
                  )}

                  {/* Footer - Last Updated */}
                  <div className="mt-4 pt-3 border-t">
                    <p className="text-xs text-muted-foreground">
                      MAJ: {new Date(product.updatedAt).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  };

  // Render table for a specific list of products
  const renderProductTable = (items: Product[], tableTitle: string, tableType: 'product' | 'service') => {
    if (items.length === 0) return null;

    return (
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{tableTitle}</CardTitle>
              <CardDescription>
                {items.length} article(s) trouvé(s)
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => document.getElementById(`import-file-${tableType}`)?.click()}
                className="gap-2"
              >
                <Upload className="h-4 w-4" />
                Importer CSV
              </Button>
              <input
                id={`import-file-${tableType}`}
                type="file"
                accept=".csv"
                onChange={handleImport}
                className="hidden"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleTableExport(tableType)}
                disabled={isExporting}
                className="gap-2"
              >
                <Download className="h-4 w-4" />
                {isExporting ? 'Export...' : 'Exporter CSV'}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">
                  <Checkbox
                    checked={items.every(p => selectedProducts.has(p.id))}
                    onCheckedChange={(checked) => {
                      const newSelected = new Set(selectedProducts);
                      items.forEach(p => {
                        if (checked) {
                          newSelected.add(p.id);
                        } else {
                          newSelected.delete(p.id);
                        }
                      });
                      setSelectedProducts(newSelected);
                    }}
                  />
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort('name')}
                >
                  Article {sortBy === 'name' && (sortOrder === 'asc' ? '↑' : '↓')}
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort('type')}
                >
                  Type {sortBy === 'type' && (sortOrder === 'asc' ? '↑' : '↓')}
                </TableHead>
                <TableHead>Catégorie</TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort('priceHT')}
                >
                  Prix HT {sortBy === 'priceHT' && (sortOrder === 'asc' ? '↑' : '↓')}
                </TableHead>
                <TableHead>TVA</TableHead>
                <TableHead>Prix TTC</TableHead>
                {tableType === 'product' && (
                  <>
                    <TableHead 
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => handleSort('stock')}
                    >
                      Stock {sortBy === 'stock' && (sortOrder === 'asc' ? '↑' : '↓')}
                    </TableHead>
                    <TableHead>Seuil</TableHead>
                  </>
                )}
                <TableHead>Fournisseur</TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort('updatedAt')}
                >
                  MAJ {sortBy === 'updatedAt' && (sortOrder === 'asc' ? '↑' : '↓')}
                </TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((product) => (
                <TableRow key={product.id} className="hover:bg-muted/50">
                  <TableCell>
                    <Checkbox
                      checked={selectedProducts.has(product.id)}
                      onCheckedChange={(checked) => handleSelectProduct(product.id, !!checked)}
                    />
                  </TableCell>
                  <TableCell className="font-medium">
                    <div>
                      <div 
                        className="font-semibold cursor-pointer hover:text-primary"
                        onClick={() => openProductProfile(product)}
                      >
                        {product.name}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {product.code}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {getTypeBadge(product.type)}
                  </TableCell>
                  <TableCell>
                    {(product.categoryName || product.category) && (
                      <Badge variant="outline">{product.categoryName || product.category}</Badge>
                    )}
                  </TableCell>
                  <TableCell className="font-medium">
                    {encryptedProductService.formatPrice(product.unitPrice || product.priceHT)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{product.vatRate || product.tvaRate}%</Badge>
                  </TableCell>
                  <TableCell className="font-medium">
                    {encryptedProductService.formatPrice(encryptedProductService.calculatePriceWithVat(product.unitPrice || product.priceHT, product.vatRate || product.tvaRate))}
                  </TableCell>
                  {tableType === 'product' ? (
                    <>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span>{product.stockQuantity ?? product.stock?.onHand ?? 0}</span>
                          {getStockStatusBadge(product)}
                        </div>
                      </TableCell>
                      <TableCell>
                        {(product.stockAlertThreshold ?? product.stock?.minThreshold) ? (
                          <span className="text-sm">{product.stockAlertThreshold ?? product.stock?.minThreshold}</span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </>
                  ) : null}
                  <TableCell>
                    {product.supplier ? (
                      <span className="text-sm">{product.supplier}</span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-muted-foreground">
                      {new Date(product.updatedAt).toLocaleDateString('fr-FR')}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => openProductProfile(product)}>
                          <Eye className="mr-2 h-4 w-4" />
                          Voir
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openEditForm(product)}>
                          <Edit className="mr-2 h-4 w-4" />
                          Éditer
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                          onClick={() => handleDeleteProduct(product)}
                          className="text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Archiver
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    );
  };

  // Error state
  if (error) {
    return (
      <div className={`py-6 ${className}`}>
        <div className="text-center p-8">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Error Loading Products</h2>
          <p className="text-gray-600 mb-4">{(error as Error)?.message || 'An error occurred'}</p>
          <Button onClick={() => refetch()} variant="outline">
            <RefreshCw className="mr-2 h-4 w-4" />
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  if (isLoading && products.length === 0) {
    return (
      <div className={`space-y-6 ${className}`}>
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-4 w-16 mb-2" />
                <Skeleton className="h-8 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
        
        <Card>
          <CardContent className="p-6">
            <Skeleton className="h-10 w-full mb-4" />
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header Bar */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Articles</h1>
          <p className="text-muted-foreground">
            Gestion du catalogue produits et services
          </p>
        </div>
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setEditingProduct(null)} className="gap-2">
              <Plus className="h-4 w-4" />
              Nouvel article
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingProduct ? 'Modifier l\'article' : 'Nouvel article'}
              </DialogTitle>
            </DialogHeader>
            <ProductForm 
              product={editingProduct} 
              onSave={handleSaveProduct} 
              onCancel={handleCloseForm}
              isOpen={false}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters Bar */}
      <Card>
        <CardContent className="p-6">
          <div className="space-y-4">
            {/* Search Bar - Top Row */}
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Rechercher par nom, code, catégorie ou fournisseur…"
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="pl-10 h-11"
                />
              </div>
              
              {/* View Mode Toggle - Right side of search */}
              <div className="flex gap-2">
                <Button
                  variant={viewMode === 'table' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('table')}
                  className="h-11"
                >
                  <List className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                  className="h-11"
                >
                  <Grid className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Filter Dropdowns - Bottom Row */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground whitespace-nowrap">
                <Filter className="h-4 w-4" />
                <span className="font-medium">Filtres:</span>
              </div>
              
              {/* Type Filter */}
              <Select value={selectedType} onValueChange={(value) => handleFilterChange('type', value)}>
                <SelectTrigger className="flex-1 min-w-0">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous types</SelectItem>
                  <SelectItem value="product">Produits</SelectItem>
                  <SelectItem value="service">Services</SelectItem>
                </SelectContent>
              </Select>
              
              {/* Status Filter */}
              <Select value={selectedStatus} onValueChange={(value) => handleFilterChange('status', value)}>
                <SelectTrigger className="flex-1 min-w-0">
                  <SelectValue placeholder="Statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Actifs</SelectItem>
                  <SelectItem value="inactive">Archivés</SelectItem>
                  <SelectItem value="all">Tous statuts</SelectItem>
                </SelectContent>
              </Select>
              
              {/* Stock Filter */}
              <Select value={stockFilter} onValueChange={(value) => handleFilterChange('stock', value)}>
                <SelectTrigger className="flex-1 min-w-0">
                  <SelectValue placeholder="Stock" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous stocks</SelectItem>
                  <SelectItem value="ok">Stock OK</SelectItem>
                  <SelectItem value="low">Stock bas</SelectItem>
                  <SelectItem value="negative">Rupture</SelectItem>
                </SelectContent>
              </Select>
              
              {/* Category Filter */}
              <Select value={selectedCategory} onValueChange={(value) => handleFilterChange('category', value)}>
                <SelectTrigger className="flex-1 min-w-0">
                  <SelectValue placeholder="Catégorie" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes catégories</SelectItem>
                  {categoriesLoading ? (
                    <SelectItem value="loading" disabled>Chargement...</SelectItem>
                  ) : categories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              {/* Supplier Filter */}
              <Select value={selectedSupplier} onValueChange={(value) => handleFilterChange('supplier', value)}>
                <SelectTrigger className="flex-1 min-w-0">
                  <SelectValue placeholder="Fournisseur" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous fournisseurs</SelectItem>
                  {uniqueSuppliers.map((supplier) => (
                    <SelectItem key={supplier} value={supplier}>
                      {supplier}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Clear Filters Button */}
              {(selectedType !== 'all' || selectedStatus !== 'active' || selectedCategory !== 'all' || 
                selectedSupplier !== 'all' || stockFilter !== 'all' || searchQuery) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedType('all');
                    setSelectedStatus('active');
                    setSelectedCategory('all');
                    setSelectedSupplier('all');
                    setStockFilter('all');
                  }}
                  className="text-muted-foreground hover:text-foreground whitespace-nowrap"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Réinitialiser
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Business Context Warning - Similar to SequentialNumbering */}
      {isSuperadminWithoutBusiness && (
        <Alert variant="destructive" className="border-yellow-500 bg-yellow-50">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Aucune entreprise sélectionnée.</strong>
            {' '}
            En tant que super administrateur, veuillez sélectionner une entreprise dans le menu déroulant en haut à droite pour afficher et gérer les produits.
          </AlertDescription>
        </Alert>
      )}

      {/* Actions Bar */}
      {selectedProducts.size > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">
                {selectedProducts.size} article(s) sélectionné(s)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBulkAction('archive')}
                  className="gap-2"
                >
                  <Archive className="h-4 w-4" />
                  Archiver
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBulkAction('export')}
                  className="gap-2"
                >
                  <Download className="h-4 w-4" />
                  Exporter sélection
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error State */}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{(error as Error)?.message || 'An error occurred'}</AlertDescription>
        </Alert>
      )}

      {/* Products & Services Separate Tables/Grids */}
      {viewMode === 'table' ? (
        <>
          {/* Show loading state */}
          {isLoading && products.length === 0 ? (
            <Card>
              <CardContent className="p-6">
                <Skeleton className="h-10 w-full mb-4" />
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : products.length === 0 ? (
            <Card>
              <CardContent className="p-6">
                <div className="text-center py-12">
                  <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-lg font-medium text-muted-foreground mb-2">
                    Aucun article trouvé
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Essayez d'ajuster vos filtres ou créez un nouvel article
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Products Table */}
              {renderProductTable(productItems, 'Produits', 'product')}
              
              {/* Services Table */}
              {renderProductTable(serviceItems, 'Services', 'service')}
            </>
          )}
        </>
      ) : (
        <>
          {/* Show loading state */}
          {isLoading && products.length === 0 ? (
        <Card>
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <Card key={i}>
                      <CardContent className="p-4">
                        <Skeleton className="h-4 w-20 mb-2" />
                        <Skeleton className="h-6 w-full mb-1" />
                        <Skeleton className="h-4 w-16 mb-3" />
                        <Skeleton className="h-4 w-full mb-2" />
                        <Skeleton className="h-8 w-full" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
              ) : products.length === 0 ? (
            <Card>
              <CardContent className="p-6">
                <div className="text-center py-12">
                  <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-lg font-medium text-muted-foreground mb-2">
                    Aucun article trouvé
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Essayez d'ajuster vos filtres ou créez un nouvel article
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Products Grid */}
              {renderProductGrid(productItems, 'Produits', 'product')}
              
              {/* Services Grid */}
              {renderProductGrid(serviceItems, 'Services', 'service')}
                          </>
                        )}
        </>
      )}

      {/* Product Profile Modal */}
      <Dialog open={isProfileOpen} onOpenChange={setIsProfileOpen}>
        <DialogContent className="sm:max-w-[1000px] max-h-[90vh] overflow-y-auto">
          {selectedProduct && (
            <ProductProfile
              product={selectedProduct}
              onClose={handleCloseProfile}
              onEdit={() => {
                setIsProfileOpen(false);
                openEditForm(selectedProduct);
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Confirmer la suppression
            </DialogTitle>
            <DialogDescription className="pt-4">
              Êtes-vous sûr de vouloir archiver cet article ?
              <div className="mt-4 p-4 bg-muted rounded-lg">
                <p className="font-semibold text-foreground">{productToDelete?.name}</p>
                <p className="text-sm text-muted-foreground mt-1">Code: {productToDelete?.code}</p>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">
                Cette action peut être réversible si l'article est archivé, pas supprimé définitivement.
              </p>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setIsDeleteModalOpen(false);
                setProductToDelete(null);
              }}
            >
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDeleteProduct}
              className="gap-2"
            >
              <Trash2 className="h-4 w-4" />
              Archiver l'article
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Archive Confirmation Modal */}
      <Dialog open={isBulkDeleteModalOpen} onOpenChange={setIsBulkDeleteModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Confirmer l'archivage multiple
            </DialogTitle>
            <DialogDescription className="pt-4">
              Êtes-vous sûr de vouloir archiver {selectedProducts.size} article(s) sélectionné(s) ?
              <div className="mt-4 p-4 bg-muted rounded-lg">
                <p className="text-sm font-medium text-foreground">
                  {selectedProducts.size} article(s) seront archivé(s)
                </p>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">
                Cette action peut être réversible si les articles sont archivés, pas supprimés définitivement.
              </p>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setIsBulkDeleteModalOpen(false)}
            >
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={confirmBulkArchive}
              className="gap-2"
            >
              <Archive className="h-4 w-4" />
              Archiver les articles
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProductsManagement;