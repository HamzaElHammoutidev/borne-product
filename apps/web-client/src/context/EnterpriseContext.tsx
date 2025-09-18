import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthProvider';
import enterpriseService from '@/services/enterpriseService';
import { toast } from 'sonner';
import { Enterprise, UpdateEnterpriseInput } from '@/types/shared';

interface EnterpriseContextType {
  enterprise: Enterprise | null;
  isLoading: boolean;
  updateEnterpriseDetails: (data: UpdateEnterpriseInput) => Promise<void>;
  refreshEnterpriseData: () => Promise<void>;
}

const EnterpriseContext = createContext<EnterpriseContextType | undefined>(undefined);

export const EnterpriseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [enterprise, setEnterprise] = useState<Enterprise | null>(null);
  const [isLoading, setIsLoading] = useState(false);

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
      toast.error('Impossible de récupérer les données de l\'entreprise.');
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch enterprise data when user changes
  useEffect(() => {
    if (user?.enterpriseId) {
      fetchEnterpriseData();
    } else {
      setEnterprise(null);
    }
  }, [user]);

  const updateEnterpriseDetails = async (data: UpdateEnterpriseInput) => {
    if (!user?.enterpriseId || !enterprise) {
      toast.error('Aucune entreprise sélectionnée.');
      return;
    }

    setIsLoading(true);
    try {
      const updatedEnterprise = await enterpriseService.updateEnterprise(user.enterpriseId, data);
      setEnterprise(updatedEnterprise);
      toast.success('Données de l\'entreprise mises à jour avec succès.');
    } catch (error) {
      console.error('Error updating enterprise:', error);
      toast.error('Erreur lors de la mise à jour des données.');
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