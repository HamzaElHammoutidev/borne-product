
import React, { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ProductList from '@/components/product/ProductList';
import ProductCategoryList from '@/components/product/ProductCategoryList';
import { useProduct } from '@/context/ProductContext';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import ProductDialog from '@/components/product/ProductDialog';
import CategoryDialog from '@/components/product/CategoryDialog';

const ProductManagement = () => {
  const { products, categories } = useProduct();
  const [isProductDialogOpen, setIsProductDialogOpen] = useState(false);
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Gestion des Produits et Services</h1>
            <p className="text-muted-foreground">
              Gérez votre catalogue de produits et services, ainsi que les catégories
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={() => setIsProductDialogOpen(true)}
              className="flex items-center"
            >
              <PlusCircle className="mr-2 h-4 w-4" />
              Nouveau Produit
            </Button>
            <Button 
              onClick={() => setIsCategoryDialogOpen(true)}
              variant="outline"
              className="flex items-center"
            >
              <PlusCircle className="mr-2 h-4 w-4" />
              Nouvelle Catégorie
            </Button>
          </div>
        </div>

        <Tabs defaultValue="products" className="space-y-4">
          <TabsList>
            <TabsTrigger value="products">
              Produits et Services ({products.length})
            </TabsTrigger>
            <TabsTrigger value="categories">
              Catégories ({categories.length})
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="products" className="space-y-4">
            <ProductList />
          </TabsContent>
          
          <TabsContent value="categories" className="space-y-4">
            <ProductCategoryList />
          </TabsContent>
        </Tabs>
      </div>

      <ProductDialog 
        open={isProductDialogOpen} 
        onOpenChange={setIsProductDialogOpen} 
      />

      <CategoryDialog 
        open={isCategoryDialogOpen} 
        onOpenChange={setIsCategoryDialogOpen} 
      />
    </DashboardLayout>
  );
};

export default ProductManagement;
