import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { 
  Product, 
  CreateProductInput, 
  UpdateProductInput,
  ProductFilters,
  ProductSearchResult,
  StockAdjustmentInput,
  BulkActionInput
} from '../types/product';
import encryptedProductService from '../services/encryptedProductService';
import { ProductStats } from '../services/productService';
import storage from '../../lib/storage';
import { useCallback } from 'react';
import userDataService from '../services/userDataService';
import { 
  CACHE_TIMES, 
  RETRY_CONFIG, 
  CACHE_KEYS, 
  CACHE_METRICS 
} from '../config/cacheConfig';

// Use centralized cache configuration
const QUERY_KEYS = {
  all: ['products'] as const,
  lists: () => [...QUERY_KEYS.all, 'list'] as const,
  list: (filters: ProductFilters) => [...QUERY_KEYS.lists(), filters] as const,
  details: () => [...QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...QUERY_KEYS.details(), id] as const,
  stats: (enterpriseId?: string) => [...QUERY_KEYS.all, 'stats', enterpriseId] as const,
  search: (query: string, filters: ProductFilters) => [...QUERY_KEYS.all, 'search', query, filters] as const,
  categories: () => [...QUERY_KEYS.all, 'categories'] as const,
  stockMovements: (productId: string) => [...QUERY_KEYS.detail(productId), 'stock-movements'] as const,
};

// Use centralized storage keys
const STORAGE_KEYS = {
  productList: (enterpriseId?: string) => enterpriseId ? `products_list_${enterpriseId}` : 'products_list',
  productDetail: (id: string) => `product_${id}`,
  productStats: (enterpriseId?: string) => enterpriseId ? `product_stats_${enterpriseId}` : 'product_stats',
  draftProduct: 'draft_product',
  editProduct: (id: string) => `edit_product_${id}`,
};

/**
 * Options interface for useProducts hook
 */
interface UseProductsOptions {
  staleTime?: number;
  enterpriseId?: string;
}

/**
 * Custom hook for retrieving and managing products using React Query with pagination support
 */
