
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const quoteSettingsSchema = z.object({
  defaultValidityPeriod: z.string(),
  defaultNotes: z.string().optional(),
});

const invoiceSettingsSchema = z.object({
  defaultPaymentTerms: z.string(),
  defaultNotes: z.string().optional(),
});

type QuoteSettingsFormValues = z.infer<typeof quoteSettingsSchema>;
type InvoiceSettingsFormValues = z.infer<typeof invoiceSettingsSchema>;

const DocumentSettings = () => {
  const { toast } = useToast();
  
  // Load saved settings from localStorage
  const loadQuoteSettings = () => {
    const savedSettings = localStorage.getItem('quoteSettings');
    if (savedSettings) {
      return JSON.parse(savedSettings);
    }
    return {
      defaultValidityPeriod: "1",
      defaultNotes: "",
    };
  };
  
  const loadInvoiceSettings = () => {
    const savedSettings = localStorage.getItem('invoiceSettings');
    if (savedSettings) {
      return JSON.parse(savedSettings);
    }
    return {
      defaultPaymentTerms: "30",
      defaultNotes: "",
    };
  };
  
  // Initialize forms with saved settings
  const quoteForm = useForm<QuoteSettingsFormValues>({
    resolver: zodResolver(quoteSettingsSchema),
    defaultValues: loadQuoteSettings(),
  });
  
  const invoiceForm = useForm<InvoiceSettingsFormValues>({
    resolver: zodResolver(invoiceSettingsSchema),
    defaultValues: loadInvoiceSettings(),
  });
  
  // Handle form submissions
  const onQuoteSettingsSubmit = (data: QuoteSettingsFormValues) => {
    localStorage.setItem('quoteSettings', JSON.stringify(data));
    toast({
      title: "Paramètres enregistrés",
      description: "Les paramètres des devis ont été mis à jour avec succès.",
    });
  };
  
  const onInvoiceSettingsSubmit = (data: InvoiceSettingsFormValues) => {
    localStorage.setItem('invoiceSettings', JSON.stringify(data));
    toast({
      title: "Paramètres enregistrés",
      description: "Les paramètres des factures ont été mis à jour avec succès.",
    });
  };
  
  return (
    <Tabs defaultValue="quotes" className="space-y-4">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="quotes">Devis</TabsTrigger>
        <TabsTrigger value="invoices">Factures</TabsTrigger>
      </TabsList>
      
      <TabsContent value="quotes">
        <Card>
          <CardHeader>
            <CardTitle>Paramètres des Devis</CardTitle>
            <CardDescription>
              Configurez les paramètres par défaut pour tous les nouveaux devis
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...quoteForm}>
              <form onSubmit={quoteForm.handleSubmit(onQuoteSettingsSubmit)} className="space-y-6">
                <FormField
                  control={quoteForm.control}
                  name="defaultValidityPeriod"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Durée de validité par défaut</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Sélectionnez une durée" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="1">1 Mois</SelectItem>
                          <SelectItem value="2">2 Mois</SelectItem>
                          <SelectItem value="3">3 Mois</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Cette durée sera utilisée pour calculer automatiquement la date d'échéance des nouveaux devis.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={quoteForm.control}
                  name="defaultNotes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes par défaut</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Notes à inclure automatiquement dans tous les devis..."
                          className="h-24"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Ces notes seront ajoutées à tous les nouveaux devis. La mention de validité sera automatiquement ajoutée.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <Button type="submit">Enregistrer les paramètres</Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </TabsContent>
      
      <TabsContent value="invoices">
        <Card>
          <CardHeader>
            <CardTitle>Paramètres des Factures</CardTitle>
            <CardDescription>
              Configurez les paramètres par défaut pour toutes les nouvelles factures
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...invoiceForm}>
              <form onSubmit={invoiceForm.handleSubmit(onInvoiceSettingsSubmit)} className="space-y-6">
                <FormField
                  control={invoiceForm.control}
                  name="defaultPaymentTerms"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Conditions de paiement par défaut (jours)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          max="365"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Ce délai sera utilisé pour calculer automatiquement la date d'échéance des nouvelles factures.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={invoiceForm.control}
                  name="defaultNotes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes par défaut</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Notes à inclure automatiquement dans toutes les factures..."
                          className="h-24"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Ces notes seront ajoutées à toutes les nouvelles factures.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <Button type="submit">Enregistrer les paramètres</Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
};

export default DocumentSettings;
