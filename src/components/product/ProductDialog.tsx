import React from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useProduct, Product, ProductType } from '@/context/ProductContext';

// Form validation schema
const formSchema = z.object({
  code: z.string().min(1, { message: "Le code est requis" }),
  name: z.string().min(1, { message: "Le nom est requis" }),
  type: z.enum(["product", "service"], { required_error: "Le type est requis" }),
  categoryId: z.string().optional(),
  description: z.string().optional(),
  sellingPrice: z.coerce.number().min(0, { message: "Le prix doit être positif" }),
  costPrice: z.coerce.number().min(0, { message: "Le coût doit être positif" }),
  vatRate: z.coerce.number().min(0, { message: "Le taux de TVA doit être positif" }),
  inStock: z.coerce.number().min(0, { message: "Le stock initial doit être positif" }).optional(),
  lowStockThreshold: z.coerce.number().min(0, { message: "Le stock minimum doit être positif" }).optional(),
  unit: z.string().optional(),
  barcode: z.string().optional(),
  supplier: z.string().optional(),
  isActive: z.boolean().default(true),
});

type FormValues = z.infer<typeof formSchema>;

interface ProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productToEdit?: Product | null;
}

const ProductDialog: React.FC<ProductDialogProps> = ({ open, onOpenChange, productToEdit }) => {
  const { addProduct, updateProduct, categories } = useProduct();
  const isEditing = !!productToEdit;
  const product = productToEdit || null;

  const defaultValues = isEditing && product
    ? {
        ...product,
        // Convert undefined values to empty strings for the form
        categoryId: product.categoryId || "",
        description: product.description || "",
        unit: product.unit || "",
        barcode: product.barcode || "",
        supplier: product.supplier || "",
      }
    : {
        code: "",
        name: "",
        type: "product" as ProductType,
        categoryId: "",
        description: "",
        sellingPrice: 0,
        costPrice: 0,
        vatRate: 20, // Default TVA rate
        inStock: 0,
        lowStockThreshold: 0,
        unit: "",
        barcode: "",
        supplier: "",
        isActive: true,
      };

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  const productType = form.watch("type");

  const onSubmit = async (values: FormValues) => {
    try {
      if (isEditing && product) {
        await updateProduct(product.id, values);
      } else {
        await addProduct(values as Omit<Product, 'id' | 'createdAt' | 'updatedAt'>);
      }
      onOpenChange(false);
      form.reset(defaultValues);
    } catch (error) {
      console.error('Error saving product:', error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Modifier' : 'Ajouter'} un produit ou service</DialogTitle>
          <DialogDescription>
            Remplissez les informations ci-dessous pour {isEditing ? 'modifier' : 'ajouter'} un produit ou service à votre catalogue.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Code / Référence*</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="REF-001" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type*</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionner un type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="product">Produit (avec stock)</SelectItem>
                        <SelectItem value="service">Service (sans stock)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Désignation*</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Nom du produit/service" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Catégorie</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionner une catégorie" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">Aucune catégorie</SelectItem>
                        {categories.map(category => (
                          <SelectItem key={category.id} value={category.id}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="sellingPrice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prix de vente HT*</FormLabel>
                    <FormControl>
                      <Input type="number" min="0" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="vatRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Taux de TVA (%)*</FormLabel>
                    <FormControl>
                      <Input type="number" min="0" max="100" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="costPrice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prix de revient/coût</FormLabel>
                    <FormControl>
                      <Input type="number" min="0" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unité de mesure</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="ex: pièce, kg, heure..." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {productType === "product" && (
                <>
                  <FormField
                    control={form.control}
                    name="inStock"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Quantité en stock (initiale)</FormLabel>
                        <FormControl>
                          <Input type="number" min="0" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="lowStockThreshold"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Seuil d'alerte / Stock minimum</FormLabel>
                        <FormControl>
                          <Input type="number" min="0" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </>
              )}

              <FormField
                control={form.control}
                name="barcode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Code-barres (optionnel)</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="EAN, UPC..." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="supplier"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fournisseur principal</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Nom du fournisseur" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description détaillée</FormLabel>
                  <FormControl>
                    <Textarea 
                      {...field} 
                      placeholder="Description détaillée du produit ou service" 
                      className="h-20"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Annuler
              </Button>
              <Button type="submit">
                {isEditing ? 'Mettre à jour' : 'Ajouter'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default ProductDialog;