export const useProducts = (filters: ProductFilters = {}, options: UseProductsOptions = { staleTime: 1000 * 60 * 5 }) => {
  const queryClient = useQueryClient();
  
  // Enhanced products query with better caching and error handling
  const productsQuery = useQuery({
    queryKey: QUERY_KEYS.list(filters),
    queryFn: async (): Promise<ProductSearchResult> => {
      try {
        let response: ProductSearchResult;
        
        if (filters.enterpriseId) {
          // For superadmin users with specific enterprise selection
          response = await encryptedProductService.getProductsByEnterprise(filters.enterpriseId, filters);
        } else {
          // Check if we have a valid enterpriseId before calling the service
          const hasValidEnterpriseId = userDataService.hasValidEnterpriseId();
          
          if (!hasValidEnterpriseId) {
            console.warn('No valid enterpriseId available, returning empty response');
            return {
              items: [],
              page: 1,
              size: filters.size || 20,
              total: 0,
              totalPages: 0,
            };
          }
          
          response = await encryptedProductService.getProducts(filters);
        }
        
        // Enhanced caching strategy - cache both individual products and the list
        const cacheKey = STORAGE_KEYS.productList(filters.enterpriseId);
        storage.setItem(cacheKey, response.items, { 
          encrypt: true, 
          expiry: CACHE_TIMES.STORAGE_EXPIRY.CLIENT_DATA
        });
        
        // Cache individual products for faster detail access
        response.items.forEach(product => {
          storage.setItem(STORAGE_KEYS.productDetail(product.id), product, { 
            encrypt: true,
            expiry: CACHE_TIMES.STORAGE_EXPIRY.CLIENT_DATA
          });
        });
        
        // Track cache performance
        CACHE_METRICS.trackCacheHit(cacheKey, 'network');
        
        return response;
      } catch (error) {
        console.error('Error fetching products:', error);
        
        // Enhanced fallback strategy
        const cacheKey = STORAGE_KEYS.productList(filters.enterpriseId);
        const cachedProducts = storage.getItem<Product[]>(cacheKey, { encrypt: true });
        
        if (cachedProducts) {
          console.log('Using cached products due to fetch error');
          CACHE_METRICS.trackCacheHit(cacheKey, 'storage');
          return {
            items: cachedProducts,
            page: 1,
            size: filters.size || 20,
            total: cachedProducts.length,
            totalPages: 1,
          };
        }
        
        // Return empty response as fallback
        return {
          items: [],
          page: 1,
          size: filters.size || 20,
          total: 0,
          totalPages: 0,
        };
      }
    },
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_LIST,
    gcTime: CACHE_TIMES.GC_TIMES.CLIENT_LIST,
    ...RETRY_CONFIG,
    // Enable query if we have enterpriseId (for superadmin) or valid enterpriseId (for regular users)
    enabled: filters.enterpriseId ? true : userDataService.hasValidEnterpriseId(),
    // Refetch on window focus for fresh data
    refetchOnWindowFocus: true,
    // Refetch on reconnect
    refetchOnReconnect: true,
  });

  // Enhanced create product mutation with optimistic updates
  const createProductMutation = useMutation({
    mutationFn: (product: CreateProductInput) => {
      return encryptedProductService.createProduct(product);
    },
    onMutate: async (newProduct) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.lists() });

      // Snapshot the previous value
      const previousProducts = queryClient.getQueryData<ProductSearchResult>(QUERY_KEYS.list(filters));

      // Optimistically update the cache with a temporary product
      const optimisticProduct: Product = {
        id: `temp-${Date.now()}`, // Temporary ID
        companyId: userDataService.getEnterpriseId() || '',
        code: newProduct.code,
        name: newProduct.name,
        type: newProduct.type,
        priceHT: newProduct.priceHT,
        tvaRate: newProduct.tvaRate,
        status: newProduct.status || 'active',
        category: newProduct.category,
        description: newProduct.description,
        unit: newProduct.unit,
        costPrice: newProduct.costPrice,
        supplier: newProduct.supplier,
        barcode: newProduct.barcode,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Update all product list queries
      queryClient.setQueriesData<ProductSearchResult>(
        { queryKey: QUERY_KEYS.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            items: [optimisticProduct, ...old.items],
            total: old.total + 1,
          };
        }
      );

      // Show optimistic toast
      toast.success('Creating product...', {
        description: `Creating product "${newProduct.name}"...`
      });

      // Return context for rollback
      return { previousProducts, optimisticProduct };
    },
    onSuccess: (newProduct, variables, context) => {
      // Update the cache with the real product data
      queryClient.setQueriesData<ProductSearchResult>(
        { queryKey: QUERY_KEYS.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            items: old.items.map(product => 
              product.id === context?.optimisticProduct.id ? newProduct : product
            ),
          };
        }
      );

      // Cache the new product individually
      storage.setItem(STORAGE_KEYS.productDetail(newProduct.id), newProduct, { 
        encrypt: true,
        expiry: 1000 * 60 * 60 * 24
      });
      
      // Remove draft from storage
      storage.removeItem(STORAGE_KEYS.draftProduct);
      
      toast.success('Product created successfully', {
        description: `Product "${newProduct.name}" has been created.`
      });
      
      // Invalidate related queries for fresh data
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats() });
    },
    onError: (error, variables, context) => {
      // Rollback optimistic update
      if (context?.previousProducts) {
        queryClient.setQueriesData({ queryKey: QUERY_KEYS.lists() }, context.previousProducts);
      }
      
      console.error('Error creating product:', error);
      toast.error('Error creating product', {
        description: error instanceof Error ? error.message : 'Failed to create product.'
      });
    }
  });

  // Update product mutation - NO optimistic updates to ensure backend state is accurately reflected
  const updateProductMutation = useMutation({
    mutationFn: ({ id, product }: { id: string; product: UpdateProductInput }) => {
      return encryptedProductService.updateProduct(id, product);
    },
    onSuccess: (updatedProduct, { id }) => {
      // Update caches with real backend data only after successful response
      queryClient.setQueryData(QUERY_KEYS.detail(id), updatedProduct);
      
      queryClient.setQueriesData<ProductSearchResult>(
        { queryKey: QUERY_KEYS.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            items: old.items.map(item => item.id === id ? updatedProduct : item),
          };
        }
      );

      // Cache the updated product
      storage.setItem(STORAGE_KEYS.productDetail(id), updatedProduct, { 
        encrypt: true,
        expiry: 1000 * 60 * 60 * 24
      });
      
      // Remove edit draft from storage
      storage.removeItem(STORAGE_KEYS.editProduct(id));
      
      toast.success('Product updated successfully', {
        description: `Product "${updatedProduct.name}" has been updated.`
      });
      
      // Invalidate related queries to refresh data
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats() });
    },
    onError: (error: unknown, { id, product }) => {
      console.error('Error updating product:', error);
      
      // Extract error message from the error object
      let errorMessage = 'Failed to update product.';
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === 'object' && error !== null && 'message' in error) {
        errorMessage = String((error as { message: string }).message);
      }
      
      toast.error('Failed to update product', {
        description: errorMessage,
        duration: 5000, // Show error for longer
      });
    }
  });

  // Enhanced delete product mutation with optimistic updates
  const deleteProductMutation = useMutation({
    mutationFn: (id: string) => {
      return encryptedProductService.deleteProduct(id);
    },
    onMutate: async (id) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.detail(id) });
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.lists() });

      // Snapshot the previous values
      const previousProduct = queryClient.getQueryData<Product>(QUERY_KEYS.detail(id));
      const previousProducts = queryClient.getQueryData<ProductSearchResult>(QUERY_KEYS.list(filters));

      // Optimistically remove the product from all caches
      queryClient.removeQueries({ queryKey: QUERY_KEYS.detail(id) });
      
      queryClient.setQueriesData<ProductSearchResult>(
        { queryKey: QUERY_KEYS.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            items: old.items.filter(item => item.id !== id),
            total: Math.max(0, old.total - 1),
          };
        }
      );

      // Show optimistic toast
      toast.success('Archiving product...', {
        description: `Archiving product "${previousProduct?.name || 'Unknown'}"...`
      });

      // Return context for rollback
      return { previousProduct, previousProducts };
    },
    onSuccess: (_, id, context) => {
      // Remove related data from storage
      storage.removeItem(STORAGE_KEYS.productDetail(id));
      storage.removeItem(STORAGE_KEYS.editProduct(id));
      
      toast.success('Product archived successfully', {
        description: 'The product has been archived and will no longer appear in your product list.'
      });
      
      // Invalidate related queries for fresh data
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats() });
    },
    onError: (error, id, context) => {
      // Rollback optimistic updates
      if (context?.previousProduct) {
        queryClient.setQueryData(QUERY_KEYS.detail(id), context.previousProduct);
      }
      if (context?.previousProducts) {
        queryClient.setQueriesData({ queryKey: QUERY_KEYS.lists() }, context.previousProducts);
      }
      
      console.error('Error archiving product:', error);
      toast.error('Error archiving product', {
        description: error instanceof Error ? error.message : 'Failed to archive product.'
      });
    }
  });

  // For saving draft products (won't be sent to server)
  const saveDraftProduct = useCallback((product: Partial<CreateProductInput>) => {
    storage.setItem(STORAGE_KEYS.draftProduct, product, { 
      storageType: 'local',
      expiry: 1000 * 60 * 60 * 24 * 7 // 7 days
    });
  }, []);

  // For retrieving draft products
  const getDraftProduct = useCallback(() => {
    return storage.getItem<Partial<CreateProductInput>>(STORAGE_KEYS.draftProduct);
  }, []);

  // For clearing draft products
  const clearDraftProduct = useCallback(() => {
    storage.removeItem(STORAGE_KEYS.draftProduct);
  }, []);

  // For saving in-progress edits
  const saveProductEdit = useCallback((id: string, product: Partial<UpdateProductInput>) => {
    storage.setItem(STORAGE_KEYS.editProduct(id), product, { 
      storageType: 'local',
      expiry: 1000 * 60 * 60 * 24 * 7 // 7 days
    });
  }, []);

  // For retrieving in-progress edits
  const getProductEdit = useCallback((id: string) => {
    return storage.getItem<Partial<UpdateProductInput>>(STORAGE_KEYS.editProduct(id));
  }, []);

  // For clearing in-progress edits
  const clearProductEdit = useCallback((id: string) => {
    storage.removeItem(STORAGE_KEYS.editProduct(id));
  }, []);

  return {
    // Queries
    productsQuery,
    
    // Mutations
    createProduct: createProductMutation.mutate,
    updateProduct: updateProductMutation.mutate,
    deleteProduct: deleteProductMutation.mutate,
    
    // Additional mutation states for UI feedback
    isCreating: createProductMutation.isPending,
    isUpdating: updateProductMutation.isPending,
    isDeleting: deleteProductMutation.isPending,
    
    // Draft management
    saveDraftProduct,
    getDraftProduct,
    clearDraftProduct,
    
    // Edit management
    saveProductEdit,
    getProductEdit,
    clearProductEdit,
  };
};

