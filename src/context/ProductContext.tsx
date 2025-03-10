
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';

export type ProductType = 'product' | 'service';

export type ProductCategory = {
  id: string;
  name: string;
  description?: string;
};

export type StockMovement = {
  id: string;
  productId: string;
  date: string;
  type: 'in' | 'out' | 'adjustment';
  quantity: number;
  reference?: string;
  referenceType?: 'purchase' | 'sale' | 'return' | 'inventory' | 'initial';
  notes?: string;
  createdAt: Date;
};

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
  isActive: boolean;
  inStock: number;
  minStock?: number;
  unitOfMeasure?: string;
  barcode?: string;
  supplier?: string;
  createdAt: Date;
}

interface ProductContextType {
  products: Product[];
  categories: ProductCategory[];
  stockMovements: StockMovement[];
  addProduct: (product: Omit<Product, 'id' | 'createdAt'>) => Promise<Product>;
  updateProduct: (id: string, product: Partial<Omit<Product, 'id' | 'createdAt'>>) => Promise<Product>;
  toggleProductStatus: (id: string) => Promise<Product>;
  deleteProduct: (id: string) => Promise<void>;
  getProductById: (id: string) => Product | undefined;
  getProductByCode: (code: string) => Product | undefined;
  addCategory: (category: Omit<ProductCategory, 'id'>) => Promise<ProductCategory>;
  updateCategory: (id: string, category: Partial<Omit<ProductCategory, 'id'>>) => Promise<ProductCategory>;
  deleteCategory: (id: string) => Promise<void>;
  getCategoryById: (id: string) => ProductCategory | undefined;
  addStockMovement: (movement: Omit<StockMovement, 'id' | 'createdAt'>) => Promise<StockMovement>;
  getStockMovementsByProductId: (productId: string) => StockMovement[];
  updateStock: (productId: string, quantity: number, type: 'in' | 'out' | 'adjustment', reference?: string, referenceType?: 'purchase' | 'sale' | 'return' | 'inventory' | 'initial', notes?: string) => Promise<void>;
}

