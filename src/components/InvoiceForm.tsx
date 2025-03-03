import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { InvoiceItem } from '@/context/InvoiceContext';
import { invoiceAPI } from '@/services/api';

const invoiceFormSchema = z.object({
  clientId: z.string().min(1, 'Client requis'),
  date: z.string().min(1, 'Date requise'),
  dueDate: z.string().optional(),
  notes: z.string().optional(),
  items: z.array(z.object({
    description: z.string().min(1, 'Description requise'),
    quantity: z.number().min(1, 'Quantité requise'),
    unitPrice: z.number().min(0, 'Prix unitaire requis'),
    taxRate: z.number().min(0, 'Taux de taxe requis'),
  })).min(1, 'Au moins un article requis'),
});

type InvoiceFormProps = {
  initialData?: {
    clientId: string;
    date: string;
    dueDate?: string;
    notes?: string;
    items: InvoiceItem[];
  };
  onSubmit: (data: any) => void;
  isLoading: boolean;
  mode: 'create' | 'edit';
};

const InvoiceForm: React.FC<InvoiceFormProps> = ({ 
  initialData, 
  onSubmit: handleSubmitData, 
  isLoading, 
  mode,
  selectedClientId, 
  selectedQuoteId,
}) => {
  const { toast } = useToast();
  const [items, setItems] = useState<InvoiceItem[]>(initialData?.items || []);
  const [clientId, setClientId] = useState<string>(initialData?.clientId || selectedClientId || '');
  const [date, setDate] = useState<string>(initialData?.date || '');
  const [dueDate, setDueDate] = useState<string>(initialData?.dueDate || '');
  const [notes, setNotes] = useState<string>(initialData?.notes || '');
  
  const form = useForm({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: {
      clientId,
      date,
      dueDate,
      notes,
      items,
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!clientId) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Veuillez sélectionner un client",
      });
      return;
    }
    
    // Calculate totals
    const totalHT = items.reduce((sum, item) => 
      sum + (item.quantity * item.unitPrice), 0);
    
    const totalTTC = items.reduce((sum, item) => 
      sum + (item.quantity * item.unitPrice * (1 + item.taxRate / 100)), 0);
    
    // Validate required fields
    if (!date) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Veuillez saisir une date pour la facture",
      });
      return;
    }
    
    const invoiceData = {
      items,
      totalHT,
      totalTTC,
      quoteId: selectedQuoteId,
      status: 'draft',
      clientId,
      date,
      dueDate,
      notes,
    };
    
    handleSubmitData(invoiceData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="clientId" className="block text-sm font-medium text-gray-700">Client</label>
        <Input 
          id="clientId" 
          value={clientId} 
          onChange={(e) => setClientId(e.target.value)} 
          disabled={isLoading} 
        />
      </div>
      <div>
        <label htmlFor="date" className="block text-sm font-medium text-gray-700">Date</label>
        <Input 
          id="date" 
          type="date" 
          value={date} 
          onChange={(e) => setDate(e.target.value)} 
          disabled={isLoading} 
        />
      </div>
      <div>
        <label htmlFor="dueDate" className="block text-sm font-medium text-gray-700">Date d'échéance</label>
        <Input 
          id="dueDate" 
          type="date" 
          value={dueDate} 
          onChange={(e) => setDueDate(e.target.value)} 
          disabled={isLoading} 
        />
      </div>
      <div>
        <label htmlFor="notes" className="block text-sm font-medium text-gray-700">Notes</label>
        <Textarea 
          id="notes" 
          value={notes} 
          onChange={(e) => setNotes(e.target.value)} 
          disabled={isLoading} 
        />
      </div>
      <div>
        <h3 className="text-lg font-medium">Articles</h3>
        {items.map((item, index) => (
          <div key={index} className="flex space-x-2">
            <Input 
              placeholder="Description" 
              value={item.description} 
              onChange={(e) => {
                const newItems = [...items];
                newItems[index].description = e.target.value;
                setItems(newItems);
              }} 
              disabled={isLoading} 
            />
            <Input 
              type="number" 
              placeholder="Quantité" 
              value={item.quantity} 
              onChange={(e) => {
                const newItems = [...items];
                newItems[index].quantity = Number(e.target.value);
                setItems(newItems);
              }} 
              disabled={isLoading} 
            />
            <Input 
              type="number" 
              placeholder="Prix unitaire" 
              value={item.unitPrice} 
              onChange={(e) => {
                const newItems = [...items];
                newItems[index].unitPrice = Number(e.target.value);
                setItems(newItems);
              }} 
              disabled={isLoading} 
            />
            <Input 
              type="number" 
              placeholder="Taux de taxe" 
              value={item.taxRate} 
              onChange={(e) => {
                const newItems = [...items];
                newItems[index].taxRate = Number(e.target.value);
                setItems(newItems);
              }} 
              disabled={isLoading} 
            />
          </div>
        ))}
      </div>
      <Button type="submit" disabled={isLoading}>
        {isLoading ? "Enregistrement..." : "Enregistrer la facture"}
      </Button>
    </form>
  );
};

export default InvoiceForm;
