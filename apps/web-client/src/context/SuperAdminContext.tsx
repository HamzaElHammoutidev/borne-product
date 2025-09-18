import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Enterprise } from '@/types/shared';
import { useAuth } from './AuthProvider';
import enterpriseService from '@/shared/services/enterpriseService';
import { toast } from 'sonner';

interface SuperAdminContextType {
  selectedEnterprise: Enterprise | null;
  setSelectedEnterprise: (enterprise: Enterprise | null) => void;
  availableEnterprises: Enterprise[];
  isLoading: boolean;
  refreshEnterprises: () => Promise<void>;
}

const SuperAdminContext = createContext<SuperAdminContextType | undefined>(undefined);

export const SuperAdminProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [selectedEnterprise, setSelectedEnterprise] = useState<Enterprise | null>(null);
  const [availableEnterprises, setAvailableEnterprises] = useState<Enterprise[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Only initialize for superadmin users
  const isSuperAdmin = user?.role === 'superadmin';

  const fetchEnterprises = async () => {
    if (!isSuperAdmin) return;

    setIsLoading(true);
    try {
      const enterprises = await enterpriseService.getAllEnterprises();
      setAvailableEnterprises(enterprises);
      
      // If no enterprise is selected and we have enterprises, select the first one
      if (!selectedEnterprise && enterprises.length > 0) {
        setSelectedEnterprise(enterprises[0]);
      }
    } catch (error) {
      console.error('Error fetching enterprises:', error);
      toast.error('Failed to load enterprises');
    } finally {
      setIsLoading(false);
    }
  };

  const refreshEnterprises = async () => {
    await fetchEnterprises();
  };

  // Load enterprises when superadmin logs in
  useEffect(() => {
    if (isSuperAdmin) {
      fetchEnterprises();
    } else {
      // Clear enterprise data for non-superadmin users
      setSelectedEnterprise(null);
      setAvailableEnterprises([]);
    }
  }, [isSuperAdmin]);

  // Save selected enterprise to localStorage for persistence
  useEffect(() => {
    if (selectedEnterprise) {
      localStorage.setItem('superadmin_selected_enterprise', JSON.stringify(selectedEnterprise));
    } else {
      localStorage.removeItem('superadmin_selected_enterprise');
    }
  }, [selectedEnterprise]);

  // Restore selected enterprise from localStorage on mount
  useEffect(() => {
    if (isSuperAdmin) {
      const savedEnterprise = localStorage.getItem('superadmin_selected_enterprise');
      if (savedEnterprise) {
        try {
          const enterprise = JSON.parse(savedEnterprise);
          setSelectedEnterprise(enterprise);
        } catch (error) {
          console.error('Error parsing saved enterprise:', error);
          localStorage.removeItem('superadmin_selected_enterprise');
        }
      }
    }
  }, [isSuperAdmin]);

  const contextValue: SuperAdminContextType = {
    selectedEnterprise,
    setSelectedEnterprise,
    availableEnterprises,
    isLoading,
    refreshEnterprises,
  };

  return (
    <SuperAdminContext.Provider value={contextValue}>
      {children}
    </SuperAdminContext.Provider>
  );
};

export const useSuperAdmin = () => {
  const context = useContext(SuperAdminContext);
  if (context === undefined) {
    throw new Error('useSuperAdmin must be used within a SuperAdminProvider');
  }
  return context;
};
