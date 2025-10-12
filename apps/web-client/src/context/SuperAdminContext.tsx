import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Enterprise } from '@/shared/types/shared';
import { useAuth } from './AuthProvider';
import enterpriseService from '@/shared/services/enterpriseService';
import userDataService from '@/shared/services/userDataService';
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
      
      // Auto-select logic:
      // 1. If there's a saved enterprise in localStorage that exists in the list, keep it
      // 2. Otherwise, select the first available enterprise
      setSelectedEnterprise(currentSelected => {
        // If we already have a valid selected enterprise, keep it
        if (currentSelected && enterprises.some(e => e.id === currentSelected.id)) {
          console.log('SuperAdminContext: Keeping current selection:', currentSelected.name);
          return currentSelected;
        }
        
        // Otherwise, auto-select the first enterprise
        if (enterprises.length > 0) {
          console.log('SuperAdminContext: Auto-selecting first enterprise:', enterprises[0].name);
          return enterprises[0];
        }
        
        return null;
      });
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

  // Restore selected enterprise from localStorage on mount (runs first)
  useEffect(() => {
    if (isSuperAdmin) {
      const savedEnterprise = localStorage.getItem('superadmin_selected_enterprise');
      if (savedEnterprise) {
        try {
          const enterprise = JSON.parse(savedEnterprise);
          console.log('SuperAdminContext: Restored enterprise from localStorage:', enterprise.name);
          setSelectedEnterprise(enterprise);
        } catch (error) {
          console.error('Error parsing saved enterprise:', error);
          localStorage.removeItem('superadmin_selected_enterprise');
        }
      }
    }
  }, [isSuperAdmin]);

  // Load enterprises when superadmin logs in (runs after restoration)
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

  // **CRITICAL FIX**: Update userDataService when enterprise is selected
  // This ensures all services (numbering, products, etc.) use the correct business ID
  useEffect(() => {
    if (isSuperAdmin && selectedEnterprise) {
      console.log(`SuperAdminContext: Setting enterpriseId to ${selectedEnterprise.id} for business: ${selectedEnterprise.name}`);
      userDataService.setEnterpriseId(selectedEnterprise.id);
      
      // Trigger a custom event that other components can listen to
      window.dispatchEvent(new CustomEvent('enterpriseChanged', { 
        detail: { enterpriseId: selectedEnterprise.id } 
      }));
    } else if (isSuperAdmin && !selectedEnterprise) {
      console.log('SuperAdminContext: No enterprise selected, keeping default');
      // Don't clear it completely, keep the default-enterprise fallback
    }
  }, [isSuperAdmin, selectedEnterprise]);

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
