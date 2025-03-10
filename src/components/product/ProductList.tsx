
import React, { useState } from 'react';
import { useProduct, Product } from '@/context/ProductContext';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  MoreHorizontal, 
  Edit, 
  Trash2, 
  EyeOff, 
  Eye, 
  PackageCheck, 
  Package
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import ProductDialog from './ProductDialog';
import StockMovementDialog from './StockMovementDialog';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const ProductList = () => {
  const { products, toggleProductStatus, deleteProduct, categories } = useProduct();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [stockProduct, setStockProduct] = useState<Product | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isStockDialogOpen, setIsStockDialogOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);

  // Filter and sort products
  const filteredProducts = products
    .filter(product => 
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.description?.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      // Sort by active status first, then by name
      if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setIsDialogOpen(true);
  };

  const handleManageStock = (product: Product) => {
    if (product.type === 'service') {
      toast({
        variant: "info",
        title: "Gestion de stock",
        description: "Les services n'ont pas de gestion de stock.",
      });
      return;
    }
    
    setStockProduct(product);
    setIsStockDialogOpen(true);
  };

  const handleToggleStatus = async (product: Product) => {
    try {
      await toggleProductStatus(product.id);
    } catch (error) {
      console.error('Error toggling product status:', error);
    }
  };

  const handleDelete = (product: Product) => {
    setProductToDelete(product);
  };

  const confirmDelete = async () => {
    if (!productToDelete) return;
    
    try {
      await deleteProduct(productToDelete.id);
      setProductToDelete(null);
    } catch (error) {
      console.error('Error deleting product:', error);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(amount);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Input
          placeholder="Rechercher un produit ou service..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-sm"
        />
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[80px]">Code</TableHead>
              <TableHead>Nom</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Catégorie</TableHead>
              <TableHead className="text-right">Prix de vente</TableHead>
              <TableHead className="text-right">TVA</TableHead>
              <TableHead className="text-center">Stock</TableHead>
              <TableHead className="text-center">Statut</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredProducts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="h-24 text-center">
                  Aucun produit trouvé
                </TableCell>
              </TableRow>
            ) : (
              filteredProducts.map((product) => {
                const category = categories.find(c => c.id === product.categoryId);
                
                return (
                  <TableRow key={product.id} className={!product.isActive ? "opacity-60" : ""}>
                    <TableCell className="font-medium">{product.code}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{product.name}</div>
                        {product.description && (
                          <div className="text-xs text-muted-foreground truncate max-w-xs">
                            {product.description}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {product.type === 'product' ? (
                        <Badge variant="outline" className="flex items-center gap-1 w-fit">
                          <PackageCheck className="h-3 w-3" />
                          Produit
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="flex items-center gap-1 w-fit">
                          <Package className="h-3 w-3" />
                          Service
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>{category?.name || '—'}</TableCell>
                    <TableCell className="text-right">{formatCurrency(product.sellingPrice)}</TableCell>
                    <TableCell className="text-right">{product.vatRate}%</TableCell>
                    <TableCell className="text-center">
                      {product.type === 'product' ? (
                        <div className={`font-medium ${product.inStock <= 0 ? 'text-destructive' : ''}`}>
                          {product.inStock}
                          {product.minStock && product.inStock <= product.minStock && (
                            <span className="ml-1 text-xs text-warning">⚠️</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">N/A</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {product.isActive ? (
                        <Badge variant="success" className="gap-1">
                          <Eye className="h-3 w-3" />
                          Actif
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="gap-1">
                          <EyeOff className="h-3 w-3" />
                          Inactif
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Actions</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-white">
                          <DropdownMenuItem onClick={() => handleEdit(product)}>
                            <Edit className="mr-2 h-4 w-4" />
                            Modifier
                          </DropdownMenuItem>
                          
                          {product.type === 'product' && (
                            <DropdownMenuItem onClick={() => handleManageStock(product)}>
                              <PackageCheck className="mr-2 h-4 w-4" />
                              Gestion Stock
                            </DropdownMenuItem>
                          )}
                          
                          <DropdownMenuItem onClick={() => handleToggleStatus(product)}>
                            {product.isActive ? (
                              <>
                                <EyeOff className="mr-2 h-4 w-4" />
                                Désactiver
                              </>
                            ) : (
                              <>
                                <Eye className="mr-2 h-4 w-4" />
                                Activer
                              </>
                            )}
                          </DropdownMenuItem>
                          
                          <DropdownMenuItem 
                            onClick={() => handleDelete(product)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Edit Product Dialog */}
      {editingProduct && (
        <ProductDialog 
          open={isDialogOpen} 
          onOpenChange={setIsDialogOpen}
          product={editingProduct}
        />
      )}

      {/* Stock Management Dialog */}
      {stockProduct && (
        <StockMovementDialog
          open={isStockDialogOpen}
          onOpenChange={setIsStockDialogOpen}
          product={stockProduct}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!productToDelete} onOpenChange={(open) => !open && setProductToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Êtes-vous sûr de vouloir supprimer ce produit ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action ne peut pas être annulée. Cela supprimera définitivement {productToDelete?.name}.
              {productToDelete?.type === 'product' && productToDelete?.inStock > 0 && (
                <div className="mt-2 text-destructive">
                  ⚠️ Ce produit a du stock ({productToDelete.inStock}). La suppression affectera votre inventaire.
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ProductList;
