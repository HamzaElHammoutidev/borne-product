/**
 * Product Statistics Component
 * Displays analytics and insights about products
 */

import React from 'react';
import { TrendingUp, TrendingDown, Package, Tag, DollarSign, BarChart3 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Badge } from '@/shared/components/ui/badge';
import { Progress } from '@/shared/components/ui/progress';

interface ProductStatsProps {
  products: any[];
  className?: string;
}

interface CategoryStats {
  category: string;
  count: number;
  totalValue: number;
  percentage: number;
}

interface ProductStats {
  total: number;
  active: number;
  inactive: number;
  totalValue: number;
  averagePrice: number;
  categories: CategoryStats[];
  topCategories: CategoryStats[];
  priceRange: {
    min: number;
    max: number;
    average: number;
  };
}

const ProductStats: React.FC<ProductStatsProps> = ({ products, className }) => {
  // Calculate statistics
  const calculateStats = (): ProductStats => {
    if (!products || products.length === 0) {
      return {
        total: 0,
        active: 0,
        inactive: 0,
        totalValue: 0,
        averagePrice: 0,
        categories: [],
        topCategories: [],
        priceRange: { min: 0, max: 0, average: 0 }
      };
    }

    const total = products.length;
    const active = products.filter(p => p.isActive !== false).length;
    const inactive = total - active;
    const totalValue = products.reduce((sum, p) => sum + (p.price || 0), 0);
    const averagePrice = total > 0 ? totalValue / total : 0;

    // Category statistics
    const categoryMap = new Map<string, { count: number; totalValue: number }>();
    
    products.forEach(product => {
      const category = product.category || 'Uncategorized';
      const existing = categoryMap.get(category) || { count: 0, totalValue: 0 };
      categoryMap.set(category, {
        count: existing.count + 1,
        totalValue: existing.totalValue + (product.price || 0)
      });
    });

    const categories: CategoryStats[] = Array.from(categoryMap.entries()).map(([category, data]) => ({
      category,
      count: data.count,
      totalValue: data.totalValue,
      percentage: total > 0 ? (data.count / total) * 100 : 0
    })).sort((a, b) => b.count - a.count);

    const topCategories = categories.slice(0, 5);

    // Price range
    const prices = products.map(p => p.price || 0).filter(p => p > 0);
    const priceRange = {
      min: prices.length > 0 ? Math.min(...prices) : 0,
      max: prices.length > 0 ? Math.max(...prices) : 0,
      average: prices.length > 0 ? prices.reduce((sum, price) => sum + price, 0) / prices.length : 0
    };

    return {
      total,
      active,
      inactive,
      totalValue,
      averagePrice,
      categories,
      topCategories,
      priceRange
    };
  };

  const stats = calculateStats();

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(price);
  };

  if (stats.total === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Product Statistics
          </CardTitle>
          <CardDescription>Analytics and insights about your products</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No products available for statistics</p>
            <p className="text-sm">Add some products to see analytics</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Products</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <Package className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Products</p>
                <p className="text-2xl font-bold text-green-600">{stats.active}</p>
                <p className="text-xs text-muted-foreground">
                  {stats.total > 0 ? Math.round((stats.active / stats.total) * 100) : 0}% of total
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Categories</p>
                <p className="text-2xl font-bold">{stats.categories.length}</p>
              </div>
              <Tag className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Value</p>
                <p className="text-2xl font-bold">{formatPrice(stats.totalValue)}</p>
                <p className="text-xs text-muted-foreground">
                  Avg: {formatPrice(stats.averagePrice)}
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Category Distribution */}
      <Card>
        <CardHeader>
          <CardTitle>Category Distribution</CardTitle>
          <CardDescription>Products by category</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {stats.topCategories.map((category, index) => (
              <div key={category.category} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{category.category}</Badge>
                    <span className="text-sm text-muted-foreground">
                      {category.count} products
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">{formatPrice(category.totalValue)}</p>
                    <p className="text-xs text-muted-foreground">
                      {category.percentage.toFixed(1)}%
                    </p>
                  </div>
                </div>
                <Progress value={category.percentage} className="h-2" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Price Analysis */}
      <Card>
        <CardHeader>
          <CardTitle>Price Analysis</CardTitle>
          <CardDescription>Price range and distribution</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <p className="text-sm font-medium text-muted-foreground mb-1">Lowest Price</p>
              <p className="text-2xl font-bold">{formatPrice(stats.priceRange.min)}</p>
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-muted-foreground mb-1">Average Price</p>
              <p className="text-2xl font-bold">{formatPrice(stats.priceRange.average)}</p>
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-muted-foreground mb-1">Highest Price</p>
              <p className="text-2xl font-bold">{formatPrice(stats.priceRange.max)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Status Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Product Status</CardTitle>
          <CardDescription>Active vs inactive products</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant="default">Active</Badge>
                  <span className="text-sm text-muted-foreground">
                    {stats.active} products
                  </span>
                </div>
                <span className="text-sm font-semibold">
                  {stats.total > 0 ? Math.round((stats.active / stats.total) * 100) : 0}%
                </span>
              </div>
              <Progress 
                value={stats.total > 0 ? (stats.active / stats.total) * 100 : 0} 
                className="h-2" 
              />
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">Inactive</Badge>
                  <span className="text-sm text-muted-foreground">
                    {stats.inactive} products
                  </span>
                </div>
                <span className="text-sm font-semibold">
                  {stats.total > 0 ? Math.round((stats.inactive / stats.total) * 100) : 0}%
                </span>
              </div>
              <Progress 
                value={stats.total > 0 ? (stats.inactive / stats.total) * 100 : 0} 
                className="h-2" 
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProductStats;





