
import React, { useState, useEffect } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useProduct, Product } from '@/context/ProductContext';

const formSchema = z.object({
  quantity: z.coerce.number().positive("La quantité doit être positive"),
  direction: z.enum(["in", "out"]),
  reason: z.enum(["purchase", "sale", "return", "adjustment", "other"]),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface StockMovementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productId: string | null;
}

const StockMovementDialog: React.FC<StockMovementDialogProps> = ({
  open,
  onOpenChange,
  productId
}) => {
  const { products, updateStock } = useProduct();
  const [product, setProduct] = useState<Product | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      quantity: 1,
      direction: "in",
      reason: "purchase",
      notes: "",
    },
  });

  useEffect(() => {
    if (productId) {
      const foundProduct = products.find(p => p.id === productId);
      if (foundProduct && foundProduct.type === 'product') {
        setProduct(foundProduct);
      } else {
        toast.error("Ce produit n'est pas disponible ou n'est pas un produit physique");
        onOpenChange(false);
      }
    } else {
      setProduct(null);
    }
  }, [productId, products, onOpenChange]);

  const reasonOptions = [
    { value: "purchase", label: "Achat" },
    { value: "sale", label: "Vente" },
    { value: "return", label: "Retour" },
    { value: "adjustment", label: "Ajustement" },
    { value: "other", label: "Autre" },
  ] as const;

  const onSubmit = async (values: FormValues) => {
    if (!product || !productId) {
      toast.error("Produit non trouvé");
      return;
    }

    try {
      await updateStock(
        productId,
        values.quantity,
        values.direction,
        "Mouvement manuel",
        values.reason,
        values.notes
      );
      
      onOpenChange(false);
      form.reset();
    } catch (error) {
      // Error is already handled by the context
      console.error("Erreur lors de la mise à jour du stock:", error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Mouvement de stock</DialogTitle>
          <DialogDescription>
            {product ? `Ajuster le stock pour ${product.name}` : "Chargement..."}
          </DialogDescription>
        </DialogHeader>

        {product && (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Quantité</FormLabel>
                      <FormControl>
                        <Input type="number" min="1" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="direction"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Direction</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Sélectionner" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="in">Entrée</SelectItem>
                          <SelectItem value="out">Sortie</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="reason"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Motif</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Sélectionner" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {reasonOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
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
                  name="notes"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Notes additionnelles..."
                          className="resize-none"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="bg-muted p-3 rounded-md text-sm">
                <p>Stock actuel: <strong>{product.inStock}</strong></p>
                {form.watch("direction") === "in" && (
                  <p>
                    Nouveau stock: <strong>{product.inStock + (form.watch("quantity") || 0)}</strong>
                  </p>
                )}
                {form.watch("direction") === "out" && (
                  <p>
                    Nouveau stock: <strong>{Math.max(0, product.inStock - (form.watch("quantity") || 0))}</strong>
                    {product.inStock < (form.watch("quantity") || 0) && (
                      <span className="text-destructive block mt-1">
                        Attention: Stock insuffisant!
                      </span>
                    )}
                  </p>
                )}
              </div>

              <DialogFooter>
                <Button type="submit">Enregistrer</Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default StockMovementDialog;