/**
 * Enhanced hook for fetching a single product by ID
 */
export const useProduct = (id: string) => {
  return useQuery({
    queryKey: QUERY_KEYS.detail(id),
    queryFn: async () => {
      try {
        const product = await encryptedProductService.getProduct(id);
        
        // Enhanced caching - cache individual product
        if (product) {
          storage.setItem(STORAGE_KEYS.productDetail(id), product, { 
            encrypt: true,
            expiry: CACHE_TIMES.STORAGE_EXPIRY.CLIENT_DATA
          });
        }
        
        // Track cache performance
        CACHE_METRICS.trackCacheHit(STORAGE_KEYS.productDetail(id), 'network');
        
        return product;
      } catch (error) {
        console.error(`Error fetching product ${id}:`, error);
        
        // Enhanced fallback - try cache first
        const cachedProduct = storage.getItem<Product>(STORAGE_KEYS.productDetail(id), { encrypt: true });
        if (cachedProduct) {
          console.log(`Using cached product ${id} due to fetch error`);
          CACHE_METRICS.trackCacheHit(STORAGE_KEYS.productDetail(id), 'storage');
          return cachedProduct;
        }
        
        throw error;
      }
    },
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_DETAIL,
    gcTime: CACHE_TIMES.GC_TIMES.CLIENT_DETAIL,
    ...RETRY_CONFIG,
    // Enable query only if we have a valid ID
    enabled: !!id,
    // Refetch on window focus for fresh data
    refetchOnWindowFocus: true,
  });
};

