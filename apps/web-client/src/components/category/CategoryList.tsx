import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, FolderTree, Package } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Badge } from '@/shared/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import categoryService, { Category } from '@/shared/services/categoryService';
import { toast } from 'sonner';
import CategoryDialog from './CategoryDialog';
import DeleteConfirmDialog from './DeleteConfirmDialog';

const CategoryList: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [filteredCategories, setFilteredCategories] = useState<Category[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    filterCategories();
  }, [searchQuery, categories]);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const data = await categoryService.getAllCategories();
      setCategories(data);
    } catch (error) {
      console.error('Failed to load categories:', error);
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  const filterCategories = () => {
    if (!searchQuery.trim()) {
      setFilteredCategories(categories);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = categories.filter(cat =>
      cat.name?.toLowerCase().includes(query) ||
      cat.code?.toLowerCase().includes(query) ||
      cat.description?.toLowerCase().includes(query)
    );
    setFilteredCategories(filtered);
  };

  const handleCreate = () => {
    setSelectedCategory(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (category: Category) => {
    setSelectedCategory(category);
    setIsDialogOpen(true);
  };

  const handleDeleteClick = (category: Category) => {
    setCategoryToDelete(category);
    setIsDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!categoryToDelete) return;

    try {
      await categoryService.deleteCategory(categoryToDelete.id);
      toast.success('Category deleted successfully');
      loadCategories();
      setIsDeleteDialogOpen(false);
      setCategoryToDelete(null);
    } catch (error: any) {
      console.error('Failed to delete category:', error);
      const message = error.message || 'Failed to delete category';
      toast.error(message);
    }
  };

  const handleDialogClose = (shouldRefresh?: boolean) => {
    setIsDialogOpen(false);
    setSelectedCategory(null);
    if (shouldRefresh) {
      loadCategories();
    }
  };

  const getCategoryColor = (color?: string) => {
    return color || '#6366F1';
  };

  const renderCategoryCard = (category: Category) => {
    const parentCategory = category.parentId 
      ? categories.find(c => c.id === category.parentId)
      : null;

    return (
      <Card key={category.id} className="hover:shadow-lg transition-shadow">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3 flex-1">
              <div 
                className="w-10 h-10 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: `${getCategoryColor(category.color)}20` }}
              >
                <Package 
                  className="w-5 h-5"
                  style={{ color: getCategoryColor(category.color) }}
                />
              </div>
              <div className="flex-1">
                <CardTitle className="text-base font-semibold">
                  {category.name}
                </CardTitle>
                {category.code && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Code: {category.code}
                  </p>
                )}
              </div>
            </div>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => handleEdit(category)}
              >
                <Edit className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-red-600 hover:text-red-700"
                onClick={() => handleDeleteClick(category)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {category.description && (
            <p className="text-sm text-muted-foreground mb-3">
              {category.description}
            </p>
          )}
          
          <div className="flex flex-wrap gap-2 mb-3">
            {parentCategory && (
              <Badge variant="secondary" className="text-xs">
                <FolderTree className="w-3 h-3 mr-1" />
                {parentCategory.name}
              </Badge>
            )}
            {category.productCount !== undefined && category.productCount > 0 && (
              <Badge variant="outline" className="text-xs">
                {category.productCount} Products
              </Badge>
            )}
            {category.serviceCount !== undefined && category.serviceCount > 0 && (
              <Badge variant="outline" className="text-xs">
                {category.serviceCount} Services
              </Badge>
            )}
            {!category.isActive && (
              <Badge variant="destructive" className="text-xs">
                Inactive
              </Badge>
            )}
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Order: {category.sortOrder || 0}</span>
            {category.createdAt && (
              <span>
                Created: {new Date(category.createdAt).toLocaleDateString()}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Categories</h2>
          <p className="text-muted-foreground">
            Manage product and service categories
          </p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="w-4 h-4 mr-2" />
          New Category
        </Button>
      </div>

      {/* Search */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Search categories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{categories.length}</div>
            <p className="text-xs text-muted-foreground">Total Categories</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              {categories.filter(c => c.isActive).length}
            </div>
            <p className="text-xs text-muted-foreground">Active</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              {categories.reduce((sum, c) => sum + (c.productCount || 0), 0)}
            </div>
            <p className="text-xs text-muted-foreground">Total Products</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              {categories.reduce((sum, c) => sum + (c.serviceCount || 0), 0)}
            </div>
            <p className="text-xs text-muted-foreground">Total Services</p>
          </CardContent>
        </Card>
      </div>

      {/* Category Grid */}
      {filteredCategories.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No categories found</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {searchQuery ? 'Try adjusting your search' : 'Get started by creating your first category'}
            </p>
            {!searchQuery && (
              <Button onClick={handleCreate}>
                <Plus className="w-4 h-4 mr-2" />
                Create Category
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCategories.map(renderCategoryCard)}
        </div>
      )}

      {/* Dialogs */}
      <CategoryDialog
        open={isDialogOpen}
        onClose={handleDialogClose}
        category={selectedCategory}
        categories={categories}
      />

      <DeleteConfirmDialog
        open={isDeleteDialogOpen}
        onClose={() => {
          setIsDeleteDialogOpen(false);
          setCategoryToDelete(null);
        }}
        onConfirm={handleDelete}
        categoryName={categoryToDelete?.name || ''}
      />
    </div>
  );
};

export default CategoryList;

