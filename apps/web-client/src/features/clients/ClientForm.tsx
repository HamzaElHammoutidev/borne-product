import React, { useState, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Loader2, AlertCircle, CheckCircle, ChevronDown, ChevronRight } from 'lucide-react';
import { useTranslation } from '@/context/TranslationContext';
import { Client } from '@/shared/types/client';
import encryptedClientService from '@/shared/services/encryptedClientService';
import { ClientServiceError } from '@/shared/services/clientService';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/shared/components/ui/collapsible';

// Enhanced validation schema with all enterprise fields
const clientSchema = z.object({
  // Basic fields
  name: z.string()
    .min(2, 'Client name must be at least 2 characters')
    .max(255, 'Client name must not exceed 255 characters')
    .regex(/^[a-zA-Z0-9\s\-'\.À-ÿ]+$/, 'Client name contains invalid characters'),
  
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
      const phoneRegex = /^[+]?[\d\s\-\(\)\.]{7,20}$/;
      return phoneRegex.test(val);
    }, 'Invalid phone format')
    .refine((val) => !val || val.length <= 20, 'Phone must not exceed 20 characters'),

  // Extended address fields
  city: z.string().optional().refine((val) => !val || val.length <= 100, 'City must not exceed 100 characters'),
  postalCode: z.string().optional().refine((val) => !val || val.length <= 20, 'Postal code must not exceed 20 characters'),
  country: z.string().optional().refine((val) => !val || val.length <= 100, 'Country must not exceed 100 characters'),

  // Additional contact
  contactPerson: z.string().optional().refine((val) => !val || val.length <= 255, 'Contact person must not exceed 255 characters'),
  website: z.string().optional()
    .refine((val) => {
      if (!val || val.trim() === '') return true;
      try {
        new URL(val);
        return true;
      } catch {
        return false;
      }
    }, 'Invalid website URL')
    .refine((val) => !val || val.length <= 255, 'Website must not exceed 255 characters'),

  // Categorization
  clientType: z.string().optional(),
  industry: z.string().optional().refine((val) => !val || val.length <= 100, 'Industry must not exceed 100 characters'),
  notes: z.string().optional(),

  // Payment terms
  paymentTerms: z.string().optional()
    .refine((val) => {
      if (!val || val.trim() === '') return true;
      const num = parseInt(val);
      return !isNaN(num) && num >= 0 && num <= 365;
    }, 'Payment terms must be between 0 and 365 days'),
  creditLimit: z.string().optional()
    .refine((val) => {
      if (!val || val.trim() === '') return true;
      const num = parseFloat(val);
      return !isNaN(num) && num >= 0;
    }, 'Credit limit must be a positive number'),
  taxExempt: z.boolean().optional(),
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
  
  // Collapsible sections state
  const [showExtendedAddress, setShowExtendedAddress] = useState(false);
  const [showAdditionalInfo, setShowAdditionalInfo] = useState(false);
  const [showCategorization, setShowCategorization] = useState(false);
  const [showPaymentTerms, setShowPaymentTerms] = useState(false);
  
  const form = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      name: client?.name || '',
      ice: client?.ice || '',
      rc: client?.rc || '',
      address: client?.address || '',
      email: client?.email || '',
      phone: client?.phone || '',
      city: (client as any)?.city || '',
      postalCode: (client as any)?.postalCode || '',
      country: (client as any)?.country || 'Morocco',
      contactPerson: (client as any)?.contactPerson || '',
      website: (client as any)?.website || '',
      clientType: (client as any)?.clientType || 'INDIVIDUAL',
      industry: (client as any)?.industry || '',
      notes: (client as any)?.notes || '',
      paymentTerms: (client as any)?.paymentTerms?.toString() || '30',
      creditLimit: (client as any)?.creditLimit?.toString() || '',
      taxExempt: (client as any)?.taxExempt || false,
    },
    mode: 'onChange',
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
        city: (client as any)?.city || '',
        postalCode: (client as any)?.postalCode || '',
        country: (client as any)?.country || 'Morocco',
        contactPerson: (client as any)?.contactPerson || '',
        website: (client as any)?.website || '',
        clientType: (client as any)?.clientType || 'INDIVIDUAL',
        industry: (client as any)?.industry || '',
        notes: (client as any)?.notes || '',
        paymentTerms: (client as any)?.paymentTerms?.toString() || '30',
        creditLimit: (client as any)?.creditLimit?.toString() || '',
        taxExempt: (client as any)?.taxExempt || false,
      });
      // Auto-expand sections if they have data
      setShowExtendedAddress(!!((client as any)?.city || (client as any)?.postalCode));
      setShowAdditionalInfo(!!((client as any)?.contactPerson || (client as any)?.website));
      setShowCategorization(!!((client as any)?.industry || (client as any)?.notes));
      setShowPaymentTerms(!!((client as any)?.creditLimit));
    } else {
      form.reset({
        name: '',
        ice: '',
        rc: '',
        address: '',
        email: '',
        phone: '',
        city: '',
        postalCode: '',
        country: 'Morocco',
        contactPerson: '',
        website: '',
        clientType: 'INDIVIDUAL',
        industry: '',
        notes: '',
        paymentTerms: '30',
        creditLimit: '',
        taxExempt: false,
      });
    }
    setSubmitError(null);
    setIsSuccess(false);
  }, [client, form]);

  const onSubmit = async (data: ClientFormValues) => {
    setIsSubmitting(true);
    setSubmitError(null);
    setIsSuccess(false);

    try {
      // Clean up the data (remove empty strings)
      const cleanData: any = {
        name: data.name.trim(),
        ice: data.ice?.trim() || undefined,
        rc: data.rc?.trim() || undefined,
        address: data.address?.trim() || undefined,
        email: data.email?.trim() || undefined,
        phone: data.phone?.trim() || undefined,
        city: data.city?.trim() || undefined,
        postalCode: data.postalCode?.trim() || undefined,
        country: data.country?.trim() || undefined,
        contactPerson: data.contactPerson?.trim() || undefined,
        website: data.website?.trim() || undefined,
        clientType: data.clientType || undefined,
        industry: data.industry?.trim() || undefined,
        notes: data.notes?.trim() || undefined,
        paymentTerms: data.paymentTerms ? parseInt(data.paymentTerms) : undefined,
        creditLimit: data.creditLimit ? parseFloat(data.creditLimit) : undefined,
        taxExempt: data.taxExempt || false,
      };

      let result: Client;

      if (client) {
        result = await encryptedClientService.updateClient(client.id, cleanData);
        toast.success('Client updated successfully');
      } else {
        result = await encryptedClientService.createClient(cleanData);
        toast.success('Client created successfully');
      }

      setIsSuccess(true);
      
      if (onSuccess) {
        onSuccess(result);
      }

      setTimeout(() => {
        onClose();
      }, 1000);

    } catch (error) {
      console.error('Error saving client:', error);
      
      if (error instanceof ClientServiceError) {
        setSubmitError(error.message);
        toast.error(error.message);
        
        if (error.code === 'VALIDATION_ERROR' && error.details) {
          Object.entries(error.details).forEach(([field, message]) => {
            form.setError(field as keyof ClientFormValues, {
              type: 'manual',
              message: message as string,
            });
          });
        }
      } else {
        const errorMsg = 'An unexpected error occurred. Please try again.';
        setSubmitError(errorMsg);
        toast.error(errorMsg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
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

        {/* Basic Information Section */}
        <div className="space-y-4 pb-4 border-b">
          <h3 className="text-sm font-semibold text-gray-700">Basic Information</h3>
          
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
                    rows={2}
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
        </div>

        {/* Extended Address Section */}
        <Collapsible open={showExtendedAddress} onOpenChange={setShowExtendedAddress} className="space-y-3">
          <CollapsibleTrigger className="flex items-center justify-between w-full py-2 hover:text-primary transition-colors">
            <h3 className="text-sm font-semibold text-gray-700">Extended Address (Optional)</h3>
            {showExtendedAddress ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-4 pb-4 border-b">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>City</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Casablanca" {...field} disabled={isSubmitting} maxLength={100} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="postalCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Postal Code</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., 20000" {...field} disabled={isSubmitting} maxLength={20} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="country"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Country</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Morocco" {...field} disabled={isSubmitting} maxLength={100} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CollapsibleContent>
        </Collapsible>

        {/* Additional Contact Information Section */}
        <Collapsible open={showAdditionalInfo} onOpenChange={setShowAdditionalInfo} className="space-y-3">
          <CollapsibleTrigger className="flex items-center justify-between w-full py-2 hover:text-primary transition-colors">
            <h3 className="text-sm font-semibold text-gray-700">Additional Contact (Optional)</h3>
            {showAdditionalInfo ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-4 pb-4 border-b">
            <FormField
              control={form.control}
              name="contactPerson"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contact Person</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., John Doe" {...field} disabled={isSubmitting} maxLength={255} />
                  </FormControl>
                  <FormDescription>Primary contact person at this client</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="website"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Website</FormLabel>
                  <FormControl>
                    <Input placeholder="https://example.com" {...field} disabled={isSubmitting} maxLength={255} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CollapsibleContent>
        </Collapsible>

        {/* Categorization Section */}
        <Collapsible open={showCategorization} onOpenChange={setShowCategorization} className="space-y-3">
          <CollapsibleTrigger className="flex items-center justify-between w-full py-2 hover:text-primary transition-colors">
            <h3 className="text-sm font-semibold text-gray-700">Categorization (Optional)</h3>
            {showCategorization ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-4 pb-4 border-b">
            <FormField
              control={form.control}
              name="clientType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Client Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isSubmitting}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select client type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="INDIVIDUAL">Individual</SelectItem>
                      <SelectItem value="COMPANY">Company</SelectItem>
                      <SelectItem value="GOVERNMENT">Government</SelectItem>
                      <SelectItem value="NON_PROFIT">Non-Profit</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="industry"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Industry</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Technology, Healthcare" {...field} disabled={isSubmitting} maxLength={100} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Additional notes about this client..." 
                      {...field} 
                      disabled={isSubmitting}
                      rows={3}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CollapsibleContent>
        </Collapsible>

        {/* Payment Terms Section */}
        <Collapsible open={showPaymentTerms} onOpenChange={setShowPaymentTerms} className="space-y-3">
          <CollapsibleTrigger className="flex items-center justify-between w-full py-2 hover:text-primary transition-colors">
            <h3 className="text-sm font-semibold text-gray-700">Payment Terms (Optional)</h3>
            {showPaymentTerms ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-4 pb-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="paymentTerms"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Terms (Days)</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="30" {...field} disabled={isSubmitting} min="0" max="365" />
                    </FormControl>
                    <FormDescription>Default payment period in days</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="creditLimit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Credit Limit</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="0.00" {...field} disabled={isSubmitting} min="0" step="0.01" />
                    </FormControl>
                    <FormDescription>Maximum credit allowed</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="taxExempt"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Tax Exempt</FormLabel>
                    <FormDescription>Check if this client is exempt from taxes</FormDescription>
                  </div>
                </FormItem>
              )}
            />
          </CollapsibleContent>
        </Collapsible>
        
        <div className="flex justify-end space-x-2 pt-4 sticky bottom-0 bg-white">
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
            disabled={isSubmitting}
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
