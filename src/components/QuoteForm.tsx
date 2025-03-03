import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { QuoteItem } from '@/context/QuoteContext';

const quoteFormSchema = z.object({
  clientId: z.string().min(1, 'Client requis'),
  date: z.string().min(1, 'Date requise'),
  validUntil: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(['draft', 'sent', 'accepted', 'rejected', 'expired']),
  items: z.array(z.object({
    description: z.string().min(1, 'Description requise'),
    quantity: z.number().min(1, 'Quantité requise'),
    unitPrice: z.number().min(0, 'Prix unitaire requis'),
    taxRate: z.number().min(0, 'Taux de taxe requis'),
  })).min(1, 'Au moins un article requis'),
});

type QuoteFormProps = {
  initialData?: any;
  onSubmit: (data: any) => Promise<void>;
  isLoading: boolean;
  mode: 'create' | 'edit';
  selectedClientId?: string;
};

const QuoteForm: React.FC<QuoteFormProps> = ({ 
  initialData, 
  onSubmit: handleSubmitData, 
  isLoading, 
  mode,
  selectedClientId, 
}) => {
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm({
    resolver: zodResolver(quoteFormSchema),
    defaultValues: initialData || {
      clientId: selectedClientId || '',
      date: '',
      validUntil: '',
      notes: '',
      status: 'draft',
      items: [{ description: '', quantity: 1, unitPrice: 0, taxRate: 0 }],
    },
  });
  
  const toast = useToast();
  const items = watch('items');

  const handleSubmitForm = async (data: any) => {
    if (!data.clientId) {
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
    if (!data.date) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Veuillez saisir une date pour le devis",
      });
      return;
    }
    
    const quoteData = {
      items,
      totalHT,
      totalTTC,
      status: data.status,
      clientId: data.clientId,
      date: data.date,
      validUntil: data.validUntil,
      notes: data.notes,
    };
    
    await handleSubmitData(quoteData);
  };

  return (
    <form onSubmit={handleSubmit(handleSubmitForm)} className="space-y-4">
      <div>
        <label htmlFor="clientId" className="block text-sm font-medium text-gray-700">Client</label>
        <Input id="clientId" {...register('clientId')} />
        {errors.clientId && <p className="text-red-500">{errors.clientId.message}</p>}
      </div>
      <div>
        <label htmlFor="date" className="block text-sm font-medium text-gray-700">Date</label>
        <Input type="date" id="date" {...register('date')} />
        {errors.date && <p className="text-red-500">{errors.date.message}</p>}
      </div>
      <div>
        <label htmlFor="validUntil" className="block text-sm font-medium text-gray-700">Valide jusqu'au</label>
        <Input type="date" id="validUntil" {...register('validUntil')} />
      </div>
      <div>
        <label htmlFor="notes" className="block text-sm font-medium text-gray-700">Notes</label>
        <Textarea id="notes" {...register('notes')} />
      </div>
      <div>
        <label htmlFor="status" className="block text-sm font-medium text-gray-700">Statut</label>
        <select id="status" {...register('status')}>
          <option value="draft">Brouillon</option>
          <option value="sent">Envoyé</option>
          <option value="accepted">Accepté</option>
          <option value="rejected">Rejeté</option>
          <option value="expired">Expiré</option>
        </select>
      </div>
      <div>
        <h3 className="text-lg font-medium">Articles</h3>
        {items.map((item: any, index: number) => (
          <div key={index} className="flex space-x-4">
            <Input placeholder="Description" {...register(`items.${index}.description`)} />
            <Input type="number" placeholder="Quantité" {...register(`items.${index}.quantity`)} />
            <Input type="number" placeholder="Prix unitaire" {...register(`items.${index}.unitPrice`)} />
            <Input type="number" placeholder="Taux de taxe" {...register(`items.${index}.taxRate`)} />
          </div>
        ))}
      </div>
      <Button type="submit" disabled={isLoading}>
        {isLoading ? 'Enregistrement...' : 'Enregistrer le devis'}
      </Button>
    </form>
  );
};

export default QuoteForm;
