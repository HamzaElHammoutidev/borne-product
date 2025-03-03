
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { format } from 'date-fns';
import { PlusCircle, Trash2 } from 'lucide-react';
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
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { useClient } from '@/context/ClientContext';
import { useInvoice, InvoiceItem } from '@/context/InvoiceContext';
import { useQuote } from '@/context/QuoteContext';

// Schema for form validation
const formSchema = z.object({
  clientId: z.string().min(1, { message: "Sélectionnez un client" }),
  date: z.string().min(1, { message: "La date est requise" }),
  dueDate: z.string().min(1, { message: "La date d'échéance est requise" }),
  notes: z.string().optional(),
  status: z.enum(["draft", "sent", "paid", "overdue", "cancelled"], {
    required_error: "Sélectionnez un statut",
  }),
  paymentMethod: z.string().optional(),
  paymentDate: z.string().optional(),
});

type InvoiceFormValues = z.infer<typeof formSchema>;

interface InvoiceFormProps {
  isEditing?: boolean;
}

const InvoiceForm: React.FC<InvoiceFormProps> = ({ isEditing = false }) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const { clients } = useClient();
  const { addInvoice, updateInvoice, getInvoiceById, createInvoiceFromQuote } = useInvoice();
  const { getQuoteById } = useQuote();
  
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [totalHT, setTotalHT] = useState(0);
  const [totalTTC, setTotalTTC] = useState(0);
  const [quoteId, setQuoteId] = useState<string | null>(null);

  // Parse query parameters
  const queryParams = new URLSearchParams(location.search);
  const quoteIdFromUrl = queryParams.get('quoteId');

  // Initialize form with default values or existing invoice data
  const form = useForm<InvoiceFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      clientId: "",
      date: format(new Date(), 'yyyy-MM-dd'),
      dueDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'), // 30 days from now
      notes: "",
      status: "draft",
      paymentMethod: "",
      paymentDate: "",
    },
  });

  // Load quote data if creating from quote
  useEffect(() => {
    if (quoteIdFromUrl && !isEditing) {
      const quote = getQuoteById(quoteIdFromUrl);
      if (quote) {
        setQuoteId(quote.id);
        form.reset({
          clientId: quote.clientId,
          date: format(new Date(), 'yyyy-MM-dd'),
          dueDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
          notes: quote.notes,
          status: "draft",
          paymentMethod: "",
          paymentDate: "",
        });
        setItems([...quote.items]);
        setTotalHT(quote.totalHT);
        setTotalTTC(quote.totalTTC);
      }
    }
  }, [quoteIdFromUrl, getQuoteById, form, isEditing]);

  // Load existing invoice data if editing
  useEffect(() => {
    if (isEditing && id) {
      const invoice = getInvoiceById(id);
      if (invoice) {
        form.reset({
          clientId: invoice.clientId,
          date: invoice.date,
          dueDate: invoice.dueDate,
          notes: invoice.notes,
          status: invoice.status,
          paymentMethod: invoice.paymentMethod || "",
          paymentDate: invoice.paymentDate || "",
        });
        setItems([...invoice.items]);
        setQuoteId(invoice.quoteId || null);
      } else {
        toast({
          variant: "destructive",
          title: "Erreur",
          description: "Facture non trouvée",
        });
        navigate("/invoices");
      }
    }
  }, [isEditing, id, getInvoiceById, form, navigate, toast]);

  // Recalculate totals when items change
  useEffect(() => {
    let sumHT = 0;
    let sumTTC = 0;

    items.forEach(item => {
      const lineTotal = item.quantity * item.unitPrice;
      sumHT += lineTotal;
      sumTTC += lineTotal * (1 + item.taxRate / 100);
    });

    setTotalHT(sumHT);
    setTotalTTC(sumTTC);
  }, [items]);

  // Handle adding a new item
  const handleAddItem = () => {
    const newItem: InvoiceItem = {
      id: Date.now().toString(),
      description: "",
      quantity: 1,
      unitPrice: 0,
      taxRate: 20, // Default tax rate of 20%
    };
    setItems([...items, newItem]);
  };

  // Handle removing an item
  const handleRemoveItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  // Handle changes to an item
  const handleItemChange = (id: string, field: keyof InvoiceItem, value: string | number) => {
    setItems(items.map(item => {
      if (item.id === id) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  // Handle form submission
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
        quoteId: quoteId || undefined,
      };

      if (isEditing && id) {
        await updateInvoice(id, invoiceData);
        toast({
          title: "Facture mise à jour",
          description: "La facture a été modifiée avec succès",
        });
      } else if (quoteId) {
        // Create invoice from quote
        await createInvoiceFromQuote(quoteId, values.dueDate);
        toast({
          title: "Facture créée",
          description: "La facture a été créée à partir du devis avec succès",
        });
      } else {
        await addInvoice(invoiceData);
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

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(amount);
  };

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
                      <SelectItem value="sent">Envoyée</SelectItem>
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

            {form.watch('status') === 'paid' && (
              <>
                <FormField
                  control={form.control}
                  name="paymentMethod"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Méthode de paiement</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Sélectionnez une méthode" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="cash">Espèces</SelectItem>
                          <SelectItem value="bank_transfer">Virement bancaire</SelectItem>
                          <SelectItem value="check">Chèque</SelectItem>
                          <SelectItem value="card">Carte bancaire</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="paymentDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date de paiement</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}
          </div>

          <div>
            <h3 className="text-lg font-medium mb-2">Articles</h3>
            <div className="rounded-md border mb-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[40%]">Description</TableHead>
                    <TableHead>Quantité</TableHead>
                    <TableHead>Prix unitaire</TableHead>
                    <TableHead>TVA (%)</TableHead>
                    <TableHead>Total HT</TableHead>
                    <TableHead>Total TTC</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="h-24 text-center">
                        Aucun article ajouté
                      </TableCell>
                    </TableRow>
                  )}
                  {items.map((item) => {
                    const lineTotal = item.quantity * item.unitPrice;
                    const lineTotalTTC = lineTotal * (1 + item.taxRate / 100);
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
                        <TableCell>
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            value={item.taxRate}
                            onChange={(e) => handleItemChange(item.id, 'taxRate', parseFloat(e.target.value) || 0)}
                            className="w-20"
                          />
                        </TableCell>
                        <TableCell>{formatCurrency(lineTotal)}</TableCell>
                        <TableCell>{formatCurrency(lineTotalTTC)}</TableCell>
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

            <div className="flex justify-end space-x-4 text-right">
              <div>
                <p className="text-sm text-muted-foreground">Total HT</p>
                <p className="text-xl font-semibold">{formatCurrency(totalHT)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total TTC</p>
                <p className="text-xl font-semibold">{formatCurrency(totalTTC)}</p>
              </div>
            </div>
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
