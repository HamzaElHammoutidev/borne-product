import React, { useState, useMemo } from 'react';
import { useFormContext, useFieldArray } from 'react-hook-form';
import { Plus, Trash2, Search, Package } from 'lucide-react';

import {
  FormField,
  FormItem,
  FormControl,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Alert, AlertDescription } from '@/components/ui/alert';

// For product context - will need to be implemented
// import { useProducts } from '@/context/ProductProvider';

/**
 * InvoiceItemsStep - Step 3 of Invoice Creation Wizard
 * 
 * Features:
 * - Dynamic line item management (add/remove)
 * - Product picker with search and auto-fill
 * - Live price calculation per line
 * - Discount support (percentage or amount)
 * - Tax rate configuration per item
 * - Real-time totals display
 * 
 * UX: Matches quote creation with same table design and colors
 */
export default function InvoiceItemsStep({ invoiceData }: { invoiceData: any }) {
  const { control, watch, setValue } = useFormContext();
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });
  
  const items = watch('items') || [];
  
  const [selectedItemIndex, setSelectedItemIndex] = useState<number | null>(null);
  const [productSearchOpen, setProductSearchOpen] = useState(false);
  
  // Mock products - in real implementation, use useProducts() hook
  const products = useMemo(() => [
    { id: '1', name: 'Service Consulting', unitPrice: 500, taxRate: 20, unit: 'heure' },
    { id: '2', name: 'Développement Web', unitPrice: 750, taxRate: 20, unit: 'jour' },
    { id: '3', name: 'Maintenance', unitPrice: 300, taxRate: 20, unit: 'mois' },
    { id: '4', name: 'Hébergement', unitPrice: 150, taxRate: 20, unit: 'mois' },
  ], []);
  
  /**
   * Add new empty line item
   */
  const addNewItem = () => {
    append({
      productId: '',
      description: '',
      quantity: 1,
      unitPrice: 0,
      taxRate: 20,
      discountPercentage: 0,
      discountAmount: 0,
      unit: 'pièce',
      notes: '',
      sortOrder: fields.length,
    });
  };
  
  /**
   * Select product and populate item fields automatically
   */
  const handleProductSelect = (product: any, index: number) => {
    setValue(`items.${index}.productId`, product.id);
    setValue(`items.${index}.description`, product.name);
    setValue(`items.${index}.unitPrice`, product.unitPrice);
    setValue(`items.${index}.taxRate`, product.taxRate);
    setValue(`items.${index}.unit`, product.unit || 'pièce');
    
    setProductSearchOpen(false);
    setSelectedItemIndex(null);
  };
  
  /**
   * Calculate line total with discounts
   */
  const calculateLineTotal = (item: any) => {
    if (!item) return 0;
    
    const gross = (item.quantity || 0) * (item.unitPrice || 0);
    let discount = 0;
    
    if (item.discountPercentage && item.discountPercentage > 0) {
      discount += (gross * item.discountPercentage) / 100;
    }
    if (item.discountAmount && item.discountAmount > 0) {
      discount += item.discountAmount;
    }
    
    return Math.max(0, gross - discount);
  };
  
  /**
   * Calculate tax amount for line
   */
  const calculateLineTax = (item: any) => {
    const lineTotal = calculateLineTotal(item);
    const taxRate = item.taxRate || 20;
    return (lineTotal * taxRate) / 100;
  };
  
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">Articles de la facture</h2>
        <p className="text-sm text-muted-foreground">
          Ajoutez les produits ou services à facturer au client
        </p>
      </div>
      
      {fields.length === 0 ? (
        <Alert>
          <Package className="h-4 w-4" />
          <AlertDescription>
            Aucun article ajouté. Cliquez sur "Ajouter un article" pour commencer.
          </AlertDescription>
        </Alert>
      ) : (
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[40%]">Description</TableHead>
                <TableHead className="w-[10%]">Qté</TableHead>
                <TableHead className="w-[15%]">Prix Unit.</TableHead>
                <TableHead className="w-[10%]">TVA %</TableHead>
                <TableHead className="w-[15%]">Total HT</TableHead>
                <TableHead className="w-[10%]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fields.map((field, index) => {
                const item = items[index];
                const lineTotal = calculateLineTotal(item);
                const lineTax = calculateLineTax(item);
                
                return (
                  <TableRow key={field.id}>
                    <TableCell>
                      <div className="space-y-2">
                        {/* Product picker */}
                        <Popover
                          open={productSearchOpen && selectedItemIndex === index}
                          onOpenChange={(open) => {
                            setProductSearchOpen(open);
                            if (open) setSelectedItemIndex(index);
                          }}
                        >
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              className="w-full justify-start text-left font-normal"
                            >
                              <Search className="mr-2 h-3 w-3" />
                              {item.productId ? 'Produit sélectionné' : 'Choisir un produit'}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-80 p-0" align="start">
                            <Command>
                              <CommandInput placeholder="Rechercher un produit..." />
                              <CommandList>
                                <CommandEmpty>Aucun produit trouvé</CommandEmpty>
                                <CommandGroup>
                                  {products.map((product) => (
                                    <CommandItem
                                      key={product.id}
                                      value={product.id}
                                      onSelect={() => handleProductSelect(product, index)}
                                      className="cursor-pointer"
                                    >
                                      <div className="flex flex-col">
                                        <span className="font-medium">{product.name}</span>
                                        <span className="text-xs text-muted-foreground">
                                          {product.unitPrice} MAD / {product.unit}
                                        </span>
                                      </div>
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                        
                        {/* Description input */}
                        <FormField
                          control={control}
                          name={`items.${index}.description`}
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Input
                                  placeholder="Description de l'article..."
                                  {...field}
                                  className="text-sm"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </TableCell>
                    
                    <TableCell>
                      <FormField
                        control={control}
                        name={`items.${index}.quantity`}
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                className="w-20"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </TableCell>
                    
                    <TableCell>
                      <FormField
                        control={control}
                        name={`items.${index}.unitPrice`}
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                className="w-24"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </TableCell>
                    
                    <TableCell>
                      <FormField
                        control={control}
                        name={`items.${index}.taxRate`}
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                type="number"
                                min="0"
                                max="100"
                                {...field}
                                onChange={(e) => field.onChange(parseInt(e.target.value) || 20)}
                                className="w-16"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </TableCell>
                    
                    <TableCell>
                      <div className="text-sm space-y-1">
                        <div className="font-medium">
                          {lineTotal.toFixed(2)} MAD
                        </div>
                        <div className="text-xs text-muted-foreground">
                          +{lineTax.toFixed(2)} TVA
                        </div>
                      </div>
                    </TableCell>
                    
                    <TableCell>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => remove(index)}
                        disabled={fields.length === 1}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
      
      {/* Add item button */}
      <Button
        type="button"
        variant="outline"
        onClick={addNewItem}
        className="w-full"
      >
        <Plus className="mr-2 h-4 w-4" />
        Ajouter un article
      </Button>
      
      {/* Helper text with emoji */}
      <div className="text-sm text-muted-foreground bg-muted/50 p-4 rounded-lg">
        💡 <strong>Astuce:</strong> Utilisez le bouton "Choisir un produit" pour remplir automatiquement 
        les informations depuis votre catalogue. Vous pouvez aussi saisir manuellement.
      </div>
    </div>
  );
}

