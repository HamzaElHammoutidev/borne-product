import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Quote, QuoteItem, QuoteStatus, UpdateQuoteInput } from '@bizsecure/shared';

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
import { useQuotes } from '@/context/QuoteProvider';
import { useClients } from '@/context/ClientProvider';
import { useTranslation } from '@/context/TranslationContext';

// Form schema
const formSchema = z.object({
  clientId: z.string().min(1, { message: "Client is required" }),
  date: z.string().min(1, { message: "Date is required" }),
  validUntil: z.string().min(1, { message: "Valid until date is required" }),
  status: z.string().min(1, { message: "Status is required" }),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface EditQuoteDialogProps {
  quote: Quote | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

const EditQuoteDialog: React.FC<EditQuoteDialogProps> = ({
  quote,
  isOpen,
  onClose,
  onSave
}) => {
  const { updateQuote, isUpdating: isLoading } = useQuotes();
  const { clients } = useClients();
  const { t } = useTranslation();
  
  const [items, setItems] = useState<QuoteItem[]>([]);
  const [totalHT, setTotalHT] = useState(0);
  const [totalTTC, setTotalTTC] = useState(0);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      clientId: quote?.clientId || "",
      date: quote?.date || format(new Date(), 'yyyy-MM-dd'),
      validUntil: quote?.validUntil || format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
      status: quote?.status || "draft",
      notes: quote?.notes || "",
    }
  });

  // Initialize form values when quote changes
  useEffect(() => {
    if (quote) {
      form.reset({
        clientId: quote.clientId,
        date: quote.date,
        validUntil: quote.validUntil,
        status: quote.status,
        notes: quote.notes || "",
      });
      setItems(quote.items || []);
    }
  }, [quote, form]);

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

  const handleAddItem = () => {
    const newItem: QuoteItem = {
      id: Date.now().toString(),
      description: "",
      quantity: 1,
      unitPrice: 0,
      taxRate: 20, // Default tax rate of 20%
    };
    setItems([...items, newItem]);
  };

  const handleRemoveItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const handleItemChange = (id: string, field: keyof QuoteItem, value: any) => {
    setItems(items.map(item => {
      if (item.id === id) {
        return { ...item, [field]: field === 'description' ? value : parseFloat(value) || 0 };
      }
      return item;
    }));
  };

  const handleSubmit = async (values: FormValues) => {
    // Check if quote exists and has an ID
    if (!quote || !quote.id) {
      console.error("Cannot update quote: quote or quote.id is missing");
      toast.error(t("quotes.updateError"));
      return;
    }

    // Make sure we have at least one item
    if (items.length === 0) {
      toast.error(t("quotes.noItems"));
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
      
      await updateQuote(quote.id, updateData);
      toast.success(t("quotes.updateSuccess"));
      onSave();
      onClose();
    } catch (error) {
      console.error("Error updating quote:", error);
      toast.error(t("quotes.updateError"));
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('quotes.editQuote')}</DialogTitle>
          <DialogDescription>
            {t('quotes.editDescription')}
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
                    <FormLabel>{t('quotes.client')}</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t('quotes.selectClient')} />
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

              {/* Status */}
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('quotes.status')}</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="draft">{t('quotes.draft')}</SelectItem>
                        <SelectItem value="sent">{t('quotes.sent')}</SelectItem>
                        <SelectItem value="accepted">{t('quotes.accepted')}</SelectItem>
                        <SelectItem value="rejected">{t('quotes.rejected')}</SelectItem>
                        <SelectItem value="expired">{t('quotes.expired')}</SelectItem>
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
                    <FormLabel>{t('quotes.date')}</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Valid Until */}
              <FormField
                control={form.control}
                name="validUntil"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('quotes.validUntil')}</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Items Section */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium">{t('quotes.items')}</h3>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={handleAddItem}
                >
                  <PlusCircle className="h-4 w-4 mr-2" />
                  {t('quotes.addItem')}
                </Button>
              </div>

              {items.length === 0 ? (
                <div className="text-center py-4 text-gray-500">
                  {t('quotes.noItems')}
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item, index) => (
                    <div key={item.id} className="grid grid-cols-12 gap-2 items-center border p-3 rounded-md">
                      <div className="col-span-12 md:col-span-4">
                        <FormLabel>{t('quotes.description')}</FormLabel>
                        <Input
                          value={item.description}
                          onChange={(e) => handleItemChange(item.id, 'description', e.target.value)}
                          placeholder={t('quotes.description')}
                        />
                      </div>
                      <div className="col-span-3 md:col-span-2">
                        <FormLabel>{t('quotes.quantity')}</FormLabel>
                        <Input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(item.id, 'quantity', e.target.value)}
                          min="1"
                        />
                      </div>
                      <div className="col-span-4 md:col-span-2">
                        <FormLabel>{t('quotes.unitPrice')}</FormLabel>
                        <Input
                          type="number"
                          value={item.unitPrice}
                          onChange={(e) => handleItemChange(item.id, 'unitPrice', e.target.value)}
                          min="0"
                          step="0.01"
                        />
                      </div>
                      <div className="col-span-3 md:col-span-2">
                        <FormLabel>{t('quotes.taxRate')}</FormLabel>
                        <Input
                          type="number"
                          value={item.taxRate}
                          onChange={(e) => handleItemChange(item.id, 'taxRate', e.target.value)}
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
                          <span className="sr-only">{t('quotes.removeItem')}</span>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Totals */}
              <div className="flex flex-col items-end space-y-2 border-t pt-4">
                <div className="flex justify-between w-full md:w-1/3">
                  <span>{t('quotes.totalHT')}:</span>
                  <span>{new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(totalHT)}</span>
                </div>
                <div className="flex justify-between w-full md:w-1/3">
                  <span>{t('quotes.totalTTC')}:</span>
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
                  <FormLabel>{t('quotes.notes')}</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={4} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button variant="outline" type="button" onClick={onClose}>
                {t('cancel')}
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? t('saving') : t('save')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default EditQuoteDialog; 