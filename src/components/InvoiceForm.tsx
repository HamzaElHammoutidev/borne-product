
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useClient } from '@/context/ClientContext';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue 
} from '@/components/ui/select';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger 
} from '@/components/ui/dialog';
import { PlusCircle } from 'lucide-react';

export interface InvoiceItem {
  id?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
}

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

export type InvoiceFormProps = {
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
  selectedClientId?: string;
  selectedQuoteId?: string;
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
  const { clients, addClient } = useClient();
  
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: initialData || {
      clientId: selectedClientId || '',
      date: new Date().toISOString().split('T')[0],
      dueDate: '',
      notes: '',
      items: [{ description: '', quantity: 1, unitPrice: 0, taxRate: 0 }],
    },
  });
  
  const items = watch('items');
  const watchedClientId = watch('clientId');
  
  const [isAddingClient, setIsAddingClient] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientIce, setNewClientIce] = useState('');
  const [newClientRc, setNewClientRc] = useState('');

  const handleAddNewClient = async () => {
    if (!newClientName.trim()) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Le nom du client est requis",
      });
      return;
    }

    try {
      const newClient = await addClient({
        name: newClientName,
        ice: newClientIce,
        rc: newClientRc
      });
      
      setValue('clientId', newClient.id);
      setIsAddingClient(false);
      setNewClientName('');
      setNewClientIce('');
      setNewClientRc('');
      
      toast({
        title: "Client ajouté",
        description: `${newClientName} a été ajouté avec succès.`,
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible d'ajouter le client. Veuillez réessayer.",
      });
    }
  };

  const handleAddItem = () => {
    const currentItems = watch('items') || [];
    setValue('items', [...currentItems, { description: '', quantity: 1, unitPrice: 0, taxRate: 0 }]);
  };

  const handleRemoveItem = (index: number) => {
    const currentItems = watch('items');
    if (currentItems.length > 1) {
      setValue('items', currentItems.filter((_, i) => i !== index));
    }
  };

  const onSubmit = (data: any) => {
    // Calculate totals
    const totalHT = items.reduce((sum, item) => 
      sum + (item.quantity * item.unitPrice), 0);
    
    const totalTTC = items.reduce((sum, item) => 
      sum + (item.quantity * item.unitPrice * (1 + item.taxRate / 100)), 0);
    
    const invoiceData = {
      ...data,
      items,
      totalHT,
      totalTTC,
      quoteId: selectedQuoteId,
      status: 'draft'
    };
    
    handleSubmitData(invoiceData);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label htmlFor="clientId" className="block text-sm font-medium text-gray-700 mb-1">Client</label>
        <div className="flex gap-2">
          <div className="flex-grow">
            <Select 
              value={watchedClientId} 
              onValueChange={(value) => setValue('clientId', value)}
              disabled={isLoading}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Sélectionnez un client" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <Dialog open={isAddingClient} onOpenChange={setIsAddingClient}>
            <DialogTrigger asChild>
              <Button 
                type="button" 
                variant="outline" 
                className="flex items-center gap-1"
                disabled={isLoading}
              >
                <PlusCircle className="h-4 w-4" />
                Nouveau
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Ajouter un nouveau client</DialogTitle>
                <DialogDescription>
                  Remplissez les informations du nouveau client.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <label htmlFor="name" className="text-right">
                    Nom*
                  </label>
                  <Input
                    id="name"
                    className="col-span-3"
                    value={newClientName}
                    onChange={(e) => setNewClientName(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <label htmlFor="ice" className="text-right">
                    ICE
                  </label>
                  <Input
                    id="ice"
                    className="col-span-3"
                    value={newClientIce}
                    onChange={(e) => setNewClientIce(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <label htmlFor="rc" className="text-right">
                    RC
                  </label>
                  <Input
                    id="rc"
                    className="col-span-3"
                    value={newClientRc}
                    onChange={(e) => setNewClientRc(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsAddingClient(false)}>
                  Annuler
                </Button>
                <Button type="button" onClick={handleAddNewClient}>
                  Ajouter
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        {errors.clientId && <p className="text-red-500 text-sm mt-1">{errors.clientId.message as React.ReactNode}</p>}
      </div>
      
      <div>
        <label htmlFor="date" className="block text-sm font-medium text-gray-700">Date</label>
        <Input type="date" id="date" {...register('date')} />
        {errors.date && <p className="text-red-500 text-sm mt-1">{errors.date.message as React.ReactNode}</p>}
      </div>
      <div>
        <label htmlFor="dueDate" className="block text-sm font-medium text-gray-700">Date d'échéance</label>
        <Input type="date" id="dueDate" {...register('dueDate')} />
      </div>
      <div>
        <label htmlFor="notes" className="block text-sm font-medium text-gray-700">Notes</label>
        <Textarea id="notes" {...register('notes')} />
      </div>
      
      <div>
        <div className="flex justify-between items-center mb-2">
          <h3 className="text-lg font-medium">Articles</h3>
          <Button type="button" variant="outline" size="sm" onClick={handleAddItem}>
            Ajouter un article
          </Button>
        </div>
        
        {items.map((item, index) => (
          <div key={index} className="mb-3 p-3 border rounded-md">
            <div className="flex justify-between items-center mb-2">
              <h4 className="font-medium">Article {index + 1}</h4>
              {items.length > 1 && (
                <Button 
                  type="button" 
                  variant="destructive" 
                  size="sm"
                  onClick={() => handleRemoveItem(index)}
                >
                  Supprimer
                </Button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm mb-1">Description</label>
                <Input placeholder="Description" {...register(`items.${index}.description`)} />
              </div>
              <div>
                <label className="block text-sm mb-1">Quantité</label>
                <Input type="number" placeholder="Quantité" {...register(`items.${index}.quantity`, { valueAsNumber: true })} />
              </div>
              <div>
                <label className="block text-sm mb-1">Prix unitaire</label>
                <Input type="number" placeholder="Prix unitaire" {...register(`items.${index}.unitPrice`, { valueAsNumber: true })} />
              </div>
              <div>
                <label className="block text-sm mb-1">Taux de taxe (%)</label>
                <Input type="number" placeholder="Taux de taxe" {...register(`items.${index}.taxRate`, { valueAsNumber: true })} />
              </div>
            </div>
          </div>
        ))}
      </div>
      
      <Button type="submit" disabled={isLoading}>
        {isLoading ? 'Enregistrement...' : mode === 'create' ? 'Créer la facture' : 'Mettre à jour la facture'}
      </Button>
    </form>
  );
};

export default InvoiceForm;
