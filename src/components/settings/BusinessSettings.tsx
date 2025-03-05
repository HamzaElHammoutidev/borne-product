import React, { useState, useEffect } from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useNumbering, DocumentType } from "@/context/NumberingContext";

const businessFormSchema = z.object({
  businessName: z.string().min(2, {
    message: "Le nom de l'entreprise doit contenir au moins 2 caractères.",
  }),
  address: z.string().min(5, {
    message: "L'adresse doit être complète.",
  }),
  taxId: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email({
    message: "Veuillez entrer une adresse email valide.",
  }).optional(),
  website: z.string().url({
    message: "Veuillez entrer une URL valide.",
  }).optional(),
  logo: z.string().optional(),
});

// Schema for numbering format form
const numberingFormSchema = z.object({
  quotePrefix: z.string().min(1, {
    message: "Le préfixe pour les devis est requis.",
  }),
  invoicePrefix: z.string().min(1, {
    message: "Le préfixe pour les factures est requis.",
  }),
  quoteStartNumber: z.coerce.number().min(1, {
    message: "Le numéro de départ doit être au moins 1.",
  }),
  invoiceStartNumber: z.coerce.number().min(1, {
    message: "Le numéro de départ doit être au moins 1.",
  }),
  quoteFormat: z.string().min(1, {
    message: "Le format est requis.",
  }),
  invoiceFormat: z.string().min(1, {
    message: "Le format est requis.",
  }),
});

type BusinessFormValues = z.infer<typeof businessFormSchema>;
type NumberingFormValues = z.infer<typeof numberingFormSchema>;

