
import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { registerSchema, RegisterFormValues } from '../schemas/registerSchema';
import TextInputField from './TextInputField';
import PasswordField from './PasswordField';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

interface RegisterFormProps {
  onSubmit: (data: RegisterFormValues) => Promise<void>;
  isLoading: boolean;
  enterpriseId: string;
}

const RegisterForm: React.FC<RegisterFormProps> = ({ 
  onSubmit, 
  isLoading, 
  enterpriseId 
}) => {
  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      enterpriseId: enterpriseId,
    },
  });

  React.useEffect(() => {
    if (enterpriseId) {
      form.setValue('enterpriseId', enterpriseId);
    }
  }, [enterpriseId, form]);

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <TextInputField 
          control={form.control}
          name="name"
          label="Nom complet"
          placeholder="Jean Dupont"
          disabled={isLoading}
        />
        
        <TextInputField 
          control={form.control}
          name="email"
          label="Email"
          placeholder="nom@entreprise.com"
          type="email" 
          disabled={isLoading}
        />
        
        <TextInputField 
          control={form.control}
          name="enterpriseId"
          label="Identifiant d'entreprise *"
          placeholder="Entrez l'identifiant de votre entreprise"
          disabled={isLoading || !!enterpriseId}
        />
        
        <PasswordField 
          control={form.control}
          name="password"
          label="Mot de passe"
          disabled={isLoading}
        />
        
        <PasswordField 
          control={form.control}
          name="confirmPassword"
          label="Confirmer le mot de passe"
          disabled={isLoading}
        />
        
        <Button 
          type="submit" 
          className="w-full mt-6" 
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Création en cours...
            </>
          ) : (
            'Créer mon compte'
          )}
        </Button>
      </form>
    </Form>
  );
};

export default RegisterForm;
