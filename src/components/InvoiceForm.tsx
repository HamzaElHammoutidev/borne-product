import React, { useState, useEffect, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { format } from 'date-fns';
import { Calendar } from "@/components/ui/calendar"
import { cn } from "@/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Plus, Trash } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area"
import { toast } from "sonner";
import { Client } from '@/services/clientService';
import { Quote } from '@/services/quoteService';

interface InvoiceFormProps {
  client: Client;
  quote?: Quote;
  onSubmit?: (invoiceData: any) => Promise<void>;
  onCancel: () => void;
}

interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
}

const InvoiceForm: React.FC<InvoiceFormProps> = ({ client, quote, onSubmit, onCancel }) => {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [dueDate, setDueDate] = useState<Date | undefined>(new Date());
  const [notes, setNotes] = useState('');
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  
  useEffect(() => {
    if (quote) {
      setLineItems(quote.items.map(item => ({
        id: uuidv4(),
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        taxRate: item.taxRate,
      })));
    } else {
      setLineItems([{
        id: uuidv4(),
        description: '',
        quantity: 1,
        unitPrice: 0,
        taxRate: 0,
      }]);
    }
  }, [quote]);

  const handleAddLineItem = () => {
    setLineItems([...lineItems, {
      id: uuidv4(),
      description: '',
      quantity: 1,
      unitPrice: 0,
      taxRate: 0,
    }]);
  };

  const handleRemoveLineItem = (id: string) => {
    setLineItems(lineItems.filter(item => item.id !== id));
  };

  const handleLineItemChange = (id: string, field: string, value: number | string) => {
    setLineItems(lineItems.map(item => {
      if (item.id === id) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  const calculateSubtotal = () => {
    return lineItems.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0);
  };

  const calculateTax = () => {
    return lineItems.reduce((acc, item) => acc + (item.quantity * item.unitPrice * item.taxRate / 100), 0);
  };

  const calculateTotal = () => {
    return calculateSubtotal() + calculateTax();
  };

  const handleFormSubmit = async () => {
    try {
      if (!date || !dueDate) {
        toast({
          title: "Erreur",
          description: "Veuillez sélectionner une date et une date d'échéance.",
        });
        return;
      }
      
      if (lineItems.length === 0) {
        toast({
          title: "Erreur",
          description: "Veuillez ajouter au moins un élément à la facture.",
        });
        return;
      }
      
      // Format the data for invoice creation
      const invoiceData = {
        clientId: client.id,
        date: format(new Date(date), 'yyyy-MM-dd'),
        dueDate: format(new Date(dueDate), 'yyyy-MM-dd'),
        notes: notes,
        items: lineItems,
        totalHT: calculateSubtotal(),
        totalTTC: calculateTotal(),
        quoteId: quote?.id || '',
        status: 'draft' as 'draft',
      };
      
      if (onSubmit) {
        // The onSubmit function from the parent component will handle number generation
        await onSubmit(invoiceData);
        setDate(undefined);
        setDueDate(undefined);
        setNotes('');
        setLineItems([{
          id: uuidv4(),
          description: '',
          quantity: 1,
          unitPrice: 0,
          taxRate: 0,
        }]);
        
        toast({
          title: "Succès",
          description: "Facture créée avec succès.",
        });
      }
    } catch (error: any) {
      console.error("Error creating invoice:", error);
      toast({
        title: "Erreur",
        description: "Une erreur s'est produite lors de la création de la facture.",
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Nouvelle Facture pour {client.name}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label>Date</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={cn(
                  "w-[240px] justify-start text-left font-normal",
                  !date && "text-muted-foreground"
                )}
              >
                {date ? format(date, "PPP") : <span>Pick a date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="center" side="bottom">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                disabled={(date) =>
                  date > new Date()
                }
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
        
        <div>
          <Label>Date d'échéance</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={cn(
                  "w-[240px] justify-start text-left font-normal",
                  !dueDate && "text-muted-foreground"
                )}
              >
                {dueDate ? format(dueDate, "PPP") : <span>Pick a date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="center" side="bottom">
              <Calendar
                mode="single"
                selected={dueDate}
                onSelect={setDueDate}
                disabled={(date) =>
                  date < new Date()
                }
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        <div>
          <Label>Notes</Label>
          <Input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <Card className="border-none shadow-none">
          <CardHeader>
            <CardTitle>Éléments de la facture</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px] w-full rounded-md border">
              <div className="space-y-2 p-4">
                {lineItems.map((item) => (
                  <div key={item.id} className="grid grid-cols-12 gap-2">
                    <div className="col-span-5">
                      <Input
                        type="text"
                        placeholder="Description"
                        value={item.description}
                        onChange={(e) => handleLineItemChange(item.id, 'description', e.target.value)}
                      />
                    </div>
                    <div className="col-span-2">
                      <Input
                        type="number"
                        placeholder="Quantité"
                        value={item.quantity}
                        onChange={(e) => handleLineItemChange(item.id, 'quantity', Number(e.target.value))}
                      />
                    </div>
                    <div className="col-span-2">
                      <Input
                        type="number"
                        placeholder="Prix unitaire"
                        value={item.unitPrice}
                        onChange={(e) => handleLineItemChange(item.id, 'unitPrice', Number(e.target.value))}
                      />
                    </div>
                    <div className="col-span-2">
                      <Input
                        type="number"
                        placeholder="Taux de taxe"
                        value={item.taxRate}
                        onChange={(e) => handleLineItemChange(item.id, 'taxRate', Number(e.target.value))}
                      />
                    </div>
                    <div className="col-span-1 flex items-center">
                      <Button variant="ghost" size="icon" onClick={() => handleRemoveLineItem(item.id)}>
                        <Trash className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
            <Button className="mt-2 w-full" variant="outline" onClick={handleAddLineItem}>
              <Plus className="mr-2 h-4 w-4" />
              Ajouter un élément
            </Button>
          </CardContent>
        </Card>

        <div>
          <Label>Sous-total: {calculateSubtotal()}</Label>
        </div>
        <div>
          <Label>Taxe: {calculateTax()}</Label>
        </div>
        <div>
          <Label>Total: {calculateTotal()}</Label>
        </div>

        <div className="flex justify-between">
          <Button variant="outline" onClick={onCancel}>
            Annuler
          </Button>
          <Button onClick={handleFormSubmit}>Créer la facture</Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default InvoiceForm;
