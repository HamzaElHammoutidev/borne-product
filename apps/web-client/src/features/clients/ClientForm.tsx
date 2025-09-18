import React, { useState, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { useTranslation } from '@/context/TranslationContext';
import { Client } from '@/shared/types/client';
import encryptedClientService from '@/shared/services/encryptedClientService';
import { ClientServiceError } from '@/shared/services/clientService';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';

// Enhanced validation schema with comprehensive rules
const clientSchema = z.object({
  name: z.string()
    .min(2, 'Client name must be at least 2 characters')
    .max(255, 'Client name must not exceed 255 characters')
    .regex(/^[a-zA-Z0-9\s\-'\.]+$/, 'Client name contains invalid characters'),
  
  ice: z.string()
    .optional()
    .refine((val) => !val || val.length <= 50, 'ICE must not exceed 50 characters')
    .refine((val) => !val || /^[0-9]+$/.test(val), 'ICE must contain only numbers'),
  
  rc: z.string()
    .optional()
    .refine((val) => !val || val.length <= 50, 'RC must not exceed 50 characters')
    .refine((val) => !val || /^[0-9]+$/.test(val), 'RC must contain only numbers'),
  
  address: z.string()
    .optional()
    .refine((val) => !val || val.length <= 500, 'Address must not exceed 500 characters'),
  
  email: z.string()
    .optional()
    .refine((val) => {
      if (!val || val.trim() === '') return true;
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emailRegex.test(val);
    }, 'Invalid email format')
    .refine((val) => !val || val.length <= 255, 'Email must not exceed 255 characters'),
  
  phone: z.string()
    .optional()
    .refine((val) => {
      if (!val || val.trim() === '') return true;
      // More flexible phone validation - allows various international formats
      const phoneRegex = /^[+]?[\d\s\-\(\)\.]{7,20}$/;
      return phoneRegex.test(val);
    }, 'Invalid phone format')
    .refine((val) => !val || val.length <= 20, 'Phone must not exceed 20 characters'),
});

type ClientFormValues = z.infer<typeof clientSchema>;

interface ClientFormProps {
  client: Client | null;
  onClose: () => void;
  onSuccess?: (client: Client) => void;
}

const ClientForm: React.FC<ClientFormProps> = ({ client, onClose, onSuccess }) => {
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  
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
    mode: 'onChange', // Validate on change for better UX
  });

  // Reset form when client changes
  useEffect(() => {
    if (client) {
      form.reset({
        name: client.name || '',
        ice: client.ice || '',
        rc: client.rc || '',
        address: client.address || '',
        email: client.email || '',
        phone: client.phone || '',
      });
    } else {
      form.reset({
        name: '',
        ice: '',
        rc: '',
        address: '',
        email: '',
        phone: '',
      });
    }
    setSubmitError(null);
    setIsSuccess(false);
  }, [client, form]);

  // Debug form validation state
  useEffect(() => {
    if (form.formState.errors.email) {
      console.log('Email validation error:', form.formState.errors.email);
    }
    if (form.formState.errors.phone) {
      console.log('Phone validation error:', form.formState.errors.phone);
    }
  }, [form.formState.errors]);

  const onSubmit = async (data: ClientFormValues) => {
    setIsSubmitting(true);
    setSubmitError(null);
    setIsSuccess(false);

    try {
      // Clean up the data (remove empty strings)
      const cleanData = {
        name: data.name.trim(),
        ice: data.ice?.trim() || undefined,
        rc: data.rc?.trim() || undefined,
        address: data.address?.trim() || undefined,
        email: data.email?.trim() || undefined,
        phone: data.phone?.trim() || undefined,
      };

      let result: Client;

      if (client) {
        // Update existing client
        result = await encryptedClientService.updateClient(client.id, cleanData);
      } else {
        // Create new client
        result = await encryptedClientService.createClient(cleanData);
      }

      setIsSuccess(true);
      
      // Call success callback if provided
      if (onSuccess) {
        onSuccess(result);
      }

      // Show success message and close after a brief delay
      setTimeout(() => {
        onClose();
      }, 1000);

    } catch (error) {
      console.error('Error saving client:', error);
      
      if (error instanceof ClientServiceError) {
        setSubmitError(error.message);
        
        // Handle specific validation errors
        if (error.code === 'VALIDATION_ERROR' && error.details) {
          // Set field-specific errors
          Object.entries(error.details).forEach(([field, message]) => {
            form.setError(field as keyof ClientFormValues, {
              type: 'manual',
              message: message as string,
            });
          });
        }
      } else {
        setSubmitError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        {/* Success Message */}
        {isSuccess && (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              {client ? 'Client updated successfully!' : 'Client created successfully!'}
            </AlertDescription>
          </Alert>
        )}

        {/* Error Message */}
        {submitError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{submitError}</AlertDescription>
          </Alert>
        )}

        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('clients.form.name')} <span className="text-red-500">*</span></FormLabel>
              <FormControl>
                <Input 
                  placeholder={t('clients.form.namePlaceholder')} 
                  {...field} 
                  disabled={isSubmitting}
                />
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
                  <Input 
                    placeholder={t('clients.form.icePlaceholder')} 
                    {...field} 
                    disabled={isSubmitting}
                    maxLength={50}
                  />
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
                  <Input 
                    placeholder={t('clients.form.rcPlaceholder')} 
                    {...field} 
                    disabled={isSubmitting}
                    maxLength={50}
                  />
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
                <Textarea 
                  placeholder={t('clients.form.addressPlaceholder')} 
                  {...field} 
                  disabled={isSubmitting}
                  maxLength={500}
                  rows={3}
                />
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
                  <Input 
                    type="email"
                    placeholder={t('clients.form.emailPlaceholder')} 
                    {...field} 
                    disabled={isSubmitting}
                    maxLength={255}
                  />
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
                  <Input 
                    type="tel"
                    placeholder={t('clients.form.phonePlaceholder')} 
                    {...field} 
                    disabled={isSubmitting}
                    maxLength={20}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        <div className="flex justify-end space-x-2 pt-4">
          <Button 
            type="button" 
            variant="outline" 
            onClick={onClose}
            disabled={isSubmitting}
          >
            {t('common.cancel')}
          </Button>
          <Button 
            type="submit" 
            disabled={isSubmitting || !form.formState.isValid}
            className="min-w-[100px]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t('common.saving')}
              </>
            ) : isSuccess ? (
              <>
                <CheckCircle className="mr-2 h-4 w-4" />
                {client ? 'Updated' : 'Created'}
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
