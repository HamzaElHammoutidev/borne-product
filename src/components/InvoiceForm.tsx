import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { format } from 'date-fns';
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
import { useInvoice, Invoice, InvoiceItem } from '@/context/InvoiceContext';
import { useQuote } from '@/context/QuoteContext';
import { useProduct, Product } from '@/context/ProductContext';

const formSchema = z.object({
  clientId: z.string().min(1, { message: "Sélectionnez un client" }),
  quoteId: z.string().optional(),
  date: z.string().min(1, { message: "La date est requise" }),
  dueDate: z.string().min(1, { message: "La date d'échéance est requise" }),
  notes: z.string().optional(),
  description: z.string().optional(),
  status: z.enum(["draft", "paid", "overdue", "cancelled"], {
    required_error: "Sélectionnez un statut",
  }),
  vatRate: z.coerce.number().min(0).max(100),
});

type InvoiceFormValues = z.infer<typeof formSchema>;

interface InvoiceFormProps {
  isEditing?: boolean;
  initialQuoteId?: string | null;
}

const InvoiceForm: React.FC<InvoiceFormProps> = ({ isEditing = false, initialQuoteId = null }) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { clients } = useClient();
  const { addInvoice, updateInvoice, getInvoiceById } = useInvoice();
  const { quotes, getQuoteById } = useQuote();
  const { products, updateStock } = useProduct();
  
  // Static client data for dropdown
  const staticClients = [
    {
      id: '1',
      name: 'ABC Corporation',
      email: 'contact@abc-corp.com',
      phone: '+212 522 123 456',
      address: '123 Business Ave, Casablanca',
      enterpriseId: 'enterprise1',
      ice: '001122334455',
      rc: '12345',
      createdAt: '2024-01-15T10:00:00Z',
      updatedAt: '2024-01-15T10:00:00Z'
    },
    {
      id: '2',
      name: 'Maroc Digital',
      email: 'info@marocdigital.ma',
      phone: '+212 537 987 654',
      address: '456 Tech Street, Rabat',
      enterpriseId: 'enterprise1',
      ice: '998877665544',
      rc: '54321',
      createdAt: '2024-02-10T14:30:00Z',
      updatedAt: '2024-02-10T14:30:00Z'
    },
    {
      id: '3',
      name: 'Atlas Services',
      email: 'service@atlas-services.ma',
      phone: '+212 524 567 890',
      address: '789 Mountain Road, Marrakech',
      enterpriseId: 'enterprise1',
      ice: '123456789012',
      rc: '67890',
      createdAt: '2024-03-05T09:15:00Z',
      updatedAt: '2024-03-05T09:15:00Z'
    },
    {
      id: '4',
      name: 'Tech Solutions SARL',
      email: 'contact@techsolutions.ma',
      phone: '+212 525 111 222',
      address: '321 Innovation Blvd, Casablanca',
      enterpriseId: 'enterprise1',
      ice: '112233445566',
      rc: '11111',
      createdAt: '2024-04-20T16:45:00Z',
      updatedAt: '2024-04-20T16:45:00Z'
    },
    {
      id: '5',
      name: 'Digital Agency Pro',
      email: 'hello@digitalagency.ma',
      phone: '+212 526 333 444',
      address: '654 Digital Plaza, Rabat',
      enterpriseId: 'enterprise1',
      ice: '223344556677',
      rc: '22222',
      createdAt: '2024-05-12T11:20:00Z',
      updatedAt: '2024-05-12T11:20:00Z'
    },
    {
      id: '6',
      name: 'Morocco Consulting',
      email: 'info@morocco-consulting.ma',
      phone: '+212 527 555 666',
      address: '987 Consulting Center, Fes',
      enterpriseId: 'enterprise1',
      ice: '334455667788',
      rc: '33333',
      createdAt: '2024-06-08T13:10:00Z',
      updatedAt: '2024-06-08T13:10:00Z'
    }
  ];
  
  // Combine static clients with API clients, prioritizing static clients
  const allClients = [...staticClients, ...(Array.isArray(clients) ? clients : [])];
  
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [totalHT, setTotalHT] = useState(0);
  const [totalTTC, setTotalTTC] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState(false);

  const getInvoiceSettings = () => {
    const savedSettings = localStorage.getItem('invoiceSettings');
    if (savedSettings) {
      try {
        return JSON.parse(savedSettings);
      } catch (error) {
        console.error('Error parsing invoice settings:', error);
      }
    }
    return { paymentDueInDays: '30', defaultVatRate: '20' };
  };

  const invoiceSettings = getInvoiceSettings();

  const form = useForm<InvoiceFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      clientId: "",
      quoteId: initialQuoteId || "none",
      date: format(new Date(), 'yyyy-MM-dd'),
      dueDate: format(new Date(Date.now() + parseInt(invoiceSettings.paymentDueInDays) * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
      notes: "",
      description: "",
      status: "draft",
      vatRate: parseInt(invoiceSettings.defaultVatRate),
    },
  });

  useEffect(() => {
    if (isEditing && id) {
      const invoice = getInvoiceById(id);
      if (invoice) {
        form.reset({
          clientId: invoice.clientId,
          quoteId: invoice.quoteId || "none",
          date: invoice.date,
          dueDate: invoice.dueDate,
          notes: invoice.notes,
          description: invoice.description || "",
          status: invoice.status,
          vatRate: invoice.vatRate || parseInt(invoiceSettings.defaultVatRate),
        });
        setItems([...invoice.items]);
      } else {
        toast({
          variant: "destructive",
          title: "Erreur",
          description: "Facture non trouvée",
        });
        navigate("/invoices");
      }
    } else if (initialQuoteId) {
      const quote = getQuoteById(initialQuoteId);
      if (quote) {
        form.reset({
          clientId: quote.clientId,
          quoteId: quote.id,
          date: format(new Date(), 'yyyy-MM-dd'),
          dueDate: format(new Date(Date.now() + parseInt(invoiceSettings.paymentDueInDays) * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
          notes: quote.notes,
          description: quote.description || "",
          status: "draft",
          vatRate: quote.vatRate || parseInt(invoiceSettings.defaultVatRate),
        });
        setItems([...quote.items]);
      } else {
        toast({
          variant: "destructive",
          title: "Erreur",
          description: "Devis non trouvé",
        });
      }
    }
  }, [isEditing, id, initialQuoteId, getInvoiceById, getQuoteById, form, navigate, toast, invoiceSettings.defaultVatRate, invoiceSettings.paymentDueInDays]);

  const handleQuoteChange = (quoteId: string) => {
    form.setValue("quoteId", quoteId);
    
    if (quoteId === "none") {
      return;
    }
    
    const quote = getQuoteById(quoteId);
    if (quote) {
      form.setValue("clientId", quote.clientId);
      form.setValue("description", quote.description || "");
      form.setValue("notes", quote.notes || "");
      form.setValue("vatRate", quote.vatRate || parseInt(invoiceSettings.defaultVatRate));
      setItems([...quote.items]);
      toast({
        title: "Devis sélectionné",
        description: `Les informations du devis ${quote.number} ont été importées.`,
      });
    }
  };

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
    const newItem: InvoiceItem = {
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

  const handleItemChange = (id: string, field: keyof InvoiceItem, value: string | number) => {
    setItems(items.map(item => {
      if (item.id === id) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  const handleAddProduct = (product: Product) => {
    const newItem: InvoiceItem = {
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

  const handleStockUpdate = async (invoiceData: InvoiceFormValues, items: InvoiceItem[]) => {
    if (!isEditing || (isEditing && invoiceData.status === 'paid')) {
      const itemsToProcess = items.filter(item => {
        const product = products.find(p => p.name === item.description);
        return product && product.type === 'product';
      });
      
      for (const item of itemsToProcess) {
        const product = products.find(p => p.name === item.description);
        if (product && product.type === 'product') {
          try {
            await updateStock(
              product.id,
              item.quantity,
              'out',
              `Facture ${invoiceData.quoteId ? `(Devis: ${invoiceData.quoteId})` : ''}`,
              'sale',
              `Vente sur facture`
            );
          } catch (error) {
            console.error(`Error updating stock for product ${product.name}:`, error);
          }
        }
      }
    }
  };

  const onSubmit = async (values: InvoiceFormValues) => {
    if (items.length === 0) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Ajoutez au moins un article à la facture",
      });
      return;
    }

    try {
      const invoiceData = {
        ...values,
        items,
        totalHT,
        totalTTC,
        quoteId: values.quoteId === "none" ? "" : values.quoteId || "",
        status: values.status || "draft",
        clientId: values.clientId,
        date: values.date,
        dueDate: values.dueDate,
        notes: values.notes || "",
        description: values.description || "",
        vatRate: values.vatRate,
      };

      if (isEditing && id) {
        await updateInvoice(id, invoiceData);
        
        const currentInvoice = getInvoiceById(id);
        if (currentInvoice && currentInvoice.status !== 'paid' && values.status === 'paid') {
          await handleStockUpdate(values, items);
        }
        
        toast({
          title: "Facture mise à jour",
          description: "La facture a été modifiée avec succès",
        });
      } else {
        const newInvoice = await addInvoice(invoiceData);
        
        if (values.status === 'paid') {
          await handleStockUpdate(values, items);
        }
        
        toast({
          title: "Facture créée",
          description: "La facture a été créée avec succès",
        });
      }
      navigate("/invoices");
    } catch (error) {
      console.error('Error saving invoice:', error);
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
                      {allClients.map((client) => (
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
              name="quoteId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Devis (optionnel)</FormLabel>
                  <Select 
                    onValueChange={(value) => handleQuoteChange(value)} 
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionnez un devis" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">Aucun devis</SelectItem>
                      {quotes.map((quote) => (
                        <SelectItem key={quote.id} value={quote.id}>
                          {quote.number} - {clients.find(client => client.id === quote.clientId)?.name}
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
                      <SelectItem value="paid">Payée</SelectItem>
                      <SelectItem value="overdue">En retard</SelectItem>
                      <SelectItem value="cancelled">Annulée</SelectItem>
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
              name="dueDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date d'échéance</FormLabel>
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
                    placeholder="Description générale de la facture..."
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
                    placeholder="Notes ou commentaires à ajouter à la facture..."
                    className="h-32"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex justify-end space-x-4">
            <Button type="button" variant="outline" onClick={() => navigate("/invoices")}>
              Annuler
            </Button>
            <Button type="submit">
              {isEditing ? "Mettre à jour" : "Créer"} la facture
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
};

export default InvoiceForm;