const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);
  
  // Load data from localStorage on initial render
  useEffect(() => {
    const storedProducts = localStorage.getItem('products');
    if (storedProducts) {
      try {
        const parsedProducts = JSON.parse(storedProducts, (key, value) => {
          if (key === 'createdAt') return new Date(value);
          return value;
        });
        setProducts(parsedProducts);
      } catch (error) {
        console.error('Error parsing products from localStorage:', error);
        setProducts([]);
      }
    }
    
    const storedCategories = localStorage.getItem('productCategories');
    if (storedCategories) {
      try {
        const parsedCategories = JSON.parse(storedCategories);
        setCategories(parsedCategories);
      } catch (error) {
        console.error('Error parsing product categories from localStorage:', error);
        setCategories([]);
      }
    }
    
    const storedMovements = localStorage.getItem('stockMovements');
    if (storedMovements) {
      try {
        const parsedMovements = JSON.parse(storedMovements, (key, value) => {
          if (key === 'createdAt') return new Date(value);
          return value;
        });
        setStockMovements(parsedMovements);
      } catch (error) {
        console.error('Error parsing stock movements from localStorage:', error);
        setStockMovements([]);
      }
    }
  }, []);
  
  // Save data to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('products', JSON.stringify(products));
  }, [products]);
  
  useEffect(() => {
    localStorage.setItem('productCategories', JSON.stringify(categories));
  }, [categories]);
  
  useEffect(() => {
    localStorage.setItem('stockMovements', JSON.stringify(stockMovements));
  }, [stockMovements]);

  const addProduct = async (productData: Omit<Product, 'id' | 'createdAt'>): Promise<Product> => {
    try {
      // Check if product code already exists
      const existingProduct = products.find(p => p.code === productData.code);
      if (existingProduct) {
        throw new Error('Un produit avec ce code existe déjà');
      }
      
      const newProduct: Product = {
        id: Date.now().toString(),
        createdAt: new Date(),
        ...productData,
      };
      
      setProducts(prev => [...prev, newProduct]);
      
      // If it's a product (not a service) and has initial stock, create an initial stock movement
      if (productData.type === 'product' && productData.inStock > 0) {
        await updateStock(
          newProduct.id,
          productData.inStock,
          'in',
          'Initial stock',
          'initial',
          'Initial stock when creating product'
        );
      }
      
      toast({
        title: "Produit créé",
        description: `Le produit ${productData.name} a été créé avec succès.`,
      });
      
      return newProduct;
    } catch (error) {
      console.error('Error adding product:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: error instanceof Error ? error.message : "Impossible de créer le produit.",
      });
      throw error;
    }
  };

  const updateProduct = async (
    id: string, 
    productData: Partial<Omit<Product, 'id' | 'createdAt'>>
  ): Promise<Product> => {
    try {
      // Check if updating the code and if it already exists
      if (productData.code) {
        const existingProduct = products.find(p => p.code === productData.code && p.id !== id);
        if (existingProduct) {
          throw new Error('Un produit avec ce code existe déjà');
        }
      }
      
      let updatedProduct: Product | undefined;
      
      setProducts(prev => 
        prev.map(product => {
          if (product.id === id) {
            updatedProduct = { ...product, ...productData };
            return updatedProduct;
          }
          return product;
        })
      );
      
      if (!updatedProduct) {
        throw new Error('Produit non trouvé');
      }
      
      toast({
        title: "Produit mis à jour",
        description: `Le produit ${updatedProduct.name} a été mis à jour avec succès.`,
      });
      
      return updatedProduct;
    } catch (error) {
      console.error('Error updating product:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: error instanceof Error ? error.message : "Impossible de mettre à jour le produit.",
      });
      throw error;
    }
  };

  const toggleProductStatus = async (id: string): Promise<Product> => {
    try {
      const product = products.find(p => p.id === id);
      
      if (!product) {
        throw new Error('Produit non trouvé');
      }
      
      const updatedProduct = await updateProduct(id, { isActive: !product.isActive });
      
      toast({
        title: updatedProduct.isActive ? "Produit activé" : "Produit désactivé",
        description: `Le produit ${updatedProduct.name} a été ${updatedProduct.isActive ? 'activé' : 'désactivé'} avec succès.`,
      });
      
      return updatedProduct;
    } catch (error) {
      console.error('Error toggling product status:', error);
      throw error;
    }
  };

  const deleteProduct = async (id: string): Promise<void> => {
    try {
      const productToDelete = products.find(product => product.id === id);
      
      if (!productToDelete) {
        throw new Error('Produit non trouvé');
      }
      
      // Check if product has stock movements
      const hasMovements = stockMovements.some(movement => movement.productId === id);
      
      if (hasMovements) {
        // Instead of deleting, set to inactive
        await toggleProductStatus(id);
        
        toast({
          title: "Produit archivé",
          description: `Le produit ${productToDelete.name} a des mouvements de stock et ne peut pas être supprimé. Il a été désactivé à la place.`,
        });
        
        return;
      }
      
      setProducts(prev => prev.filter(product => product.id !== id));
      
      toast({
        title: "Produit supprimé",
        description: `Le produit ${productToDelete.name} a été supprimé avec succès.`,
      });
    } catch (error) {
      console.error('Error deleting product:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: error instanceof Error ? error.message : "Impossible de supprimer le produit.",
      });
      throw error;
    }
  };

  const getProductById = (id: string): Product | undefined => {
    return products.find(product => product.id === id);
  };

  const getProductByCode = (code: string): Product | undefined => {
    return products.find(product => product.code === code);
  };

  // Category management
  const addCategory = async (categoryData: Omit<ProductCategory, 'id'>): Promise<ProductCategory> => {
    try {
      // Check if category name already exists
      const existingCategory = categories.find(c => c.name.toLowerCase() === categoryData.name.toLowerCase());
      if (existingCategory) {
        throw new Error('Une catégorie avec ce nom existe déjà');
      }
      
      const newCategory: ProductCategory = {
        id: Date.now().toString(),
        ...categoryData,
      };
      
      setCategories(prev => [...prev, newCategory]);
      
      toast({
        title: "Catégorie créée",
        description: `La catégorie ${categoryData.name} a été créée avec succès.`,
      });
      
      return newCategory;
    } catch (error) {
      console.error('Error adding category:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: error instanceof Error ? error.message : "Impossible de créer la catégorie.",
      });
      throw error;
    }
  };

  const updateCategory = async (
    id: string, 
    categoryData: Partial<Omit<ProductCategory, 'id'>>
  ): Promise<ProductCategory> => {
    try {
      // Check if updating the name and if it already exists
      if (categoryData.name) {
        const existingCategory = categories.find(c => 
          c.name.toLowerCase() === categoryData.name?.toLowerCase() && c.id !== id
        );
        if (existingCategory) {
          throw new Error('Une catégorie avec ce nom existe déjà');
        }
      }
      
      let updatedCategory: ProductCategory | undefined;
      
      setCategories(prev => 
        prev.map(category => {
          if (category.id === id) {
            updatedCategory = { ...category, ...categoryData };
            return updatedCategory;
          }
          return category;
        })
      );
      
      if (!updatedCategory) {
        throw new Error('Catégorie non trouvée');
      }
      
      toast({
        title: "Catégorie mise à jour",
        description: `La catégorie ${updatedCategory.name} a été mise à jour avec succès.`,
      });
      
      return updatedCategory;
    } catch (error) {
      console.error('Error updating category:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: error instanceof Error ? error.message : "Impossible de mettre à jour la catégorie.",
      });
      throw error;
    }
  };

  const deleteCategory = async (id: string): Promise<void> => {
    try {
      const categoryToDelete = categories.find(category => category.id === id);
      
      if (!categoryToDelete) {
        throw new Error('Catégorie non trouvée');
      }
      
      // Check if any products are using this category
      const productsUsingCategory = products.filter(product => product.categoryId === id);
      
      if (productsUsingCategory.length > 0) {
        throw new Error(`Cette catégorie est utilisée par ${productsUsingCategory.length} produit(s) et ne peut pas être supprimée.`);
      }
      
      setCategories(prev => prev.filter(category => category.id !== id));
      
      toast({
        title: "Catégorie supprimée",
        description: `La catégorie ${categoryToDelete.name} a été supprimée avec succès.`,
      });
    } catch (error) {
      console.error('Error deleting category:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: error instanceof Error ? error.message : "Impossible de supprimer la catégorie.",
      });
      throw error;
    }
  };

  const getCategoryById = (id: string): ProductCategory | undefined => {
    return categories.find(category => category.id === id);
  };

  // Stock movement management
  const addStockMovement = async (
    movementData: Omit<StockMovement, 'id' | 'createdAt'>
  ): Promise<StockMovement> => {
    try {
      const newMovement: StockMovement = {
        id: Date.now().toString(),
        createdAt: new Date(),
        ...movementData,
      };
      
      setStockMovements(prev => [...prev, newMovement]);
      
      return newMovement;
    } catch (error) {
      console.error('Error adding stock movement:', error);
      throw error;
    }
  };

  const getStockMovementsByProductId = (productId: string): StockMovement[] => {
    return stockMovements.filter(movement => movement.productId === productId);
  };

  const updateStock = async (
    productId: string,
    quantity: number,
    type: 'in' | 'out' | 'adjustment',
    reference?: string,
    referenceType?: 'purchase' | 'sale' | 'return' | 'inventory' | 'initial',
    notes?: string
  ): Promise<void> => {
    try {
      const product = getProductById(productId);
      
      if (!product) {
        throw new Error('Produit non trouvé');
      }
      
      // If it's a service, we don't update stock
      if (product.type === 'service') {
        return;
      }
      
      // Calculate new stock based on movement type
      let newStockQuantity = product.inStock;
      
      if (type === 'in') {
        newStockQuantity += quantity;
      } else if (type === 'out') {
        newStockQuantity -= quantity;
      } else if (type === 'adjustment') {
        newStockQuantity = quantity; // Set directly to the new value
      }
      
      // Check if stock would go negative and product has a policy against it
      if (newStockQuantity < 0) {
        // For now, we allow negative stock but show a warning
        toast({
          variant: "warning",
          title: "Stock négatif",
          description: `Le stock du produit ${product.name} est désormais négatif (${newStockQuantity}).`,
        });
      }
      
      // Update product stock
      await updateProduct(productId, { inStock: newStockQuantity });
      
      // Create stock movement record
      await addStockMovement({
        productId,
        date: new Date().toISOString().split('T')[0],
        type,
        quantity,
        reference,
        referenceType,
        notes,
      });
      
      // Check if stock is below minimum threshold
      if (product.minStock !== undefined && newStockQuantity < product.minStock) {
        toast({
          variant: "warning",
          title: "Stock bas",
          description: `Le stock du produit ${product.name} est désormais en dessous du seuil minimum (${newStockQuantity}/${product.minStock}).`,
        });
      }
    } catch (error) {
      console.error('Error updating stock:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: error instanceof Error ? error.message : "Impossible de mettre à jour le stock.",
      });
      throw error;
    }
  };

  return (
    <ProductContext.Provider 
      value={{ 
        products, 
        categories,
        stockMovements,
        addProduct, 
        updateProduct,
        toggleProductStatus,
        deleteProduct,
        getProductById,
        getProductByCode,
        addCategory,
        updateCategory,
        deleteCategory,
        getCategoryById,
        addStockMovement,
        getStockMovementsByProductId,
        updateStock
      }}
    >
      {children}
    </ProductContext.Provider>
  );
};

export const useProduct = () => {
  const context = useContext(ProductContext);
  
  if (context === undefined) {
    throw new Error('useProduct must be used within a ProductProvider');
  }
  
  return context;
};
