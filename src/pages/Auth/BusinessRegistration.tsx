
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import AuthLayout from '@/components/AuthLayout';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { toast } from 'sonner';

const formSchema = z.object({
  enterpriseName: z.string().min(2, {
    message: "Le nom de l'entreprise doit comporter au moins 2 caractères",
  }),
  email: z.string().email({
    message: "Veuillez saisir une adresse email valide",
  }),
  password: z.string().min(8, {
    message: "Le mot de passe doit comporter au moins 8 caractères",
  }),
  name: z.string().min(2, {
    message: "Votre nom doit comporter au moins 2 caractères",
  }),
});

type FormValues = z.infer<typeof formSchema>;

const BusinessRegistration = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      enterpriseName: "",
      email: "",
      password: "",
      name: "",
    },
  });

  async function onSubmit(values: FormValues) {
    setIsLoading(true);
    
    try {
      // This feature is not yet implemented
      // In the future, it will register an enterprise and create an admin user
      toast.error("La fonctionnalité d'enregistrement d'entreprise n'est pas encore disponible.");
      navigate('/register');
    } catch (error) {
      toast.error("Une erreur s'est produite lors de l'enregistrement.");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }
  
  return (
    <AuthLayout title="Enregistrer votre entreprise" subtitle="Créez un compte pour votre entreprise">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="enterpriseName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nom de l'entreprise</FormLabel>
                <FormControl>
                  <Input placeholder="Nom de votre entreprise" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Votre nom</FormLabel>
                <FormControl>
                  <Input placeholder="Votre nom complet" {...field} />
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
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="votreemail@exemple.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Mot de passe</FormLabel>
                <FormControl>
                  <Input type="password" placeholder="********" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Enregistrement..." : "Enregistrer"}
          </Button>
        </form>
      </Form>
      
      <div className="mt-4 text-center">
        <p className="text-sm text-muted-foreground">
          Vous avez déjà un compte?{" "}
          <Button variant="link" onClick={() => navigate('/login')} className="p-0">
            Connectez-vous
          </Button>
        </p>
      </div>
    </AuthLayout>
  );
};

export default BusinessRegistration;
