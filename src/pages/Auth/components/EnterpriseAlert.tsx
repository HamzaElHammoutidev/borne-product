
import React from 'react';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

const EnterpriseAlert: React.FC = () => {
  return (
    <Alert className="mb-6 bg-amber-50 text-amber-800 border-amber-200">
      <AlertCircle className="h-4 w-4" />
      <AlertDescription>
        Vous devez disposer d'un identifiant d'entreprise pour vous inscrire.
        Contactez votre administrateur pour obtenir cet identifiant.
      </AlertDescription>
    </Alert>
  );
};

export default EnterpriseAlert;