/**
 * Enhanced hook for product statistics with better caching
 */
export const useProductStats = (enterpriseId?: string, options: { enabled?: boolean } = {}) => {
  return useQuery({
    queryKey: QUERY_KEYS.stats(enterpriseId),
    queryFn: async () => {
      try {
        // Validate business context before making API call
        const businessId = enterpriseId || userDataService.getEnterpriseId();
        if (!businessId || businessId === 'default-enterprise') {
          console.warn('No valid business ID for product stats, returning default stats');
          return {
            total: 0,
            products: 0,
            services: 0,
            lowStock: 0,
            outOfStock: 0,
            totalValue: 0
          };
        }
        
        const stats = await encryptedProductService.getProductStats(enterpriseId);
        
        // Cache stats for offline access
        const cacheKey = STORAGE_KEYS.productStats(enterpriseId);
        storage.setItem(cacheKey, stats, { 
          encrypt: true,
          expiry: 1000 * 60 * 60 * 24 // 24 hours
        });
        
        return stats;
      } catch (error) {
        console.error('Error fetching product stats:', error);
        
        // Try to get from cache in case of error
        const cacheKey = STORAGE_KEYS.productStats(enterpriseId);
        const cachedStats = storage.getItem<ProductStats>(cacheKey, { encrypt: true });
        if (cachedStats) {
          console.log('Using cached product stats due to fetch error');
          return cachedStats;
        }
        
        // Return default stats instead of throwing
        return {
          total: 0,
          products: 0,
          services: 0,
          lowStock: 0,
          outOfStock: 0,
          totalValue: 0
        };
      }
    },
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_STATS,
    gcTime: CACHE_TIMES.GC_TIMES.CLIENT_STATS,
    ...RETRY_CONFIG,
    // Enable only if we have valid business context (like SequentialNumbering does)
    enabled: options.enabled !== false && (enterpriseId ? true : userDataService.hasValidEnterpriseId()),
    // Refetch on window focus for fresh data
    refetchOnWindowFocus: true,
  });
};

