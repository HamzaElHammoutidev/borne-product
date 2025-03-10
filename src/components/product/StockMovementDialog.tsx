
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useProduct, Product, StockMovement } from '@/context/ProductContext';
import { ArrowDownCircle, ArrowUpCircle, Pencil } from 'lucide-react';

// Form validation schema
const formSchema = z.object({
  type: z.enum(["in", "out", "adjustment"], { required_error: "Le type de mouvement est requis" }),
  quantity: z.coerce.number().min(0.01, { message: "La quantité doit être positive" }),
  reference: z.string().optional(),
  referenceType: z.enum(["purchase", "sale", "return", "inventory", "initial"], { required_error: "Le type de référence est requis" }),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface StockMovementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  direction?: 'in' | 'out';
}

const StockMovementDialog: React.FC<StockMovementDialogProps> = ({ 
  open, 
  onOpenChange, 
  product, 
  direction = 'in' 
}) => {
  const { updateStock, getStockMovementsByProduct } = useProduct();
  const [activeTab, setActiveTab] = useState("add-movement");
  
  // Safely handle if product is null
  if (!product && open) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Erreur</DialogTitle>
            <DialogDescription>
              Aucun produit sélectionné.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => onOpenChange(false)}>Fermer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }
  
  // Get product stock movements - only if product exists
  const stockMovements = product ? getStockMovementsByProduct(product.id) : [];

  const defaultValues = {
    type: direction as const,
    quantity: 1,
    reference: "",
    referenceType: "purchase" as const,
    notes: "",
  };

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  const movementType = form.watch("type");

  const onSubmit = async (values: FormValues) => {
    try {
      if (product) {
        await updateStock(
          product.id,
          values.quantity,
          values.type as 'in' | 'out',
          values.reference || "",
          values.referenceType as 'purchase' | 'sale' | 'return' | 'adjustment' | 'other',
          values.notes || undefined
        );
        form.reset(defaultValues);
        setActiveTab("movement-history");
      }
    } catch (error) {
      console.error('Error updating stock:', error);
    }
  };

  const getMovementTypeLabel = (type: string) => {
    switch (type) {
      case 'in': return "Entrée";
      case 'out': return "Sortie";
      case 'adjustment': return "Ajustement";
      default: return type;
    }
  };

  const getReferenceTypeLabel = (type?: string) => {
    if (!type) return "";
    
    switch (type) {
      case 'purchase': return "Achat";
      case 'sale': return "Vente";
      case 'return': return "Retour";
      case 'inventory': return "Inventaire";
      case 'initial': return "Stock initial";
      default: return type;
    }
  };

  if (!product) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Gestion du stock - {product.name}</DialogTitle>
          <DialogDescription>
            Stock actuel: <span className="font-bold">{product.inStock}</span> {product.unit || "unités"}
            {product.lowStockThreshold && product.inStock <= product.lowStockThreshold && (
              <span className="ml-2 text-amber-600 font-medium">
                ⚠️ Stock en dessous du seuil minimum ({product.lowStockThreshold})
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="add-movement" value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="add-movement">Nouveau mouvement</TabsTrigger>
            <TabsTrigger value="movement-history">Historique ({stockMovements.length})</TabsTrigger>
          </TabsList>
          
          <TabsContent value="add-movement" className="space-y-4 py-4">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Type de mouvement*</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Sélectionner un type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="in">Entrée de stock</SelectItem>
                            <SelectItem value="out">Sortie de stock</SelectItem>
                            <SelectItem value="adjustment">Ajustement (inventaire)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="quantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {movementType === "adjustment" ? "Nouvelle quantité totale*" : "Quantité*"}
                        </FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="0" 
                            step="1" 
                            {...field} 
                          />
                        </FormControl>
                        {movementType === "adjustment" && (
                          <p className="text-xs text-muted-foreground">
                            Ceci remplacera le stock actuel par cette valeur
                          </p>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="referenceType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Motif*</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Sélectionner un motif" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {movementType === "in" && (
                              <>
                                <SelectItem value="purchase">Achat</SelectItem>
                                <SelectItem value="return">Retour client</SelectItem>
                                <SelectItem value="inventory">Correction inventaire</SelectItem>
                              </>
                            )}
                            {movementType === "out" && (
                              <>
                                <SelectItem value="sale">Vente</SelectItem>
                                <SelectItem value="return">Retour fournisseur</SelectItem>
                                <SelectItem value="inventory">Correction inventaire</SelectItem>
                              </>
                            )}
                            {movementType === "adjustment" && (
                              <SelectItem value="inventory">Inventaire physique</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="reference"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Référence document</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            placeholder="N° facture, bon de livraison..."
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea 
                          {...field} 
                          placeholder="Notes ou commentaires sur ce mouvement de stock" 
                          className="h-20"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                    Fermer
                  </Button>
                  <Button type="submit">
                    Enregistrer le mouvement
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </TabsContent>
          
          <TabsContent value="movement-history" className="space-y-4 py-4">
            {stockMovements.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Aucun mouvement de stock enregistré pour ce produit.
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Quantité</TableHead>
                      <TableHead>Motif</TableHead>
                      <TableHead>Référence</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stockMovements.map((movement) => (
                      <TableRow key={movement.id}>
                        <TableCell>
                          {format(new Date(movement.createdAt), 'dd/MM/yyyy')}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {movement.direction === 'in' && (
                              <ArrowUpCircle className="h-4 w-4 text-green-600" />
                            )}
                            {movement.direction === 'out' && (
                              <ArrowDownCircle className="h-4 w-4 text-red-600" />
                            )}
                            {movement.direction === 'adjustment' && (
                              <Pencil className="h-4 w-4 text-blue-600" />
                            )}
                            {getMovementTypeLabel(movement.direction)}
                          </div>
                        </TableCell>
                        <TableCell className={
                          movement.direction === 'in' ? 'text-green-600 font-medium' : 
                          movement.direction === 'out' ? 'text-red-600 font-medium' : 
                          'text-blue-600 font-medium'
                        }>
                          {movement.direction === 'in' ? '+' : movement.direction === 'out' ? '-' : '='}{movement.quantity}
                        </TableCell>
                        <TableCell>
                          {getReferenceTypeLabel(movement.reason)}
                        </TableCell>
                        <TableCell>
                          {movement.source || '—'}
                        </TableCell>
                        <TableCell>
                          {movement.notes || '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            
            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Fermer
              </Button>
            </DialogFooter>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default StockMovementDialog;
