
import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import AuthLayout from '@/components/AuthLayout';
import RegisterForm from './components/RegisterForm';
import EnterpriseAlert from './components/EnterpriseAlert';
import { RegisterFormValues } from './schemas/registerSchema';

const Register = () => {
  const { register: registerUser, isLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const enterpriseId = searchParams.get('enterpriseId') || '';
  
  const onSubmit = async (data: RegisterFormValues) => {
    await registerUser(data.email, data.password, data.name, data.enterpriseId);
  };

  return (
    <AuthLayout 
      title="Créer un compte" 
      subtitle="Commencez à gérer votre entreprise"
      footerText="Déjà inscrit ?"
      footerLink={{ text: "Se connecter", to: "/login" }}
    >
      <EnterpriseAlert />
      <RegisterForm 
        onSubmit={onSubmit}
        isLoading={isLoading}
        enterpriseId={enterpriseId}
      />
    </AuthLayout>
  );
};

export default Register;