/**
 * Enhanced hook for product search with better caching
 */
export const useProductSearch = (query: string, filters: Omit<ProductFilters, 'query'> = {}) => {
  return useQuery({
    queryKey: QUERY_KEYS.search(query, filters),
    queryFn: async () => {
      try {
        const results = await encryptedProductService.searchProducts(query, filters);
        
        // Cache search results for faster subsequent searches
        const cacheKey = `search_products_${query}_${JSON.stringify(filters)}`;
        storage.setItem(cacheKey, results, { 
          encrypt: true,
          expiry: 1000 * 60 * 60 * 2 // 2 hours
        });
        
        return results;
      } catch (error) {
        console.error('Error searching products:', error);
        
        // Try to get from cache in case of error
        const cacheKey = `search_products_${query}_${JSON.stringify(filters)}`;
        const cachedResults = storage.getItem<ProductSearchResult>(cacheKey, { encrypt: true });
        if (cachedResults) {
          console.log('Using cached search results due to fetch error');
          return cachedResults;
        }
        
        throw error;
      }
    },
    enabled: query && query.trim().length >= 2,
    staleTime: CACHE_TIMES.STALE_TIMES.SEARCH_RESULTS,
    gcTime: CACHE_TIMES.GC_TIMES.SEARCH_RESULTS,
    ...RETRY_CONFIG,
  });
};

/**
 * Hook for product categories - fetches from database only
 * No hardcoded fallbacks - requires valid business context
 */
export const useProductCategories = () => {
  return useQuery({
    queryKey: QUERY_KEYS.categories(),
    queryFn: async () => {
      // Get enterprise ID from userDataService
      const enterpriseId = userDataService.getEnterpriseId();
      
      if (!enterpriseId || enterpriseId === 'default-enterprise') {
        console.warn('No valid enterpriseId available for categories');
        return [];
      }
      
      // Fetch categories from database with business context
      return await encryptedProductService.getCategories(enterpriseId);
    },
    staleTime: 1000 * 60 * 60 * 24, // 24 hours
    gcTime: 1000 * 60 * 60 * 24 * 7, // 7 days
    retry: 3, // Retry up to 3 times
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
    // Only enable if we have a valid business context
    enabled: userDataService.hasValidEnterpriseId(),
  });
};

/**
 * Hook for stock adjustments
 */
export const useStockAdjustment = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (adjustment: StockAdjustmentInput) => encryptedProductService.adjustStock(adjustment),
    onSuccess: (_, adjustment) => {
      toast.success('Stock adjusted successfully');
      
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.detail(adjustment.productId) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stockMovements(adjustment.productId) });
    },
    onError: (error) => {
      toast.error('Failed to adjust stock', {
        description: error instanceof Error ? error.message : 'An error occurred'
      });
    },
  });
};

/**
 * Hook for bulk operations
 */
