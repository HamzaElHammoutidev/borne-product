import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { format } from 'date-fns';
import { PlusCircle, Trash2, Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Invoice, InvoiceItem } from '@/shared/types/invoice';
import { Client, CreateClientInput } from '@/context/ClientProvider';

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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { useClients } from '@/context/ClientProvider';
import { useInvoice } from '@/context/InvoiceProvider';
import { useQuotes } from '@/context/QuoteProvider';
import { useNumbering } from '@/context/NumberingContext';

const formSchema = z.object({
  clientId: z.string().min(1, { message: "Sélectionnez un client" }),
  quoteId: z.string().optional(),
  invoiceNumber: z.string().min(1, { message: "Le numéro de facture est requis" }),
  issueDate: z.string().min(1, { message: "La date d'émission est requise" }),
  dueDate: z.string().min(1, { message: "La date d'échéance est requise" }),
  paymentTerms: z.string().optional(),
  notes: z.string().optional(),
});

const newClientSchema = z.object({
  name: z.string().min(1, { message: "Le nom est requis" }),
  email: z.string().email({ message: "Email invalide" }).optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
});

type InvoiceFormValues = z.infer<typeof formSchema>;
type NewClientValues = z.infer<typeof newClientSchema>;

interface InvoiceFormProps {
  isEditing?: boolean;
  isDialogMode?: boolean;
  onComplete?: () => void;
}

