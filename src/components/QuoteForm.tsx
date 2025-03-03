
import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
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

export type QuoteFormProps = {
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
      date: new Date().toISOString().split('T')[0],
      validUntil: '',
      notes: '',
      status: 'draft',
      items: [{ description: '', quantity: 1, unitPrice: 0, taxRate: 0 }],
    },
  });
  
  const { toast } = useToast();
  const { clients, addClient } = useClient();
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
        <label htmlFor="validUntil" className="block text-sm font-medium text-gray-700">Valide jusqu'au</label>
        <Input type="date" id="validUntil" {...register('validUntil')} />
      </div>
      <div>
        <label htmlFor="notes" className="block text-sm font-medium text-gray-700">Notes</label>
        <Textarea id="notes" {...register('notes')} />
      </div>
      <div>
        <label htmlFor="status" className="block text-sm font-medium text-gray-700">Statut</label>
        <Select 
          value={watch('status')} 
          onValueChange={(value) => setValue('status', value)}
          disabled={isLoading}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Sélectionnez un statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="draft">Brouillon</SelectItem>
            <SelectItem value="sent">Envoyé</SelectItem>
            <SelectItem value="accepted">Accepté</SelectItem>
            <SelectItem value="rejected">Rejeté</SelectItem>
            <SelectItem value="expired">Expiré</SelectItem>
          </SelectContent>
        </Select>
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
        {isLoading ? 'Enregistrement...' : mode === 'create' ? 'Créer le devis' : 'Mettre à jour le devis'}
      </Button>
    </form>
  );
};

export default QuoteForm;