export const useBulkProductOperations = () => {
  const queryClient = useQueryClient();
  
  const bulkActionMutation = useMutation({
    mutationFn: (action: BulkActionInput) => encryptedProductService.bulkAction(action),
    onSuccess: (_, action) => {
      const actionLabels = {
        archive: 'archived',
        export: 'exported',
        import: 'imported'
      };
      
      toast.success(`Products ${actionLabels[action.action]} successfully`);
      
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats() });
    },
    onError: (error) => {
      toast.error('Bulk operation failed', {
        description: error instanceof Error ? error.message : 'Failed to perform bulk operation'
      });
    },
  });
  
  return {
    bulkAction: bulkActionMutation.mutate,
    isBulkActing: bulkActionMutation.isPending,
  };
};

/**
 * Hook for product export
 */
export const useProductExport = () => {
  const exportMutation = useMutation({
    mutationFn: async (filters?: ProductFilters) => {
      try {
        const blob = await encryptedProductService.exportProducts(filters);
        
        // Cache export metadata for tracking
        const exportKey = `export_products_${Date.now()}_${JSON.stringify(filters)}`;
        storage.setItem(exportKey, {
          timestamp: new Date().toISOString(),
          filters,
          size: blob.size,
        }, { 
          storageType: 'local',
          expiry: 1000 * 60 * 60 * 24 * 7 // 7 days
        });
        
        return blob;
      } catch (error) {
        console.error('Error exporting products:', error);
        throw error;
      }
    },
    onSuccess: (blob) => {
      toast.success('Export completed', {
        description: `Product data exported successfully (${(blob.size / 1024).toFixed(1)} KB)`
      });
    },
    onError: (error) => {
      toast.error('Export failed', {
        description: error instanceof Error ? error.message : 'Failed to export product data'
      });
    },
  });
  
  return {
    exportProducts: exportMutation.mutate,
    isExporting: exportMutation.isPending,
    exportError: exportMutation.error,
  };
};

/**
 * Hook for product import
 */
export const useProductImport = () => {
  const queryClient = useQueryClient();
  
  const importMutation = useMutation({
    mutationFn: (file: File) => encryptedProductService.importProducts(file),
    onSuccess: (result) => {
      toast.success(`Import completed: ${result.success} products imported`);
      
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats() });
    },
    onError: (error) => {
      toast.error('Import failed', {
        description: error instanceof Error ? error.message : 'Failed to import products'
      });
    },
  });
  
  return {
    importProducts: importMutation.mutate,
    isImporting: importMutation.isPending,
    importError: importMutation.error,
  };
};

/**
 * Enhanced hook for enterprise-specific product management (superadmin only)
 */
