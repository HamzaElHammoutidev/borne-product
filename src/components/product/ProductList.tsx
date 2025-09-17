
import React, { useState } from 'react';
import { useProduct, Product, StockMovement } from '@/context/ProductContext';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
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
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Edit, Trash, Package, ArrowDown, ArrowUp } from 'lucide-react';
import ProductDialog from './ProductDialog';
import StockMovementDialog from './StockMovementDialog';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const ProductList = () => {
  const { products, categories, stockMovements, deleteProduct } = useProduct();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isProductDialogOpen, setIsProductDialogOpen] = useState(false);
  const [isStockMovementDialogOpen, setIsStockMovementDialogOpen] = useState(false);
  const [stockDirection, setStockDirection] = useState<'in' | 'out'>('in');
  const [showDeleteAlert, setShowDeleteAlert] = useState(false);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);
  const [showStockHistory, setShowStockHistory] = useState<string | null>(null);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(amount);
  };

  const handleEdit = (product: Product) => {
    setSelectedProduct(product);
    setIsProductDialogOpen(true);
  };

  const handleAddStock = (product: Product) => {
    setSelectedProduct(product);
    setStockDirection('in');
    setIsStockMovementDialogOpen(true);
  };

  const handleRemoveStock = (product: Product) => {
    setSelectedProduct(product);
    setStockDirection('out');
    setIsStockMovementDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    setProductToDelete(id);
    setShowDeleteAlert(true);
  };

  const confirmDelete = async () => {
    if (productToDelete) {
      try {
        await deleteProduct(productToDelete);
        toast.success('Produit supprimé avec succès');
      } catch (error) {
        toast("Impossible de supprimer ce produit", {
          description: error instanceof Error ? error.message : "Une erreur est survenue",
        });
      }
      setProductToDelete(null);
    }
    setShowDeleteAlert(false);
  };

  const toggleStockHistory = (productId: string) => {
    if (showStockHistory === productId) {
      setShowStockHistory(null);
    } else {
      setShowStockHistory(productId);
    }
  };

  const getProductStockMovements = (productId: string): StockMovement[] => {
    return stockMovements
      .filter(movement => movement.productId === productId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  };

  const getReasonLabel = (reason: string): string => {
    const reasons: Record<string, string> = {
      purchase: 'Achat',
      sale: 'Vente',
      return: 'Retour',
      adjustment: 'Ajustement',
      other: 'Autre'
    };
    return reasons[reason] || reason;
  };

  return (
    <div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Nom</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Catégorie</TableHead>
              <TableHead className="text-right">Prix vente HT</TableHead>
              <TableHead className="text-right">TVA</TableHead>
              <TableHead className="text-right">Stock</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                  Aucun produit ou service disponible. Ajoutez-en un pour commencer.
                </TableCell>
              </TableRow>
            ) : (
              products.map(product => (
                <React.Fragment key={product.id}>
                  <TableRow className={!product.isActive ? "opacity-50" : ""}>
                    <TableCell>{product.code}</TableCell>
                    <TableCell>
                      <div className="font-medium">{product.name}</div>
                      {!product.isActive && (
                        <Badge variant="outline">Inactif</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={product.type === 'product' ? 'default' : 'secondary'}>
                        {product.type === 'product' ? 'Produit' : 'Service'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {product.categoryId ? (
                        categories.find(c => c.id === product.categoryId)?.name || '-'
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(product.sellingPrice)}
                    </TableCell>
                    <TableCell className="text-right">
                      {product.vatRate}%
                    </TableCell>
                    <TableCell className="text-right">
                      {product.type === 'product' ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleStockHistory(product.id)}
                          className={product.inStock <= (product.lowStockThreshold || 0) && product.inStock > 0 
                            ? "text-amber-600" 
                            : product.inStock <= 0 
                              ? "text-red-600" 
                              : ""}
                        >
                          {product.inStock} {product.unit || 'unité(s)'}
                        </Button>
                      ) : (
                        <span className="text-muted-foreground">N/A</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => handleEdit(product)}>
                            <Edit className="mr-2 h-4 w-4" />
                            Modifier
                          </DropdownMenuItem>
                          {product.type === 'product' && (
                            <>
                              <DropdownMenuItem onClick={() => handleAddStock(product)}>
                                <ArrowDown className="mr-2 h-4 w-4" />
                                Entrée de stock
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleRemoveStock(product)}>
                                <ArrowUp className="mr-2 h-4 w-4" />
                                Sortie de stock
                              </DropdownMenuItem>
                            </>
                          )}
                          <DropdownMenuItem onClick={() => handleDelete(product.id)}>
                            <Trash className="mr-2 h-4 w-4" />
                            Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                  {showStockHistory === product.id && product.type === 'product' && (
                    <TableRow>
                      <TableCell colSpan={8} className="bg-muted/50 p-0">
                        <div className="p-4">
                          <h4 className="mb-2 font-medium flex items-center">
                            <Package className="mr-2 h-4 w-4" />
                            Historique des mouvements de stock
                          </h4>
                          <div className="rounded border bg-card">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Date</TableHead>
                                  <TableHead>Type</TableHead>
                                  <TableHead>Quantité</TableHead>
                                  <TableHead>Source</TableHead>
                                  <TableHead>Raison</TableHead>
                                  <TableHead>Notes</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {getProductStockMovements(product.id).length === 0 ? (
                                  <TableRow>
                                    <TableCell colSpan={6} className="text-center py-4 text-muted-foreground">
                                      Aucun mouvement de stock enregistré
                                    </TableCell>
                                  </TableRow>
                                ) : (
                                  getProductStockMovements(product.id).map(movement => (
                                    <TableRow key={movement.id}>
                                      <TableCell>
                                        {format(new Date(movement.createdAt), 'PPP', { locale: fr })}
                                      </TableCell>
                                      <TableCell>
                                        <Badge variant={movement.direction === 'in' ? 'default' : 'outline'}>
                                          {movement.direction === 'in' ? 'Entrée' : 'Sortie'}
                                        </Badge>
                                      </TableCell>
                                      <TableCell>
                                        {movement.quantity} {product.unit || 'unité(s)'}
                                      </TableCell>
                                      <TableCell>{movement.source}</TableCell>
                                      <TableCell>{getReasonLabel(movement.reason)}</TableCell>
                                      <TableCell>{movement.notes || '-'}</TableCell>
                                    </TableRow>
                                  ))
                                )}
                              </TableBody>
                            </Table>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <ProductDialog
        open={isProductDialogOpen}
        onOpenChange={setIsProductDialogOpen}
        productToEdit={selectedProduct}
      />

      <StockMovementDialog
        open={isStockMovementDialogOpen}
        onOpenChange={setIsStockMovementDialogOpen}
        product={selectedProduct}
        direction={stockDirection}
      />

      <AlertDialog open={showDeleteAlert} onOpenChange={setShowDeleteAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Êtes-vous sûr ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action ne peut pas être annulée. Le produit sera définitivement supprimé de la base de données.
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
