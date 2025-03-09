import React, { useState, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { useTranslation } from '@/context/TranslationContext';
import { Client, CreateClientInput, UpdateClientInput, useClients } from '@/context/ClientProvider';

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
  const { t } = useTranslation();
  const { addClient, updateClient } = useClients();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const form = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      name: client?.name || '',
      ice: client?.ice || '',
      rc: client?.rc || '',
      address: client?.address || '',
      email: client?.email || '',
      phone: client?.phone || '',
    },
  });

  const onSubmit = async (data: ClientFormValues) => {
    setIsSubmitting(true);
    try {
      if (client) {
        // Update existing client
        const clientUpdate: UpdateClientInput = {
          ...data
        };
        await updateClient({
          id: client.id,
          client: clientUpdate
        });
      } else {
        // Add new client
        const newClient: CreateClientInput = {
          name: data.name,
          email: data.email,
          phone: data.phone,
          address: data.address,
          enterpriseId: '',  // This will be set by the backend
        };
        await addClient(newClient);
      }
      onClose();
    } catch (error) {
      console.error('Error saving client:', error);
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
              <FormLabel>{t('clients.form.name')}</FormLabel>
              <FormControl>
                <Input placeholder={t('clients.form.namePlaceholder')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="ice"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('clients.form.ice')}</FormLabel>
                <FormControl>
                  <Input placeholder={t('clients.form.icePlaceholder')} {...field} />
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
                <FormLabel>{t('clients.form.rc')}</FormLabel>
                <FormControl>
                  <Input placeholder={t('clients.form.rcPlaceholder')} {...field} />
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
              <FormLabel>{t('clients.form.address')}</FormLabel>
              <FormControl>
                <Textarea placeholder={t('clients.form.addressPlaceholder')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('clients.form.email')}</FormLabel>
                <FormControl>
                  <Input placeholder={t('clients.form.emailPlaceholder')} {...field} />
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
                <FormLabel>{t('clients.form.phone')}</FormLabel>
                <FormControl>
                  <Input placeholder={t('clients.form.phonePlaceholder')} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        <div className="flex justify-end space-x-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t('common.saving')}
              </>
            ) : (
              t('common.save')
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default ClientForm;
