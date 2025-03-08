import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { useTranslation } from '@/context/TranslationContext';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Client, useClients } from '@/context/ClientContext';

const clientSchema = z.object({
  name: z.string().min(1, 'Nom du client requis'),
  ice: z.string().optional(),
  rc: z.string().optional(),
  address: z.string().optional(),
  email: z.string().email('Email invalide').optional().or(z.literal('')),
  phone: z.string().optional(),
});

type ClientFormValues = z.infer<typeof clientSchema>;

interface ClientFormProps {
  client: Client | null;
  onClose: () => void;
}

const ClientForm: React.FC<ClientFormProps> = ({ client, onClose }) => {
  const { addClient, updateClient } = useClients();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { t } = useTranslation();

  const defaultValues: ClientFormValues = {
    name: client?.name || '',
    ice: client?.ice || '',
    rc: client?.rc || '',
    address: client?.address || '',
    email: client?.email || '',
    phone: client?.phone || '',
  };

  const form = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema),
    defaultValues,
  });

  const onSubmit = async (data: ClientFormValues) => {
    setIsSubmitting(true);
    
    try {
      if (client) {
        // Update existing client
        await updateClient(client.id, data as Client);
      } else {
        // Add new client
        await addClient({
          name: data.name,
          ice: data.ice || '',
          rc: data.rc || '',
          address: data.address || '',
          email: data.email || '',
          phone: data.phone || '',
        });
      }
      onClose();
    } catch (error) {
      console.error('Error submitting client form:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('clients.name')} *</FormLabel>
              <FormControl>
                <Input placeholder={t('clients.name')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="ice"
            render={({ field }) => (
              <FormItem>
                <FormLabel>ICE</FormLabel>
                <FormControl>
                  <Input placeholder="Identifiant Commun de l'Entreprise" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="rc"
            render={({ field }) => (
              <FormItem>
                <FormLabel>RC</FormLabel>
                <FormControl>
                  <Input placeholder="Registre de Commerce" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="address"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Adresse</FormLabel>
              <FormControl>
                <Textarea placeholder="Adresse complète" {...field} rows={3} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input placeholder="Email de contact" type="email" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Téléphone</FormLabel>
                <FormControl>
                  <Input placeholder="Numéro de téléphone" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {client ? 'Mise à jour...' : 'Création...'}
              </>
            ) : (
              client ? 'Mettre à jour' : 'Créer'
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default ClientForm;
