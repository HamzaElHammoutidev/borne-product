
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, UploadCloud } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import AuthLayout from '@/components/AuthLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useAuth } from '@/context/AuthContext';
import { businessAPI } from '@/services/api';

const MAX_FILE_SIZE = 5000000; // 5MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png"];

const businessFormSchema = z.object({
  companyName: z.string().min(1, 'Nom de l\'entreprise requis'),
  address: z.string().min(1, 'Adresse requise'),
  email: z.string().email('Email invalide').min(1, 'Email requis'),
  ice: z.string().regex(/^\d+$/, 'ICE doit être un nombre').min(1, 'ICE requis'),
  rc: z.string().regex(/^\d+$/, 'RC doit être un nombre').min(1, 'RC requis'),
  cnss: z.string().regex(/^\d+$/, 'CNSS doit être un nombre').min(1, 'CNSS requis'),
  if: z.string().regex(/^\d+$/, 'IF doit être un nombre').min(1, 'IF requis'),
  patent: z.string().regex(/^\d+$/, 'Patente doit être un nombre').min(1, 'Patente requise'),
  logo: z.instanceof(FileList).refine(
    (files) => files.length === 0 || (files.length === 1 && files[0].size <= MAX_FILE_SIZE), 
    'La taille maximale du logo est de 5MB'
  ).refine(
    (files) => files.length === 0 || (files.length === 1 && ACCEPTED_IMAGE_TYPES.includes(files[0].type)),
    'Formats acceptés: .jpg, .jpeg, .png'
  ).optional(),
});

type BusinessFormValues = z.infer<typeof businessFormSchema>;

const BusinessRegistration = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  
  const form = useForm<BusinessFormValues>({
    resolver: zodResolver(businessFormSchema),
    defaultValues: {
      companyName: '',
      address: '',
      email: '',
      ice: '',
      rc: '',
      cnss: '',
      if: '',
      patent: '',
    },
  });

  const handleLogoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (fileList && fileList.length > 0) {
      const file = fileList[0];
      
      // Update form value
      form.setValue('logo', fileList);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setLogoPreview(null);
    }
  };

  const onSubmit = async (data: BusinessFormValues) => {
    if (!user) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Vous devez être connecté pour créer une entreprise.",
      });
      navigate('/login');
      return;
    }
    
    setIsLoading(true);
    
    try {
      // Convert logo to base64 if provided
      let logoBase64 = null;
      if (data.logo && data.logo.length > 0) {
        const file = data.logo[0];
        logoBase64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
      }
      
      const businessData = {
        user_id: user.id,
        name: data.companyName,
        email: data.email,
        address: data.address,
        ice: data.ice,
        rc: data.rc,
        cnss: data.cnss,
        if_number: data.if,
        patent: data.patent,
        logo_url: logoBase64
      };
      
      await businessAPI.updateBusiness(businessData);
      
      toast({
        title: "Entreprise créée",
        description: "Vos informations ont été enregistrées.",
      });
      
      navigate('/dashboard');
    } catch (error) {
      console.error('Business registration error:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de créer l'entreprise. Veuillez réessayer.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout 
      title="Inscription Entreprise" 
      subtitle="Créez votre compte de gestion d'entreprise"
      footerText="Déjà un compte ?"
      footerLink={{ text: "Se connecter", to: "/login" }}
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Logo Upload */}
          <div className="mb-6">
            <FormLabel className="block mb-2">Logo de l'entreprise</FormLabel>
            <div className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-md">
              {logoPreview ? (
                <div className="relative w-32 h-32 mb-4">
                  <img 
                    src={logoPreview} 
                    alt="Logo preview" 
                    className="w-full h-full object-contain"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="absolute -top-2 -right-2 rounded-full p-1 h-6 w-6"
                    onClick={() => {
                      setLogoPreview(null);
                      form.setValue('logo', undefined);
                    }}
                  >
                    ×
                  </Button>
                </div>
              ) : (
                <UploadCloud className="h-12 w-12 text-gray-400 mb-2" />
              )}
              
              <label className="flex flex-col items-center justify-center cursor-pointer">
                <span className="text-sm font-medium text-primary hover:underline">
                  {logoPreview ? 'Changer de logo' : 'Ajouter votre logo'}
                </span>
                <input
                  type="file"
                  className="hidden"
                  accept=".jpg,.jpeg,.png"
                  onChange={handleLogoChange}
                  disabled={isLoading}
                />
              </label>
              <p className="text-xs text-muted-foreground mt-2">
                PNG, JPG ou JPEG. Max 5MB.
              </p>
              {form.formState.errors.logo && (
                <p className="text-sm text-destructive mt-1">
                  {form.formState.errors.logo.message}
                </p>
              )}
            </div>
          </div>

          {/* Company Information */}
          <div className="grid md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="companyName"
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
                  <FormLabel>Email</FormLabel>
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
          </div>

          <FormField
            control={form.control}
            name="address"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Adresse</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Adresse complète"
                    {...field}
                    disabled={isLoading}
                    rows={3}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Business Identifiers */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <FormField
              control={form.control}
              name="ice"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>ICE</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="00000000000"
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
                  <FormLabel>RC</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="00000"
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
              name="cnss"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>CNSS</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="0000000"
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
              name="if"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>IF</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="00000000"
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
              name="patent"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Patente</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="00000000"
                      {...field}
                      disabled={isLoading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="mt-6">
            <Button 
              type="submit" 
              className="w-full" 
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Création en cours...
                </>
              ) : (
                'Créer mon compte entreprise'
              )}
            </Button>
          </div>
        </form>
      </Form>
    </AuthLayout>
  );
};

export default BusinessRegistration;
