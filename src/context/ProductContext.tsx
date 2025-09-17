
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';

// Types
export interface ProductCategory {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export type ProductType = 'product' | 'service';

export interface Product {
  id: string;
  code: string;
  name: string;
  type: ProductType;
  categoryId?: string;
  description?: string;
  sellingPrice: number;
  costPrice: number;
  vatRate: number;
  inStock: number;
  lowStockThreshold?: number;
  isActive: boolean;
  barcode?: string;
  unit?: string;
  supplier?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  quantity: number;
  direction: 'in' | 'out';
  source: string;
  reason: 'purchase' | 'sale' | 'return' | 'adjustment' | 'other';
  notes?: string;
  createdAt: string;
}

interface ProductContextType {
  products: Product[];
  categories: ProductCategory[];
  stockMovements: StockMovement[];
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Product>;
  updateProduct: (id: string, product: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  addCategory: (category: Omit<ProductCategory, 'id' | 'createdAt' | 'updatedAt'>) => Promise<ProductCategory>;
  updateCategory: (id: string, category: Partial<ProductCategory>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  addStockMovement: (movement: Omit<StockMovement, 'id' | 'createdAt'>) => Promise<void>;
  updateStock: (
    productId: string,
    quantity: number,
    direction: 'in' | 'out',
    source: string,
    reason: 'purchase' | 'sale' | 'return' | 'adjustment' | 'other',
    notes?: string
  ) => Promise<void>;
  getProductById: (id: string) => Product | undefined;
  getCategoryById: (id: string) => ProductCategory | undefined;
  getProductsByCategory: (categoryId: string) => Product[];
  getStockMovementsByProduct: (productId: string) => StockMovement[];
}

const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);
  const { toast: useToastHook } = useToast();

  useEffect(() => {
    // Load data from localStorage on component mount
    const loadData = () => {
      try {
        const savedProducts = localStorage.getItem('products');
        const savedCategories = localStorage.getItem('productCategories');
        const savedStockMovements = localStorage.getItem('stockMovements');

        if (savedProducts) {
          setProducts(JSON.parse(savedProducts));
        }
        if (savedCategories) {
          setCategories(JSON.parse(savedCategories));
        }
        if (savedStockMovements) {
          setStockMovements(JSON.parse(savedStockMovements));
        }
      } catch (error) {
        console.error('Error loading product data:', error);
        useToastHook({
          variant: "destructive",
          title: "Erreur de chargement",
          description: "Impossible de charger les produits et services",
        });
      }
    };

    loadData();
  }, [useToastHook]);

