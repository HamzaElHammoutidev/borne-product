import React, { useState, useEffect } from 'react';
import { Check, ChevronsUpDown, Plus } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from '@/shared/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/components/ui/popover';
import { cn } from '@/lib/utils';
import categoryService, { Category } from '@/shared/services/categoryService';
import { toast } from 'sonner';
import CategoryDialog from './CategoryDialog';

interface CategorySelectorProps {
  value?: string | null;
  onChange: (categoryId: string | null) => void;
  className?: string;
  placeholder?: string;
  error?: string;
}

const CategorySelector: React.FC<CategorySelectorProps> = ({
  value,
  onChange,
  className,
  placeholder = 'Select category...',
  error,
}) => {
  const [open, setOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const data = await categoryService.getAllCategories();
      // Filter only active categories
      setCategories(data.filter(c => c.isActive));
    } catch (error) {
      console.error('Failed to load categories:', error);
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  const selectedCategory = categories.find(c => c.id === value);

  const handleDialogClose = (shouldRefresh?: boolean) => {
    setIsDialogOpen(false);
    if (shouldRefresh) {
      loadCategories();
    }
  };

  const getCategoryDisplay = (category: Category) => {
    const parentCategory = category.parentId
      ? categories.find(c => c.id === category.parentId)
      : null;

    if (parentCategory) {
      return `${parentCategory.name} → ${category.name}`;
    }
    return category.name;
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn(
              'w-full justify-between',
              !value && 'text-muted-foreground',
              error && 'border-red-500',
              className
            )}
          >
            {selectedCategory ? getCategoryDisplay(selectedCategory) : placeholder}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[400px] p-0">
          <Command>
            <CommandInput placeholder="Search categories..." />
            <CommandEmpty>
              <div className="py-6 text-center text-sm">
                <p className="text-muted-foreground mb-2">No categories found</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setOpen(false);
                    setIsDialogOpen(true);
                  }}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Create Category
                </Button>
              </div>
            </CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="none"
                onSelect={() => {
                  onChange(null);
                  setOpen(false);
                }}
              >
                <Check
                  className={cn(
                    'mr-2 h-4 w-4',
                    !value ? 'opacity-100' : 'opacity-0'
                  )}
                />
                None (No Category)
              </CommandItem>
              {loading ? (
                <CommandItem disabled>Loading categories...</CommandItem>
              ) : (
                categories.map((category) => (
                  <CommandItem
                    key={category.id}
                    value={category.id}
                    onSelect={() => {
                      onChange(category.id === value ? null : category.id);
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        'mr-2 h-4 w-4',
                        value === category.id ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                    <div className="flex items-center gap-2 flex-1">
                      {category.color && (
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: category.color }}
                        />
                      )}
                      <span>{getCategoryDisplay(category)}</span>
                    </div>
                    {category.code && (
                      <span className="text-xs text-muted-foreground ml-2">
                        {category.code}
                      </span>
                    )}
                  </CommandItem>
                ))
              )}
            </CommandGroup>
            <div className="border-t p-2">
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start"
                onClick={() => {
                  setOpen(false);
                  setIsDialogOpen(true);
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                Create New Category
              </Button>
            </div>
          </Command>
        </PopoverContent>
      </Popover>

      <CategoryDialog
        open={isDialogOpen}
        onClose={handleDialogClose}
        categories={categories}
      />
    </>
  );
};

export default CategorySelector;