const InvoiceForm: React.FC<InvoiceFormProps> = ({ 
  isEditing = false, 
  isDialogMode = false,
  onComplete
}) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { clients, addClient } = useClients();
  const { addInvoice, updateInvoice, getInvoiceById } = useInvoice();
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
  const safeClients = [...staticClients, ...(Array.isArray(clients) ? clients : [])];
  const safeQuotes = Array.isArray(quotes) ? quotes : [];
  
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [totalHT, setTotalHT] = useState(0);
  const [totalTTC, setTotalTTC] = useState(0);
  const [isNewClientDialogOpen, setIsNewClientDialogOpen] = useState(false);

  const form = useForm<InvoiceFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      clientId: "",
      quoteId: "",
      invoiceNumber: "",
      issueDate: format(new Date(), 'yyyy-MM-dd'),
      dueDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
      paymentTerms: "Paiement à 30 jours",
      notes: "",
    },
  });

  const newClientForm = useForm<NewClientValues>({
    resolver: zodResolver(newClientSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      address: "",
    },
  });

  useEffect(() => {
    if (isEditing && id) {
      const invoice = getInvoiceById(id);
      if (invoice) {
        form.reset({
          clientId: invoice.clientId,
          quoteId: invoice.quoteId || "",
          invoiceNumber: invoice.invoiceNumber,
          issueDate: invoice.issueDate,
          dueDate: invoice.dueDate,
          paymentTerms: invoice.paymentTerms || "",
          notes: invoice.notes || "",
        });
        setItems([...invoice.items] as InvoiceItem[]);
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

  useEffect(() => {
    let sumHT = 0;
    let sumTTC = 0;

    items.forEach(item => {
      const lineTotal = item.quantity * item.unitPrice;
      sumHT += lineTotal;
      const vatAmount = lineTotal * (item.taxRate || 0) / 100;
      sumTTC += lineTotal + vatAmount;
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
      taxRate: 20,
      lineTotal: 0,
      vatAmount: 0,
      sortOrder: items.length,
      createdAt: new Date().toISOString(),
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

  const handleNewClientSubmit = async (data: NewClientValues) => {
    try {
      const newClient = await addClient({
        name: data.name,
        email: data.email || "",
        phone: data.phone || "",
        address: data.address || "",
      });
      
      form.setValue("clientId", newClient.id);
      
      newClientForm.reset();
      
      setIsNewClientDialogOpen(false);
      
      toast({
        title: "Client ajouté",
        description: `${data.name} a été ajouté avec succès.`,
      });
    } catch (error) {
      console.error('Error adding client:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible d'ajouter le client.",
      });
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
      console.log("InvoiceForm: Preparing to submit invoice with values:", values);
      
      // Validate the client ID
      if (!values.clientId) {
        console.error("InvoiceForm: Missing client ID");
        throw new Error("Veuillez sélectionner un client");
      }
      
      const invoiceData = {
        clientId: values.clientId,
        quoteId: values.quoteId || undefined,
        invoiceNumber: values.invoiceNumber,
        issueDate: values.issueDate,
        dueDate: values.dueDate,
        paymentTerms: values.paymentTerms || undefined,
        notes: values.notes || undefined,
        status: 'draft',
        number: values.invoiceNumber,
        date: values.issueDate,
        items: items.map(item => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          taxRate: item.taxRate || 20,
          sortOrder: item.sortOrder || 0
        }))
      };
      
      console.log("InvoiceForm: Submitting invoice data:", invoiceData);

      if (isEditing && id) {
        console.log(`InvoiceForm: Updating invoice ${id}`);
        await updateInvoice(id, invoiceData);
        toast({
          title: "Facture mise à jour",
          description: "La facture a été modifiée avec succès",
        });
      } else {
        console.log("InvoiceForm: Creating new invoice");
        const result = await addInvoice(invoiceData);
        console.log("InvoiceForm: Invoice creation result:", result);
        toast({
          title: "Facture créée",
          description: "La facture a été créée avec succès",
        });
      }
      
      if (onComplete) {
        onComplete();
      } else {
        navigate('/invoices');
      }
    } catch (error) {
      console.error("InvoiceForm: Error submitting form:", error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: error instanceof Error ? error.message : "Une erreur est survenue lors de la création de la facture",
      });
    }
  };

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
            <div className="space-y-2">
              <FormField
                control={form.control}
                name="clientId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client</FormLabel>
                    <div className="flex items-center space-x-2">
                      <Select 
                        value={field.value} 
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Sélectionnez un client" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {safeClients.map((client) => (
                            <SelectItem key={client.id} value={client.id}>
                              {client.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Dialog open={isNewClientDialogOpen} onOpenChange={setIsNewClientDialogOpen}>
                        <DialogTrigger asChild>
                          <Button type="button" variant="outline" size="icon">
                            <Plus className="h-4 w-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Ajouter un nouveau client</DialogTitle>
                            <DialogDescription>
                              Remplissez les informations du client ci-dessous.
                            </DialogDescription>
                          </DialogHeader>
                          <Form {...newClientForm}>
                            <form onSubmit={newClientForm.handleSubmit(handleNewClientSubmit)} className="space-y-4">
                              <FormField
                                control={newClientForm.control}
                                name="name"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Nom</FormLabel>
                                    <FormControl>
                                      <Input placeholder="Nom du client" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={newClientForm.control}
                                name="email"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Email</FormLabel>
                                    <FormControl>
                                      <Input placeholder="Email du client" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={newClientForm.control}
                                name="phone"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Téléphone</FormLabel>
                                    <FormControl>
                                      <Input placeholder="Téléphone du client" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={newClientForm.control}
                                name="address"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Adresse</FormLabel>
                                    <FormControl>
                                      <Input placeholder="Adresse du client" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              <DialogFooter>
                                <Button type="submit">Ajouter</Button>
                              </DialogFooter>
                            </form>
                          </Form>
                        </DialogContent>
                      </Dialog>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="quoteId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Devis (optionnel)</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionnez un devis" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="no-quote">Aucun devis</SelectItem>
                      {safeQuotes.map((quote) => (
                        <SelectItem key={quote.id} value={quote.id}>
                          {quote.number} - {safeClients.find(client => client.id === quote.clientId)?.name || 'Client inconnu'}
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
              name="invoiceNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Numéro de facture</FormLabel>
                  <FormControl>
                    <Input placeholder="INV-2024-001" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="issueDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date d'émission</FormLabel>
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
              name="paymentTerms"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Conditions de paiement</FormLabel>
                  <FormControl>
                    <Input placeholder="Paiement à 30 jours" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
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
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => {
                if (isDialogMode && onComplete) {
                  onComplete();
                } else {
                  navigate("/invoices");
                }
              }}
            >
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