  // Save data to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('productCategories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('stockMovements', JSON.stringify(stockMovements));
  }, [stockMovements]);

  const addProduct = async (productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product> => {
    try {
      const timestamp = new Date().toISOString();
      const newProduct: Product = {
        ...productData,
        id: uuidv4(),
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      setProducts(prevProducts => [...prevProducts, newProduct]);
      
      toast.success("Produit ajouté avec succès");
      return newProduct;
    } catch (error) {
      console.error('Error adding product:', error);
      toast.error("Erreur lors de l'ajout du produit");
      throw error;
    }
  };

  const updateProduct = async (id: string, productData: Partial<Product>): Promise<void> => {
    try {
      setProducts(prevProducts => 
        prevProducts.map(product => 
          product.id === id 
            ? { 
                ...product, 
                ...productData, 
                updatedAt: new Date().toISOString() 
              } 
            : product
        )
      );
      
      toast.success("Produit mis à jour avec succès");
    } catch (error) {
      console.error('Error updating product:', error);
      toast.error("Erreur lors de la mise à jour du produit");
      throw error;
    }
  };

  const deleteProduct = async (id: string): Promise<void> => {
    try {
      // Check if product is used in any stock movements
      const hasMovements = stockMovements.some(movement => movement.productId === id);
      
      if (hasMovements) {
        // Instead of deleting, mark as inactive
        await updateProduct(id, { isActive: false });
        toast.success("Le produit a été désactivé car il a des mouvements de stock");
        return;
      }
      
      setProducts(prevProducts => prevProducts.filter(product => product.id !== id));
      toast.success("Produit supprimé avec succès");
    } catch (error) {
      console.error('Error deleting product:', error);
      toast.error("Erreur lors de la suppression du produit");
      throw error;
    }
  };

  const addCategory = async (categoryData: Omit<ProductCategory, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProductCategory> => {
    try {
      const timestamp = new Date().toISOString();
      const newCategory: ProductCategory = {
        ...categoryData,
        id: uuidv4(),
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      setCategories(prevCategories => [...prevCategories, newCategory]);
      
      toast.success("Catégorie ajoutée avec succès");
      return newCategory;
    } catch (error) {
      console.error('Error adding category:', error);
      toast.error("Erreur lors de l'ajout de la catégorie");
      throw error;
    }
  };

  const updateCategory = async (id: string, categoryData: Partial<ProductCategory>): Promise<void> => {
    try {
      setCategories(prevCategories => 
        prevCategories.map(category => 
          category.id === id 
            ? { 
                ...category, 
                ...categoryData, 
                updatedAt: new Date().toISOString() 
              } 
            : category
        )
      );
      
      toast.success("Catégorie mise à jour avec succès");
    } catch (error) {
      console.error('Error updating category:', error);
      toast.error("Erreur lors de la mise à jour de la catégorie");
      throw error;
    }
  };

  const deleteCategory = async (id: string): Promise<void> => {
    try {
      // Check if category is used by any products
      const hasProducts = products.some(product => product.categoryId === id);
      
      if (hasProducts) {
        throw new Error("Cette catégorie est utilisée par des produits et ne peut pas être supprimée");
      }
      
      setCategories(prevCategories => prevCategories.filter(category => category.id !== id));
      toast.success("Catégorie supprimée avec succès");
    } catch (error) {
      console.error('Error deleting category:', error);
      toast.error(error instanceof Error ? error.message : "Erreur lors de la suppression de la catégorie");
      throw error;
    }
  };

  const addStockMovement = async (movementData: Omit<StockMovement, 'id' | 'createdAt'>): Promise<void> => {
    try {
      const newMovement: StockMovement = {
        ...movementData,
        id: uuidv4(),
        createdAt: new Date().toISOString(),
      };

      setStockMovements(prevMovements => [...prevMovements, newMovement]);
      
      // Update product stock
      const product = products.find(p => p.id === movementData.productId);
      
      if (product) {
        const newStock = movementData.direction === 'in' 
          ? product.inStock + movementData.quantity
          : product.inStock - movementData.quantity;
        
        await updateProduct(product.id, { inStock: newStock });
        
        // Check for low stock alert
        if (product.lowStockThreshold && newStock <= product.lowStockThreshold) {
          useToastHook({
            variant: "destructive",
            title: "Alerte de stock",
            description: `${product.name} est en stock bas (${newStock})`
          });
        }
      }
    } catch (error) {
      console.error('Error adding stock movement:', error);
      toast.error("Erreur lors de l'ajout du mouvement de stock");
      throw error;
    }
  };

  const updateStock = async (
    productId: string,
    quantity: number,
    direction: 'in' | 'out',
    source: string,
    reason: 'purchase' | 'sale' | 'return' | 'adjustment' | 'other',
    notes?: string
  ): Promise<void> => {
    try {
      const product = products.find(p => p.id === productId);
      
      if (!product) {
        throw new Error("Produit non trouvé");
      }
      
      if (product.type !== 'product') {
        throw new Error("Ce n'est pas un produit physique. La gestion de stock n'est pas applicable.");
      }
      
      // Check if we have enough stock for outgoing movement
      if (direction === 'out' && product.inStock < quantity) {
        useToastHook({
          variant: "destructive",
          title: "Stock insuffisant",
          description: `Le stock actuel (${product.inStock}) est inférieur à la quantité demandée (${quantity})`
        });
        throw new Error("Stock insuffisant");
      }
      
      await addStockMovement({
        productId,
        quantity,
        direction,
        source,
        reason,
        notes
      });
      
      toast.success(`Mouvement de stock enregistré pour ${product.name}`);
    } catch (error) {
      console.error('Error updating stock:', error);
      toast.error(error instanceof Error ? error.message : "Erreur lors de la mise à jour du stock");
      throw error;
    }
  };

  const getProductById = (id: string): Product | undefined => {
    return products.find(product => product.id === id);
  };

  const getCategoryById = (id: string): ProductCategory | undefined => {
    return categories.find(category => category.id === id);
  };

  const getProductsByCategory = (categoryId: string): Product[] => {
    return products.filter(product => product.categoryId === categoryId);
  };

  const getStockMovementsByProduct = (productId: string): StockMovement[] => {
    return stockMovements
      .filter(movement => movement.productId === productId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  };

  return (
    <ProductContext.Provider value={{
      products,
      categories,
      stockMovements,
      addProduct,
      updateProduct,
      deleteProduct,
      addCategory,
      updateCategory,
      deleteCategory,
      addStockMovement,
      updateStock,
      getProductById,
      getCategoryById,
      getProductsByCategory,
      getStockMovementsByProduct,
    }}>
      {children}
    </ProductContext.Provider>
  );
};

export const useProduct = (): ProductContextType => {
  const context = useContext(ProductContext);
  if (context === undefined) {
    throw new Error('useProduct must be used within a ProductProvider');
  }
  return context;
};