const BusinessSettings = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const { formats, updateFormat, addFormat, isLoading: numberingLoading } = useNumbering();

  // Mock business data
  const mockBusinessData = {
    businessName: "Ma Super Entreprise",
    address: "123 Rue de l'Entreprise, 75000 Paris, France",
    taxId: "FR123456789",
    phone: "+33 1 23 45 67 89",
    email: "contact@entreprise.com",
    website: "https://entreprise.com",
    logo: "",
  };

  const businessForm = useForm<BusinessFormValues>({
    resolver: zodResolver(businessFormSchema),
    defaultValues: mockBusinessData,
  });

  // Initialize the numbering form with current formats
  const invoiceFormat = formats.find(f => f.docType === "Invoice");
  const quoteFormat = formats.find(f => f.docType === "Quote");

  const numberingForm = useForm<NumberingFormValues>({
    resolver: zodResolver(numberingFormSchema),
    defaultValues: {
      quotePrefix: quoteFormat?.prefix || "DVS",
      invoicePrefix: invoiceFormat?.prefix || "FACT",
      quoteStartNumber: quoteFormat?.startNumber || 1,
      invoiceStartNumber: invoiceFormat?.startNumber || 1,
      quoteFormat: quoteFormat?.format || "{year}-{prefix}-{number:00000}",
      invoiceFormat: invoiceFormat?.format || "{year}-{prefix}-{number:00000}",
    },
  });

  // Update form when formats change
  useEffect(() => {
    if (formats.length > 0) {
      const invoiceFormat = formats.find(f => f.docType === "Invoice");
      const quoteFormat = formats.find(f => f.docType === "Quote");
      
      if (invoiceFormat && quoteFormat) {
        numberingForm.reset({
          quotePrefix: quoteFormat.prefix,
          invoicePrefix: invoiceFormat.prefix,
          quoteStartNumber: quoteFormat.startNumber,
          invoiceStartNumber: invoiceFormat.startNumber,
          quoteFormat: quoteFormat.format,
          invoiceFormat: invoiceFormat.format,
        });
      }
    }
  }, [formats, numberingForm]);

  const onBusinessSubmit = async (data: BusinessFormValues) => {
    setIsLoading(true);
    
    try {
      // Mock API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast({
        title: "Informations d'entreprise mises à jour",
        description: "Les détails de votre entreprise ont été mis à jour.",
      });
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de mettre à jour les informations d'entreprise.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onNumberingSubmit = async (data: NumberingFormValues) => {
    setIsLoading(true);
    
    try {
      const invoiceFormat = formats.find(f => f.docType === "Invoice");
      const quoteFormat = formats.find(f => f.docType === "Quote");
      
      // Update or create quote format
      if (quoteFormat) {
        await updateFormat(quoteFormat.id, {
          prefix: data.quotePrefix,
          startNumber: data.quoteStartNumber,
          format: data.quoteFormat,
        });
      } else {
        await addFormat({
          docType: "Quote",
          year: new Date().getFullYear(),
          prefix: data.quotePrefix,
          startNumber: data.quoteStartNumber,
          format: data.quoteFormat,
        });
      }
      
      // Update or create invoice format
      if (invoiceFormat) {
        await updateFormat(invoiceFormat.id, {
          prefix: data.invoicePrefix,
          startNumber: data.invoiceStartNumber,
          format: data.invoiceFormat,
        });
      } else {
        await addFormat({
          docType: "Invoice",
          year: new Date().getFullYear(),
          prefix: data.invoicePrefix,
          startNumber: data.invoiceStartNumber,
          format: data.invoiceFormat,
        });
      }
      
      toast({
        title: "Formats de numérotation mis à jour",
        description: "Les formats de numérotation ont été mis à jour avec succès.",
      });
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de mettre à jour les formats de numérotation.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-10">
      <div>
        <h2 className="text-2xl font-bold mb-6">Informations de l'entreprise</h2>
        <Form {...businessForm}>
          <form onSubmit={businessForm.handleSubmit(onBusinessSubmit)} className="space-y-6">
            <FormField
              control={businessForm.control}
              name="businessName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nom de l'entreprise</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={businessForm.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Adresse</FormLabel>
                  <FormControl>
                    <Textarea rows={3} {...field} />
                  </FormControl>
                  <FormDescription>
                    L'adresse complète de votre entreprise
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={businessForm.control}
                name="taxId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Numéro fiscal (SIRET/SIREN)</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={businessForm.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Téléphone</FormLabel>
                    <FormControl>
                      <Input type="tel" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={businessForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email professionnel</FormLabel>
                    <FormControl>
                      <Input type="email" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={businessForm.control}
                name="website"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Site web</FormLabel>
                    <FormControl>
                      <Input type="url" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={businessForm.control}
              name="logo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Logo</FormLabel>
                  <FormControl>
                    <div className="flex items-center gap-4">
                      {field.value && (
                        <div className="w-16 h-16 border rounded flex items-center justify-center bg-muted">
                          <img 
                            src={field.value} 
                            alt="Company logo" 
                            className="max-w-full max-h-full"
                          />
                        </div>
                      )}
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          // In a real app, we'd upload this to a server
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (event) => {
                              field.onChange(event.target?.result);
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </div>
                  </FormControl>
                  <FormDescription>
                    Upload a logo to display on your invoices and quotes
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Enregistrement..." : "Enregistrer les modifications"}
            </Button>
          </form>
        </Form>
      </div>
      
      <Separator />
      
      <div>
        <h2 className="text-2xl font-bold mb-6">Configuration de numérotation</h2>
        <Form {...numberingForm}>
          <form onSubmit={numberingForm.handleSubmit(onNumberingSubmit)} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Devis</CardTitle>
                <CardDescription>Configuration des numéros de devis</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={numberingForm.control}
                    name="quotePrefix"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Préfixe</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormDescription>
                          Le préfixe pour les numéros de devis (ex: DVS)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={numberingForm.control}
                    name="quoteStartNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Numéro de départ</FormLabel>
                        <FormControl>
                          <Input type="number" min="1" {...field} />
                        </FormControl>
                        <FormDescription>
                          Le numéro à partir duquel commencer
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <FormField
                  control={numberingForm.control}
                  name="quoteFormat"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Format</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormDescription>
                        Format: {"{year}"} = année, {"{prefix}"} = préfixe, {"{number:00000}"} = numéro avec padding
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Factures</CardTitle>
                <CardDescription>Configuration des numéros de factures</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={numberingForm.control}
                    name="invoicePrefix"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Préfixe</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormDescription>
                          Le préfixe pour les numéros de factures (ex: FACT)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={numberingForm.control}
                    name="invoiceStartNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Numéro de départ</FormLabel>
                        <FormControl>
                          <Input type="number" min="1" {...field} />
                        </FormControl>
                        <FormDescription>
                          Le numéro à partir duquel commencer
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <FormField
                  control={numberingForm.control}
                  name="invoiceFormat"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Format</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormDescription>
                        Format: {"{year}"} = année, {"{prefix}"} = préfixe, {"{number:00000}"} = numéro avec padding
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
            
            <Button type="submit" disabled={isLoading || numberingLoading}>
              {isLoading ? "Enregistrement..." : "Enregistrer la configuration"}
            </Button>
          </form>
        </Form>
      </div>
    </div>
  );
};

export default BusinessSettings;
