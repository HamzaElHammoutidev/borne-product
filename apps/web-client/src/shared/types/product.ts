/**
 * Product and Service related types - Enhanced specification
 */

export type ProductType = 'product' | 'service';
export type ProductStatus = 'active' | 'inactive';
export type StockMovementType = 'INVENTORY' | 'PURCHASE' | 'SALE' | 'RETURN_CUSTOMER' | 'RETURN_SUPPLIER' | 'ADJUSTMENT';

export interface Product {
  id: string;
  companyId?: string;
  businessId?: string; // Backend uses businessId
  code: string; // Internal reference code (unique per company)
  name: string; // Designation
  type: ProductType; // Product or Service
  category?: string;
  categoryName?: string; // Category display name from backend
  description?: string;
  priceHT?: number; // Price excluding VAT (legacy field)
  unitPrice?: number; // Price excluding VAT (backend field)
  tvaRate?: number; // VAT rate percentage (legacy field)
  vatRate?: number; // VAT rate percentage (backend field)
  costPrice?: number; // Cost price (optional)
  unit?: string; // Unit of measure
  status?: ProductStatus;
  isActive?: boolean; // Backend uses isActive
  // Stock management (products only)
  stock?: StockLevel;
  stockQuantity?: number; // Backend field
  stockAlertThreshold?: number; // Backend field
  trackInventory?: boolean; // Backend field
  // Additional fields
  supplier?: string; // Main supplier
  barcode?: string; // EAN, UPC code
  brand?: string; // Product brand
  sku?: string; // Stock keeping unit
  createdAt: string | Date;
  updatedAt: string | Date;
  createdBy?: string;
  updatedBy?: string;
  // Computed fields from backend
  profitMargin?: number;
  profitMarginPercentage?: number;
  isStockLow?: boolean;
  [key: string]: any;
}

export interface StockLevel {
  productId: string;
  onHand: number; // Available quantity
  reserved: number; // Reserved quantity (for quotes)
  minThreshold: number; // Minimum stock alert threshold
  updatedAt: string | Date;
}

export interface StockMovement {
  id: string;
  productId: string;
  docType: StockMovementType;
  docRef: string; // Reference to quote/invoice/document
  qty: number; // Positive = entry, negative = exit
  notes?: string;
  createdBy: string;
  createdAt: string | Date;
}

export interface CreateProductInput {
  code: string;
  name: string;
  type: ProductType;
  category?: string;
  description?: string;
  priceHT: number;
  tvaRate: number;
  costPrice?: number;
  unit?: string;
  status?: ProductStatus;
  // Stock fields (products only)
  stock?: number;
  minThreshold?: number;
  // Additional fields
  supplier?: string;
  barcode?: string;
}

export interface UpdateProductInput {
  code?: string;
  name?: string;
  type?: ProductType;
  category?: string;
  description?: string;
  priceHT?: number;
  tvaRate?: number;
  costPrice?: number;
  unit?: string;
  status?: ProductStatus;
  // Stock fields (products only)
  stock?: number;
  minThreshold?: number;
  // Additional fields
  supplier?: string;
  barcode?: string;
}

export interface ProductFilters {
  query?: string; // Search in name, code, category
  type?: ProductType; // 'product' | 'service' | 'all'
  status?: ProductStatus; // 'active' | 'inactive' | 'all'
  category?: string;
  supplier?: string; // Filter by supplier
  stockFilter?: 'low' | 'negative' | 'ok' | 'all'; // Stock status filter
  page?: number;
  size?: number; // Page size (renamed from limit to match API spec)
  sortBy?: 'name' | 'code' | 'priceHT' | 'type' | 'category' | 'stock' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
  enterpriseId?: string; // For superadmin cross-enterprise access
}

export interface ProductSearchResult {
  items: Product[];
  page: number;
  size: number;
  total: number;
  totalPages?: number; // Calculated field
}

export interface StockAdjustmentInput {
  productId: string;
  qty: number; // Positive or negative adjustment
  notes?: string;
  docType: StockMovementType;
  docRef?: string;
}

// Enhanced product categories
export const PRODUCT_CATEGORIES = [
  'Informatique',
  'Bureautique',
  'Consulting',
  'Formation',
  'Maintenance',
  'Support',
  'Logiciel',
  'Matériel',
  'Services',
  'Autre'
] as const;

export type ProductCategory = typeof PRODUCT_CATEGORIES[number];

// Enhanced units with French labels
export const PRODUCT_UNITS = [
  { value: 'piece', label: 'Pièce' },
  { value: 'kg', label: 'Kilogramme' },
  { value: 'g', label: 'Gramme' },
  { value: 'l', label: 'Litre' },
  { value: 'ml', label: 'Millilitre' },
  { value: 'm', label: 'Mètre' },
  { value: 'cm', label: 'Centimètre' },
  { value: 'm2', label: 'Mètre carré' },
  { value: 'm3', label: 'Mètre cube' },
  { value: 'h', label: 'Heure' },
  { value: 'jour', label: 'Jour' },
  { value: 'mois', label: 'Mois' },
  { value: 'an', label: 'Année' },
  { value: 'forfait', label: 'Forfait' },
  { value: 'licence', label: 'Licence' },
  { value: 'utilisateur', label: 'Utilisateur' },
  { value: 'projet', label: 'Projet' }
] as const;

export type ProductUnit = typeof PRODUCT_UNITS[number]['value'];

// VAT rates for Morocco and other countries
export const VAT_RATES = [
  0,
  5.5,
  10,
  15,
  18,
  19,
  20,
  21,
  25
] as const;

export type VatRate = typeof VAT_RATES[number];

// Stock movement types with French labels
export const STOCK_MOVEMENT_TYPES = [
  { value: 'INVENTORY', label: 'Inventaire' },
  { value: 'PURCHASE', label: 'Achat fournisseur' },
  { value: 'SALE', label: 'Vente' },
  { value: 'RETURN_CUSTOMER', label: 'Retour client' },
  { value: 'RETURN_SUPPLIER', label: 'Retour fournisseur' },
  { value: 'ADJUSTMENT', label: 'Ajustement' }
] as const;

// Bulk action types
export type BulkActionType = 'archive' | 'export' | 'import';

export interface BulkActionInput {
  action: BulkActionType;
  productIds: string[];
  data?: any; // For import data
}
