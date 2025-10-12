import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Invoice, InvoiceItem, InvoiceStatus, UpdateInvoiceInput } from '@/shared/types/shared';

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
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { CalendarIcon, PlusCircle, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useInvoice } from '@/context/InvoiceProvider';
import { useClients } from '@/context/ClientProvider';
import { useQuotes } from '@/context/QuoteProvider';
import { useTranslation } from '@/context/TranslationContext';

// Form schema
const formSchema = z.object({
  clientId: z.string().min(1, { message: "Client est requis" }),
  date: z.string().min(1, { message: "Date est requise" }),
  dueDate: z.string().min(1, { message: "Date d'échéance est requise" }),
  status: z.string().min(1, { message: "Statut est requis" }),
  notes: z.string().optional(),
  quoteId: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface EditInvoiceDialogProps {
  invoice: Invoice | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

const EditInvoiceDialog: React.FC<EditInvoiceDialogProps> = ({
  invoice,
  isOpen,
  onClose,
  onSave
}) => {
  const { updateInvoice, isLoading } = useInvoice();
  const { clients } = useClients();
  const { quotes } = useQuotes();
  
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

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      clientId: invoice?.clientId || "",
      date: invoice?.date || format(new Date(), 'yyyy-MM-dd'),
      dueDate: invoice?.dueDate || format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
      status: invoice?.status || "draft",
      notes: invoice?.notes || "",
      quoteId: invoice?.quoteId || "",
    }
  });

  // Initialize form values when invoice changes
  useEffect(() => {
    if (invoice) {
      form.reset({
        clientId: invoice.clientId,
        date: invoice.date,
        dueDate: invoice.dueDate,
        status: invoice.status,
        notes: invoice.notes || "",
        quoteId: invoice.quoteId || "",
      });
      setItems(invoice.items || []);
    }
  }, [invoice, form]);

  // Recalculate totals when items change
  useEffect(() => {
    let sumHT = 0;
    let sumTTC = 0;

    items.forEach(item => {
      const lineTotal = item.quantity * item.unitPrice;
      sumHT += lineTotal;
      sumTTC += lineTotal * (1 + item.tax / 100);
    });

    setTotalHT(sumHT);
    setTotalTTC(sumTTC);
  }, [items]);

  const handleAddItem = () => {
    const newItem: InvoiceItem = {
      id: Date.now().toString(),
      description: "",
      quantity: 1,
      unitPrice: 0,
      tax: 20, // Default tax rate of 20%
    };
    setItems([...items, newItem]);
  };

  const handleRemoveItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const handleItemChange = (id: string, field: keyof InvoiceItem, value: any) => {
    setItems(items.map(item => {
      if (item.id === id) {
        return { ...item, [field]: field === 'description' ? value : parseFloat(value) || 0 };
      }
      return item;
    }));
  };

  const handleSubmit = async (values: FormValues) => {
    // Check if invoice exists and has an ID
    if (!invoice || !invoice.id) {
      console.error("Cannot update invoice: invoice or invoice.id is missing");
      toast.error("Erreur de mise à jour");
      return;
    }

    // Make sure we have at least one item
    if (items.length === 0) {
      toast.error("Veuillez ajouter au moins un article");
      return;
    }
    
    try {
      // Create update object
      const updateData = {
        ...values,
        items,
        totalHT,
        totalTTC,
      };
      
      await updateInvoice(invoice.id, updateData);
      toast.success("Facture mise à jour avec succès");
      onSave();
      onClose();
    } catch (error) {
      console.error("Error updating invoice:", error);
      toast.error("Erreur lors de la mise à jour de la facture");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Modifier la facture</DialogTitle>
          <DialogDescription>
            Modifiez les détails de la facture ci-dessous.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Client Selection */}
              <FormField
                control={form.control}
                name="clientId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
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

              {/* Status */}
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Statut</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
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

              {/* Date */}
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

              {/* Due Date */}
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

              {/* Quote Reference */}
              <FormField
                control={form.control}
                name="quoteId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Devis associé (optionnel)</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value || ""}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionnez un devis" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="">Aucun devis</SelectItem>
                        {quotes
                          .filter(quote => quote.clientId === form.getValues().clientId)
                          .map((quote) => (
                            <SelectItem key={quote.id} value={quote.id}>
                              {quote.number}
                            </SelectItem>
                          ))
                        }
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Items Section */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium">Articles</h3>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={handleAddItem}
                >
                  <PlusCircle className="h-4 w-4 mr-2" />
                  Ajouter un article
                </Button>
              </div>

              {items.length === 0 ? (
                <div className="text-center py-4 text-gray-500">
                  Aucun article. Ajoutez-en au moins un.
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item, index) => (
                    <div key={item.id} className="grid grid-cols-12 gap-2 items-center border p-3 rounded-md">
                      <div className="col-span-12 md:col-span-4">
                        <FormLabel>Description</FormLabel>
                        <Input
                          value={item.description}
                          onChange={(e) => handleItemChange(item.id, 'description', e.target.value)}
                          placeholder="Description de l'article"
                        />
                      </div>
                      <div className="col-span-3 md:col-span-2">
                        <FormLabel>Quantité</FormLabel>
                        <Input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(item.id, 'quantity', e.target.value)}
                          min="1"
                        />
                      </div>
                      <div className="col-span-4 md:col-span-2">
                        <FormLabel>Prix unitaire</FormLabel>
                        <Input
                          type="number"
                          value={item.unitPrice}
                          onChange={(e) => handleItemChange(item.id, 'unitPrice', e.target.value)}
                          min="0"
                          step="0.01"
                        />
                      </div>
                      <div className="col-span-3 md:col-span-2">
                        <FormLabel>TVA (%)</FormLabel>
                        <Input
                          type="number"
                          value={item.tax}
                          onChange={(e) => handleItemChange(item.id, 'tax', e.target.value)}
                          min="0"
                          max="100"
                        />
                      </div>
                      <div className="col-span-2 md:col-span-1 flex items-end justify-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveItem(item.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                          <span className="sr-only">Supprimer</span>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Totals */}
              <div className="flex flex-col items-end space-y-2 border-t pt-4">
                <div className="flex justify-between w-full md:w-1/3">
                  <span>Total HT:</span>
                  <span>{new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(totalHT)}</span>
                </div>
                <div className="flex justify-between w-full md:w-1/3">
                  <span>Total TTC:</span>
                  <span>{new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(totalTTC)}</span>
                </div>
              </div>
            </div>

            {/* Notes */}
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={4} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button variant="outline" type="button" onClick={onClose}>
                Annuler
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Enregistrement..." : "Enregistrer"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default EditInvoiceDialog; 