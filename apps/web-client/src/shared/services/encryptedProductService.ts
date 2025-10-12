/**
 * Enhanced Product Service with automatic encryption/decryption
 * Wraps the existing ProductService to handle encrypted data transparently
 */

import productService from './productService';
import clientEncryptionService from './encryptionService';
import { 
  Product, 
  CreateProductInput, 
  UpdateProductInput,
  ProductFilters,
  ProductSearchResult,
  StockMovement,
  StockAdjustmentInput,
  BulkActionInput
} from '../types/product';

class EncryptedProductService {
  private readonly baseService = productService;
  // Disable encryption for products as it causes backend validation issues
  private readonly encryptionEnabled = false;

  /**
   * Get products with automatic decryption
   */
  async getProducts(filters: ProductFilters = {}): Promise<ProductSearchResult> {
    try {
      const response = await this.baseService.getProducts(filters);
      
      if (!this.encryptionEnabled) {
        console.log('Product encryption disabled, returning raw data');
        return response;
      }
      
      // Decrypt the product data
      const decryptedItems = await this.decryptProductList(response.items);
      
      return {
        ...response,
        items: decryptedItems,
      };
    } catch (error) {
      console.error('Error in encrypted getProducts:', error);
      throw error;
    }
  }

  /**
   * Get products by enterprise with automatic decryption (superadmin only)
   */
  async getProductsByEnterprise(
    enterpriseId: string,
    filters: ProductFilters = {}
  ): Promise<ProductSearchResult> {
    try {
      // Validate enterprise ID
      if (!enterpriseId || enterpriseId.trim().length === 0) {
        throw new Error('Enterprise ID is required');
      }

      const response = await this.baseService.getProductsByEnterprise(enterpriseId, filters);
      
      if (!this.encryptionEnabled) {
        console.log('Product encryption disabled, returning raw data');
        return response;
      }
      
      // Decrypt the product data
      const decryptedItems = await this.decryptProductList(response.items);
      
      return {
        ...response,
        items: decryptedItems,
      };
    } catch (error) {
      console.error(`Error in encrypted getProductsByEnterprise for ${enterpriseId}:`, error);
      throw error;
    }
  }

  /**
   * Get a single product by ID with automatic decryption
   */
  async getProduct(productId: string): Promise<Product> {
    try {
      const product = await this.baseService.getProduct(productId);
      
      if (!this.encryptionEnabled) {
        return product;
      }
      
      return await this.decryptProduct(product);
    } catch (error) {
      console.error(`Error in encrypted getProduct for ${productId}:`, error);
      throw error;
    }
  }

  /**
   * Create a new product with automatic encryption
   */
  async createProduct(productData: CreateProductInput): Promise<Product> {
    try {
      if (!this.encryptionEnabled) {
        return await this.baseService.createProduct(productData);
      }
      
      // Encrypt sensitive fields before sending
      const encryptedData = await this.encryptProductData(productData);
      const product = await this.baseService.createProduct(encryptedData);
      
      // Decrypt the response
      return await this.decryptProduct(product);
    } catch (error) {
      console.error('Error in encrypted createProduct:', error);
      throw error;
    }
  }

  /**
   * Update an existing product with automatic encryption/decryption
   */
  async updateProduct(productId: string, productData: UpdateProductInput): Promise<Product> {
    try {
      if (!this.encryptionEnabled) {
        return await this.baseService.updateProduct(productId, productData);
      }
      
      // Encrypt sensitive fields before sending
      const encryptedData = await this.encryptProductData(productData);
      const product = await this.baseService.updateProduct(productId, encryptedData);
      
      // Decrypt the response
      return await this.decryptProduct(product);
    } catch (error) {
      console.error(`Error in encrypted updateProduct for ${productId}:`, error);
      throw error;
    }
  }

  /**
   * Delete a product
   */
  async deleteProduct(productId: string): Promise<void> {
    return await this.baseService.deleteProduct(productId);
  }

  /**
   * Search products with automatic decryption
   */
  async searchProducts(query: string, filters: Omit<ProductFilters, 'query'> = {}): Promise<ProductSearchResult> {
    try {
      const response = await this.baseService.searchProducts(query, filters);
      
      if (!this.encryptionEnabled) {
        return response;
      }
      
      const decryptedItems = await this.decryptProductList(response.items);
      
      return {
        ...response,
        items: decryptedItems,
      };
    } catch (error) {
      console.error('Error in encrypted searchProducts:', error);
      throw error;
    }
  }

  /**
   * Get products by category with automatic decryption
   */
  async getProductsByCategory(category: string, filters: Omit<ProductFilters, 'category'> = {}): Promise<ProductSearchResult> {
    try {
      const response = await this.baseService.getProductsByCategory(category, filters);
      
      if (!this.encryptionEnabled) {
        return response;
      }
      
      const decryptedItems = await this.decryptProductList(response.items);
      
      return {
        ...response,
        items: decryptedItems,
      };
    } catch (error) {
      console.error('Error in encrypted getProductsByCategory:', error);
      throw error;
    }
  }

