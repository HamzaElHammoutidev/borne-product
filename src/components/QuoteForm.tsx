import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { format, addMonths } from 'date-fns';
import { fr } from 'date-fns/locale';
import { PlusCircle, Trash2, Search, Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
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
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useToast } from '@/hooks/use-toast';
import { useClient } from '@/context/ClientContext';
import { useQuote, Quote, QuoteItem } from '@/context/QuoteContext';
import { useProduct, Product } from '@/context/ProductContext';

const formSchema = z.object({
  clientId: z.string().min(1, { message: "Sélectionnez un client" }),
  date: z.string().min(1, { message: "La date est requise" }),
  validUntil: z.string().min(1, { message: "La date d'expiration est requise" }),
  notes: z.string().optional(),
  description: z.string().optional(),
  status: z.enum(["draft", "accepted", "rejected", "expired"], {
    required_error: "Sélectionnez un statut",
  }),
  validityPeriod: z.string().optional(),
  vatRate: z.coerce.number().min(0).max(100),
});

type QuoteFormValues = z.infer<typeof formSchema>;

interface QuoteFormProps {
  isEditing?: boolean;
}

const QuoteForm: React.FC<QuoteFormProps> = ({ isEditing = false }) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { clients } = useClient();
  const { addQuote, updateQuote, getQuoteById } = useQuote();
  const { products } = useProduct();
  
  const [items, setItems] = useState<QuoteItem[]>([]);
  const [totalHT, setTotalHT] = useState(0);
  const [totalTTC, setTotalTTC] = useState(0);
  
  const getQuoteSettings = () => {
    const savedSettings = localStorage.getItem('quoteSettings');
    if (savedSettings) {
      return JSON.parse(savedSettings);
    }
    return {
      validityPeriod: "1",
      defaultVatRate: "20",
    };
  };
  
  const quoteSettings = getQuoteSettings();
  
  const calculateValidUntilDate = (startDate: Date, months: number) => {
    return format(addMonths(startDate, months), 'yyyy-MM-dd');
  };

  const form = useForm<QuoteFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      clientId: "",
      date: format(new Date(), 'yyyy-MM-dd'),
      validUntil: calculateValidUntilDate(new Date(), parseInt(quoteSettings.validityPeriod)),
      notes: "",
      description: "",
      status: "draft",
      validityPeriod: quoteSettings.validityPeriod,
      vatRate: parseInt(quoteSettings.defaultVatRate),
    },
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState(false);

  useEffect(() => {
    if (isEditing && id) {
      const quote = getQuoteById(id);
      if (quote) {
        form.reset({
          clientId: quote.clientId,
          date: quote.date,
          validUntil: quote.validUntil,
          notes: quote.notes,
          description: quote.description || "",
          status: quote.status,
          validityPeriod: quoteSettings.validityPeriod,
          vatRate: quote.vatRate || parseInt(quoteSettings.defaultVatRate),
        });
        setItems([...quote.items]);
      } else {
        toast({
          variant: "destructive",
          title: "Erreur",
          description: "Devis non trouvé",
        });
        navigate("/quotes");
      }
    }
  }, [isEditing, id, getQuoteById, form, navigate, toast, quoteSettings.validityPeriod]);

  useEffect(() => {
    const dateValue = form.watch("date");
    const validityPeriodValue = form.watch("validityPeriod");
    
    if (dateValue && validityPeriodValue) {
      const newValidUntil = calculateValidUntilDate(
        new Date(dateValue), 
        parseInt(validityPeriodValue)
      );
      form.setValue("validUntil", newValidUntil);
      
      const currentNotes = form.watch("notes") || "";
      if (!currentNotes.includes("Devis valide jusqu'au")) {
        const formattedValidUntil = format(new Date(newValidUntil), 'dd MMMM yyyy', { locale: fr });
        const validityMessage = `Devis valide jusqu'au ${formattedValidUntil}`;
        const newNotes = currentNotes ? `${currentNotes}\n\n${validityMessage}` : validityMessage;
        form.setValue("notes", newNotes);
      }
    }
  }, [form.watch("date"), form.watch("validityPeriod")]);

  useEffect(() => {
    let sumHT = 0;
    const vatRate = form.watch("vatRate") || 0;

    items.forEach(item => {
      const lineTotal = item.quantity * item.unitPrice;
      sumHT += lineTotal;
    });

    setTotalHT(sumHT);
    setTotalTTC(sumHT * (1 + vatRate / 100));
  }, [items, form.watch("vatRate")]);

  const handleAddItem = () => {
    const newItem: QuoteItem = {
      id: Date.now().toString(),
      description: "",
      quantity: 1,
      unitPrice: 0,
    };
    setItems([...items, newItem]);
  };

  const handleRemoveItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const handleItemChange = (id: string, field: keyof QuoteItem, value: string | number) => {
    setItems(items.map(item => {
      if (item.id === id) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  const handleAddProduct = (product: Product) => {
    const newItem: QuoteItem = {
      id: Date.now().toString(),
      description: product.name,
      quantity: 1,
      unitPrice: product.sellingPrice,
    };
    setItems([...items, newItem]);
    
    if (!form.getValues("vatRate")) {
      form.setValue("vatRate", product.vatRate);
    }
    
    setIsProductDropdownOpen(false);
  };

  const onSubmit = async (values: QuoteFormValues) => {
    if (items.length === 0) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Ajoutez au moins un article au devis",
      });
      return;
    }

    try {
      const quoteData: Omit<Quote, "id" | "number" | "createdAt"> = {
        date: values.date,
        clientId: values.clientId,
        validUntil: values.validUntil,
        notes: values.notes || "",
        description: values.description || "",
        status: values.status,
        items,
        totalHT,
        totalTTC,
        vatRate: values.vatRate,
      };

      if (isEditing && id) {
        await updateQuote(id, quoteData);
        toast({
          title: "Devis mis à jour",
          description: "Le devis a été modifié avec succès",
        });
      } else {
        await addQuote(quoteData);
        toast({
          title: "Devis créé",
          description: "Le devis a été créé avec succès",
        });
      }
      navigate("/quotes");
    } catch (error) {
      console.error('Error saving quote:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Une erreur est survenue",
      });
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(amount);
  };

  const filteredProducts = products
    .filter(product => product.isActive)
    .filter(product => 
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (product.description && product.description.toLowerCase().includes(searchQuery.toLowerCase()))
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="space-y-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="clientId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Client</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionnez un client" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.name}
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
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Statut</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionnez un statut" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="draft">Brouillon</SelectItem>
                      <SelectItem value="accepted">Accepté</SelectItem>
                      <SelectItem value="rejected">Refusé</SelectItem>
                      <SelectItem value="expired">Expiré</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="validityPeriod"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Durée de validité</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionnez une durée" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="1">1 Mois</SelectItem>
                      <SelectItem value="2">2 Mois</SelectItem>
                      <SelectItem value="3">3 Mois</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="validUntil"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Valide jusqu'au</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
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
                  <FormLabel>Taux de TVA (%)</FormLabel>
                  <FormControl>
                    <Input type="number" min="0" max="100" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="mb-6">
            <h3 className="text-lg font-medium mb-2">Sélectionner des produits ou services du catalogue</h3>
            <Popover open={isProductDropdownOpen} onOpenChange={setIsProductDropdownOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start">
                  <Search className="mr-2 h-4 w-4" />
                  <span>Rechercher un produit ou service...</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-full p-0" align="start">
                <Command>
                  <CommandInput 
                    placeholder="Rechercher un produit..." 
                    value={searchQuery}
                    onValueChange={setSearchQuery}
                  />
                  <CommandList>
                    <CommandEmpty>Aucun produit trouvé</CommandEmpty>
                    <CommandGroup>
                      {filteredProducts.map((product) => (
                        <CommandItem
                          key={product.id}
                          onSelect={() => handleAddProduct(product)}
                          className="flex flex-col items-start"
                        >
                          <div className="font-medium">{product.name}</div>
                          <div className="text-xs text-muted-foreground">{formatCurrency(product.sellingPrice)} HT</div>
                          <div className="text-xs">
                            {product.type === 'product' && (
                              <span className={product.inStock <= 0 ? 'text-destructive' : ''}>
                                Stock: {product.inStock}
                              </span>
                            )}
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Description générale du devis..."
                    className="h-24"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div>
            <h3 className="text-lg font-medium mb-2">Articles</h3>
            <div className="rounded-md border mb-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[60%]">Description</TableHead>
                    <TableHead>Quantité</TableHead>
                    <TableHead>Prix unitaire</TableHead>
                    <TableHead>Total HT</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center">
                        Aucun article ajouté
                      </TableCell>
                    </TableRow>
                  )}
                  {items.map((item) => {
                    const lineTotal = item.quantity * item.unitPrice;
                    return (
                      <TableRow key={item.id}>
                        <TableCell>
                          <Input
                            value={item.description}
                            onChange={(e) => handleItemChange(item.id, 'description', e.target.value)}
                            placeholder="Description"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => handleItemChange(item.id, 'quantity', parseInt(e.target.value) || 0)}
                            className="w-20"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.unitPrice}
                            onChange={(e) => handleItemChange(item.id, 'unitPrice', parseFloat(e.target.value) || 0)}
                            className="w-24"
                          />
                        </TableCell>
                        <TableCell>{formatCurrency(lineTotal)}</TableCell>
                        <TableCell>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveItem(item.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={3} className="text-right font-medium">Total HT</TableCell>
                    <TableCell className="text-right">{formatCurrency(totalHT)}</TableCell>
                    <TableCell></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell colSpan={3} className="text-right font-medium">TVA ({form.watch("vatRate")}%)</TableCell>
                    <TableCell className="text-right">{formatCurrency(totalHT * (form.watch("vatRate") / 100))}</TableCell>
                    <TableCell></TableCell>
                  </TableRow>
                  <TableRow className="bg-primary/10">
                    <TableCell colSpan={3} className="text-right font-bold">Total TTC</TableCell>
                    <TableCell className="text-right font-bold text-lg">{formatCurrency(totalTTC)}</TableCell>
                    <TableCell></TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mb-6"
              onClick={handleAddItem}
            >
              <PlusCircle className="mr-2 h-4 w-4" />
              Ajouter un article
            </Button>
          </div>

          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Notes</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Notes ou commentaires à ajouter au devis..."
                    className="h-32"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex justify-end space-x-4">
            <Button type="button" variant="outline" onClick={() => navigate("/quotes")}>
              Annuler
            </Button>
            <Button type="submit">
              {isEditing ? "Mettre à jour" : "Créer"} le devis
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
};

export default QuoteForm;

