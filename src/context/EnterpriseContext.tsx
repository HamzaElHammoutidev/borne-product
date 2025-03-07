import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import enterpriseService, { Enterprise, UpdateEnterpriseRequest } from '@/services/enterpriseService';
import { toast } from 'sonner';

interface EnterpriseContextType {
  enterprise: Enterprise | null;
  isLoading: boolean;
  updateEnterpriseDetails: (data: UpdateEnterpriseRequest) => Promise<void>;
  refreshEnterpriseData: () => Promise<void>;
}

const EnterpriseContext = createContext<EnterpriseContextType | undefined>(undefined);

export const EnterpriseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [enterprise, setEnterprise] = useState<Enterprise | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchEnterpriseData = async () => {
    if (!user?.enterpriseId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const data = await enterpriseService.getEnterprise(user.enterpriseId);
      setEnterprise(data);
    } catch (error) {
      console.error('Error fetching enterprise data:', error);
      toast("Erreur", {
        description: "Impossible de charger les informations de l'entreprise."
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEnterpriseData();
  }, [user?.enterpriseId]);

  const updateEnterpriseDetails = async (data: UpdateEnterpriseRequest) => {
    if (!user?.enterpriseId || !enterprise) {
      toast("Erreur", {
        description: "Informations d'entreprise non disponibles."
      });
      return;
    }

    setIsLoading(true);
    try {
      const updatedEnterprise = await enterpriseService.updateEnterprise(user.enterpriseId, data);
      setEnterprise(updatedEnterprise);
      toast("Succès", {
        description: "Informations de l'entreprise mises à jour avec succès."
      });
    } catch (error) {
      console.error('Error updating enterprise data:', error);
      toast("Erreur", {
        description: "Impossible de mettre à jour les informations de l'entreprise."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const refreshEnterpriseData = async () => {
    await fetchEnterpriseData();
  };

  return (
    <EnterpriseContext.Provider
      value={{
        enterprise,
        isLoading,
        updateEnterpriseDetails,
        refreshEnterpriseData
      }}
    >
      {children}
    </EnterpriseContext.Provider>
  );
};

export const useEnterprise = () => {
  const context = useContext(EnterpriseContext);
  if (context === undefined) {
    throw new Error('useEnterprise must be used within an EnterpriseProvider');
  }
  return context;
}; 