export const useEnterpriseProducts = (
  enterpriseId: string,
  options: ProductFilters & { enabled?: boolean } = {}
) => {
  const queryClient = useQueryClient();
  
  // Extract enabled flag and filters
  const { enabled, ...filters } = options;
  
  // Enterprise products query with enhanced caching
  const enterpriseProductsQuery = useQuery({
    queryKey: [...QUERY_KEYS.lists(), 'enterprise', enterpriseId, filters],
    queryFn: async (): Promise<ProductSearchResult> => {
      try {
        if (!enterpriseId || enterpriseId.trim().length === 0) {
          throw new Error('Enterprise ID is required for enterprise product queries');
        }

        const response = await encryptedProductService.getProductsByEnterprise(enterpriseId, filters);
        
        // Enhanced caching strategy for enterprise-specific data
        const cacheKey = `enterprise_products_${enterpriseId}_${JSON.stringify(filters)}`;
        storage.setItem(cacheKey, response.items, { 
          encrypt: true, 
          expiry: CACHE_TIMES.STORAGE_EXPIRY.CLIENT_DATA
        });
        
        // Cache individual products for faster detail access
        response.items.forEach(product => {
          storage.setItem(STORAGE_KEYS.productDetail(product.id), product, { 
            encrypt: true,
            expiry: CACHE_TIMES.STORAGE_EXPIRY.CLIENT_DATA
          });
        });
        
        // Track cache performance
        CACHE_METRICS.trackCacheHit(cacheKey, 'network');
        
        return response;
      } catch (error) {
        console.error(`Error fetching enterprise products for ${enterpriseId}:`, error);
        
        // Enhanced fallback strategy for enterprise data
        const cacheKey = `enterprise_products_${enterpriseId}_${JSON.stringify(filters)}`;
        const cachedProducts = storage.getItem<Product[]>(cacheKey, { encrypt: true });
        
        if (cachedProducts) {
          console.log(`Using cached enterprise products for ${enterpriseId} due to fetch error`);
          CACHE_METRICS.trackCacheHit(cacheKey, 'storage');
          return {
            items: cachedProducts,
            page: filters.page || 1,
            size: filters.size || 20,
            total: cachedProducts.length,
            totalPages: 1,
          };
        }
        
        // Return empty response as fallback
        return {
          items: [],
          page: filters.page || 1,
          size: filters.size || 20,
          total: 0,
          totalPages: 0,
        };
      }
    },
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_LIST,
    gcTime: CACHE_TIMES.GC_TIMES.CLIENT_LIST,
    ...RETRY_CONFIG,
    // Enable query only if we have a valid enterprise ID and explicit enabled flag
    enabled: enabled !== false && !!enterpriseId && enterpriseId.trim().length > 0,
    // Refetch on window focus for fresh data
    refetchOnWindowFocus: true,
    // Refetch on reconnect
    refetchOnReconnect: true,
  });

  // Enterprise-specific product statistics
  const enterpriseStatsQuery = useQuery({
    queryKey: [...QUERY_KEYS.stats(), 'enterprise', enterpriseId],
    queryFn: async () => {
      try {
        const stats = await encryptedProductService.getProductStats(enterpriseId);
        
        // Cache stats for offline access
        const cacheKey = `enterprise_product_stats_${enterpriseId}`;
        storage.setItem(cacheKey, stats, { 
          encrypt: true,
          expiry: 1000 * 60 * 60 * 24 // 24 hours
        });
        
        return stats;
      } catch (error) {
        console.error(`Error fetching enterprise product stats for ${enterpriseId}:`, error);
        
        // Try to get from cache in case of error
        const cacheKey = `enterprise_product_stats_${enterpriseId}`;
        const cachedStats = storage.getItem<ProductStats>(cacheKey, { encrypt: true });
        if (cachedStats) {
          console.log(`Using cached enterprise product stats for ${enterpriseId} due to fetch error`);
          return cachedStats;
        }
        
        throw error;
      }
    },
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_STATS,
    gcTime: CACHE_TIMES.GC_TIMES.CLIENT_STATS,
    ...RETRY_CONFIG,
    enabled: enabled !== false && !!enterpriseId && enterpriseId.trim().length > 0,
    refetchOnWindowFocus: true,
  });

  // Invalidate enterprise-specific queries
  const invalidateEnterpriseQueries = useCallback(() => {
    queryClient.invalidateQueries({ 
      queryKey: [...QUERY_KEYS.lists(), 'enterprise', enterpriseId] 
    });
    queryClient.invalidateQueries({ 
      queryKey: [...QUERY_KEYS.stats(), 'enterprise', enterpriseId] 
    });
  }, [queryClient, enterpriseId]);

  return {
    // Queries
    enterpriseProductsQuery,
    enterpriseStatsQuery,
    
    // Data accessors
    products: enterpriseProductsQuery.data?.items || [],
    pagination: enterpriseProductsQuery.data,
    stats: enterpriseStatsQuery.data,
    
    // Loading states
    isLoading: enterpriseProductsQuery.isLoading,
    isStatsLoading: enterpriseStatsQuery.isLoading,
    isError: enterpriseProductsQuery.isError || enterpriseStatsQuery.isError,
    error: enterpriseProductsQuery.error || enterpriseStatsQuery.error,
    
    // Actions
    refetch: enterpriseProductsQuery.refetch,
    refetchStats: enterpriseStatsQuery.refetch,
    invalidateEnterpriseQueries,
  };
};

