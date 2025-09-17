
import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormField, FormItem, FormLabel, FormControl, FormDescription } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@/hooks/use-toast';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// Form schema for quote settings
const quoteSettingsSchema = z.object({
  validityPeriod: z.enum(['1', '2', '3'], {
    required_error: "Sélectionnez une période de validité",
  }),
  defaultVatRate: z.string().min(1, "Requis").regex(/^\d+$/, "Doit être un nombre")
});

// Form schema for invoice settings
const invoiceSettingsSchema = z.object({
  paymentDueInDays: z.string().min(1, "Requis").regex(/^\d+$/, "Doit être un nombre"),
  defaultVatRate: z.string().min(1, "Requis").regex(/^\d+$/, "Doit être un nombre")
});

type QuoteSettingsValues = z.infer<typeof quoteSettingsSchema>;
type InvoiceSettingsValues = z.infer<typeof invoiceSettingsSchema>;

const DocumentSettings = () => {
  const { toast } = useToast();

  // Get saved settings from localStorage or use defaults
  const getDefaultQuoteSettings = (): QuoteSettingsValues => {
    const savedSettings = localStorage.getItem('quoteSettings');
    if (savedSettings) {
      try {
        return JSON.parse(savedSettings);
      } catch (error) {
        console.error('Error parsing quote settings:', error);
      }
    }
    return { validityPeriod: '1', defaultVatRate: '20' };
  };

  const getDefaultInvoiceSettings = (): InvoiceSettingsValues => {
    const savedSettings = localStorage.getItem('invoiceSettings');
    if (savedSettings) {
      try {
        return JSON.parse(savedSettings);
      } catch (error) {
        console.error('Error parsing invoice settings:', error);
      }
    }
    return { paymentDueInDays: '30', defaultVatRate: '20' };
  };

  // Quote form
  const quoteForm = useForm<QuoteSettingsValues>({
    resolver: zodResolver(quoteSettingsSchema),
    defaultValues: getDefaultQuoteSettings(),
  });

  // Invoice form
  const invoiceForm = useForm<InvoiceSettingsValues>({
    resolver: zodResolver(invoiceSettingsSchema),
    defaultValues: getDefaultInvoiceSettings(),
  });

  // Save quote settings
  const saveQuoteSettings = (data: QuoteSettingsValues) => {
    localStorage.setItem('quoteSettings', JSON.stringify(data));
    toast({
      title: "Paramètres des devis enregistrés",
      description: "Les paramètres des devis ont été mis à jour avec succès."
    });
  };

  // Save invoice settings
  const saveInvoiceSettings = (data: InvoiceSettingsValues) => {
    localStorage.setItem('invoiceSettings', JSON.stringify(data));
    toast({
      title: "Paramètres des factures enregistrés",
      description: "Les paramètres des factures ont été mis à jour avec succès."
    });
  };

  return (
    <Tabs defaultValue="quotes" className="w-full">
      <TabsList className="mb-4">
        <TabsTrigger value="quotes">Devis</TabsTrigger>
        <TabsTrigger value="invoices">Factures</TabsTrigger>
      </TabsList>
      
      <TabsContent value="quotes">
        <Card>
          <CardContent className="pt-6">
            <Form {...quoteForm}>
              <form onSubmit={quoteForm.handleSubmit(saveQuoteSettings)} className="space-y-6">
                <FormField
                  control={quoteForm.control}
                  name="validityPeriod"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel>Durée de validité des devis</FormLabel>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                          className="flex flex-col space-y-1"
                        >
                          <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                              <RadioGroupItem value="1" />
                            </FormControl>
                            <FormLabel className="font-normal">
                              1 mois
                            </FormLabel>
                          </FormItem>
                          <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                              <RadioGroupItem value="2" />
                            </FormControl>
                            <FormLabel className="font-normal">
                              2 mois
                            </FormLabel>
                          </FormItem>
                          <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                              <RadioGroupItem value="3" />
                            </FormControl>
                            <FormLabel className="font-normal">
                              3 mois
                            </FormLabel>
                          </FormItem>
                        </RadioGroup>
                      </FormControl>
                      <FormDescription>
                        La durée de validité sera utilisée pour calculer automatiquement la date d'échéance des devis.
                      </FormDescription>
                    </FormItem>
                  )}
                />

                <FormField
                  control={quoteForm.control}
                  name="defaultVatRate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Taux de TVA par défaut (%)</FormLabel>
                      <FormControl>
                        <Input type="number" min="0" max="100" {...field} />
                      </FormControl>
                      <FormDescription>
                        Le taux de TVA par défaut qui sera appliqué à tous les articles d'un devis.
                      </FormDescription>
                    </FormItem>
                  )}
                />
                
                <Button type="submit">Enregistrer</Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </TabsContent>
      
      <TabsContent value="invoices">
        <Card>
          <CardContent className="pt-6">
            <Form {...invoiceForm}>
              <form onSubmit={invoiceForm.handleSubmit(saveInvoiceSettings)} className="space-y-6">
                <FormField
                  control={invoiceForm.control}
                  name="paymentDueInDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Délai de paiement (jours)</FormLabel>
                      <FormControl>
                        <Input type="number" min="1" max="365" {...field} />
                      </FormControl>
                      <FormDescription>
                        Le nombre de jours par défaut pour le paiement des factures.
                      </FormDescription>
                    </FormItem>
                  )}
                />

                <FormField
                  control={invoiceForm.control}
                  name="defaultVatRate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Taux de TVA par défaut (%)</FormLabel>
                      <FormControl>
                        <Input type="number" min="0" max="100" {...field} />
                      </FormControl>
                      <FormDescription>
                        Le taux de TVA par défaut qui sera appliqué à tous les articles d'une facture.
                      </FormDescription>
                    </FormItem>
                  )}
                />
                
                <Button type="submit">Enregistrer</Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
};

export default DocumentSettings;
