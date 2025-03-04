
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Building2 } from 'lucide-react';

import authService from '@/services/authService';
import AuthLayout from '@/components/AuthLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from "sonner";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';

const businessSchema = z.object({
  name: z.string().min(2, 'Nom de l\'entreprise requis'),
  email: z.string().email('Email professionnel invalide').min(1, 'Email professionnel requis'),
  address: z.string().optional(),
  phone: z.string().optional(),
  ice: z.string().optional(),
  rc: z.string().optional(),
});

type BusinessFormValues = z.infer<typeof businessSchema>;

const BusinessRegistration = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  
  const form = useForm<BusinessFormValues>({
    resolver: zodResolver(businessSchema),
    defaultValues: {
      name: '',
      email: '',
      address: '',
      phone: '',
      ice: '',
      rc: '',
    },
  });

  const onSubmit = async (data: BusinessFormValues) => {
    setIsLoading(true);
    
    try {
      const response = await authService.registerEnterprise(data);
      
      toast({
        title: "Entreprise enregistrée",
        description: "Votre entreprise a été enregistrée avec succès. Utilisez l'identifiant d'entreprise pour créer votre compte.",
      });
      
      // Navigate to register page and pass enterpriseId as state
      navigate('/register', { 
        state: { enterpriseId: response.enterpriseId } 
      });
    } catch (error) {
      console.error('Business registration error:', error);
      toast({
        variant: "destructive",
        title: "Erreur d'enregistrement",
        description: error instanceof Error ? error.message : "Impossible d'enregistrer l'entreprise. Veuillez réessayer.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout 
      title="Enregistrer votre entreprise" 
      subtitle="Première étape : créez votre profil d'entreprise"
      footerText="Vous avez déjà un identifiant d'entreprise ?"
      footerLink={{ text: "Créer un compte utilisateur", to: "/register" }}
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nom de l'entreprise</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Votre entreprise"
                    {...field}
                    disabled={isLoading}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email professionnel</FormLabel>
                <FormControl>
                  <Input
                    placeholder="contact@entreprise.com"
                    type="email"
                    {...field}
                    disabled={isLoading}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="address"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Adresse</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Adresse de l'entreprise"
                    {...field}
                    disabled={isLoading}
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
                <FormLabel>Téléphone</FormLabel>
                <FormControl>
                  <Input
                    placeholder="+33 1 23 45 67 89"
                    {...field}
                    disabled={isLoading}
                  />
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
                  <FormLabel>Numéro ICE (optionnel)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Identifiant Commun de l'Entreprise"
                      {...field}
                      disabled={isLoading}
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
                  <FormLabel>Registre du commerce (optionnel)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Numéro RC"
                      {...field}
                      disabled={isLoading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          
          <Button 
            type="submit" 
            className="w-full mt-6" 
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Enregistrement en cours...
              </>
            ) : (
              <>
                <Building2 className="mr-2 h-4 w-4" />
                Enregistrer l'entreprise
              </>
            )}
          </Button>
        </form>
      </Form>
    </AuthLayout>
  );
};

export default BusinessRegistration;
