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
import { useEnterprise } from "@/context/EnterpriseContext";
import { UpdateEnterpriseRequest } from "@/services/enterpriseService";
import RoleBasedAccess from '@/components/RoleBasedAccess';

const businessFormSchema = z.object({
  name: z.string().min(2, {
    message: "Le nom de l'entreprise doit contenir au moins 2 caractères.",
  }),
  address: z.string().optional(),
  taxId: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email({
    message: "Veuillez entrer une adresse email valide.",
  }).optional().or(z.literal('')),
  website: z.string().url({
    message: "Veuillez entrer une URL valide.",
  }).optional().or(z.literal('')),
  logo: z.string().optional(),
  ice: z.string().optional(),
  rc: z.string().optional(),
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
  const { enterprise, updateEnterpriseDetails, isLoading: enterpriseLoading } = useEnterprise();

  const businessForm = useForm<BusinessFormValues>({
    resolver: zodResolver(businessFormSchema),
    defaultValues: {
      name: "",
      address: "",
      taxId: "",
      phone: "",
      email: "",
      website: "",
      logo: "",
      ice: "",
      rc: "",
    },
  });

  // Update form when enterprise data changes
  useEffect(() => {
    if (enterprise) {
      businessForm.reset({
        name: enterprise.name || "",
        address: enterprise.address || "",
        taxId: enterprise.taxId || "",
        phone: enterprise.phone || "",
        email: enterprise.email || "",
        website: enterprise.website || "",
        logo: enterprise.logo || "",
        ice: enterprise.ice || "",
        rc: enterprise.rc || "",
      });
    }
  }, [enterprise, businessForm]);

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
      const updateData: UpdateEnterpriseRequest = {
        name: data.name,
        address: data.address,
        taxId: data.taxId,
        phone: data.phone,
        email: data.email,
        website: data.website,
        logo: data.logo,
        ice: data.ice,
        rc: data.rc,
      };
      
      await updateEnterpriseDetails(updateData);
      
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
              name="name"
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
                    <FormLabel>Numéro fiscal</FormLabel>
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
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={businessForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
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
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={businessForm.control}
                name="ice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ICE</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={businessForm.control}
                name="rc"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>RC</FormLabel>
                    <FormControl>
                      <Input {...field} />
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
                  <FormLabel>Logo URL</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormDescription>
                    URL de votre logo (sera affiché sur les factures et devis)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <RoleBasedAccess allowedRoles={['admin', 'super_admin']}>
              <Button type="submit" disabled={isLoading || enterpriseLoading}>
                {isLoading ? "Enregistrement..." : "Enregistrer les informations"}
              </Button>
            </RoleBasedAccess>
          </form>
        </Form>
      </div>
      
      <Separator />
      
      <div>
        <h2 className="text-2xl font-bold mb-6">Formats de numérotation</h2>
        <Form {...numberingForm}>
          <form onSubmit={numberingForm.handleSubmit(onNumberingSubmit)} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Format des devis</CardTitle>
                <CardDescription>
                  Définissez comment les numéros de devis sont générés
                </CardDescription>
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
                          Ex: DVS, DEVIS, QT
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
                          <Input type="number" {...field} />
                        </FormControl>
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
                        Utilisez {"{year}"}, {"{prefix}"}, {"{number:00000}"} comme variables
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Format des factures</CardTitle>
                <CardDescription>
                  Définissez comment les numéros de factures sont générés
                </CardDescription>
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
                          Ex: FACT, INV, FA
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
                          <Input type="number" {...field} />
                        </FormControl>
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
                        Utilisez {"{year}"}, {"{prefix}"}, {"{number:00000}"} comme variables
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
            
            <RoleBasedAccess allowedRoles={['admin', 'super_admin']}>
              <Button type="submit" disabled={isLoading || numberingLoading}>
                {isLoading ? "Enregistrement..." : "Enregistrer les formats"}
              </Button>
            </RoleBasedAccess>
          </form>
        </Form>
      </div>
    </div>
  );
};

export default BusinessSettings;