  /**
   * Get stock movements for a product
   */
  async getStockMovements(productId: string, limit: number = 50): Promise<StockMovement[]> {
    return await this.baseService.getStockMovements(productId, limit);
  }

  /**
   * Adjust stock for a product
   */
  async adjustStock(adjustment: StockAdjustmentInput): Promise<void> {
    return await this.baseService.adjustStock(adjustment);
  }

  /**
   * Perform bulk actions on products
   */
  async bulkAction(action: BulkActionInput): Promise<void> {
    return await this.baseService.bulkAction(action);
  }

  /**
   * Export products to CSV
   */
  async exportProducts(filters?: ProductFilters): Promise<Blob> {
    return await this.baseService.exportProducts(filters);
  }

  /**
   * Import products from CSV
   */
  async importProducts(file: File): Promise<{ success: number; errors: any[] }> {
    return await this.baseService.importProducts(file);
  }

  /**
   * Get product statistics
   */
  async getProductStats(enterpriseId?: string): Promise<any> {
    return await this.baseService.getProductStats(enterpriseId);
  }

  /**
   * Get product categories from database
   */
  async getCategories(enterpriseId?: string): Promise<string[]> {
    return await this.baseService.getCategories(enterpriseId);
  }

  // Helper methods for encryption/decryption

  /**
   * Encrypt sensitive product fields
   */
  private async encryptProductData(data: CreateProductInput | UpdateProductInput): Promise<any> {
    try {
      const encryptedData = { ...data };

      // Encrypt name
      if (data.name) {
        encryptedData.name = await clientEncryptionService.encryptClientData(data.name);
      }

      // Encrypt description if present
      if (data.description) {
        encryptedData.description = await clientEncryptionService.encryptClientData(data.description);
      }

      // Encrypt supplier if present
      if (data.supplier) {
        encryptedData.supplier = await clientEncryptionService.encryptClientData(data.supplier);
      }

      // Encrypt category if present
      if (data.category) {
        encryptedData.category = await clientEncryptionService.encryptClientData(data.category);
      }

      return encryptedData;
    } catch (error) {
      console.error('Failed to encrypt product data:', error);
      throw new Error('Encryption failed');
    }
  }

  /**
   * Decrypt a single product
   */
  private async decryptProduct(product: Product): Promise<Product> {
    if (!product) return product;

    try {
      const decrypted = { ...product };

      // Decrypt name
      if (product.name) {
        decrypted.name = await clientEncryptionService.decryptClientData(product.name);
      }

      // Decrypt description if present
      if (product.description) {
        decrypted.description = await clientEncryptionService.decryptClientData(product.description);
      }

      // Decrypt supplier if present
      if (product.supplier) {
        decrypted.supplier = await clientEncryptionService.decryptClientData(product.supplier);
      }

      // Decrypt category if present
      if (product.category) {
        decrypted.category = await clientEncryptionService.decryptClientData(product.category);
      }

      return decrypted;
    } catch (error) {
      console.error('Failed to decrypt product:', error);
      // Return original data if decryption fails
      return product;
    }
  }

  /**
   * Decrypt a list of products
   */
  private async decryptProductList(products: Product[]): Promise<Product[]> {
    if (!products || products.length === 0) return products;

    try {
      return await Promise.all(
        products.map(product => this.decryptProduct(product))
      );
    } catch (error) {
      console.error('Failed to decrypt product list:', error);
      // Return original data if decryption fails
      return products;
    }
  }

  // Utility methods (pass through to base service)
  
  formatPrice(price: number, currency: string = 'EUR'): string {
    return this.baseService.formatPrice(price, currency);
  }

  calculatePriceWithVat(price: number, vatRate: number): number {
    return this.baseService.calculatePriceWithVat(price, vatRate);
  }

  calculateVatAmount(price: number, vatRate: number): number {
    return this.baseService.calculateVatAmount(price, vatRate);
  }

  getStockStatus(product: Product): 'ok' | 'low' | 'negative' {
    return this.baseService.getStockStatus(product);
  }

  isLowStock(product: Product): boolean {
    return this.baseService.isLowStock(product);
  }

  hasNegativeStock(product: Product): boolean {
    return this.baseService.hasNegativeStock(product);
  }

  validateProductData(data: CreateProductInput | UpdateProductInput): { isValid: boolean; errors: string[] } {
    return this.baseService.validateProductData(data);
  }
}

// Export singleton instance
const encryptedProductService = new EncryptedProductService();
export default encryptedProductService;

