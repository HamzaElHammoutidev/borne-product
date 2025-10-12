import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { apiClient } from '../shared/infrastructure/api/apiClient';

// Business Types
export interface Business {
  id: string;
  businessName: string;
  address?: string;
  city?: string;
  postalCode?: string;
  country?: string;
  taxId?: string;
  phone?: string;
  email?: string;
  website?: string;
  logo?: string;
  ice?: string;
  rc?: string;
  cnss?: string;
  ifField?: string;
  patent?: string;
  ownerId: string;
  industry?: string;
  companySize?: string;
  fiscalYearEnd?: number;
  timezone?: string;
  locale?: string;
  isActive: boolean;
  subscriptionStatus: string;
  subscriptionPlan: string;
  subscriptionExpiresAt?: string;
  fullAddress?: string;
  hasValidICE?: boolean;
  isSubscriptionExpired?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessListItem {
  id: string;
  businessName: string;
  city?: string;
  country?: string;
  phone?: string;
  email?: string;
  ice?: string;
  industry?: string;
  companySize?: string;
  isActive: boolean;
  subscriptionStatus: string;
  subscriptionPlan: string;
  subscriptionExpiresAt?: string;
  createdAt: string;
  totalInvoices?: number;
  activeClients?: number;
  isSubscriptionExpired?: boolean;
}

export interface BusinessSearchParams {
  searchTerm?: string;
  industry?: string;
  companySize?: string;
  country?: string;
  city?: string;
  isActive?: boolean;
  subscriptionStatus?: string;
  subscriptionPlan?: string;
  subscriptionExpired?: boolean;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDirection?: 'ASC' | 'DESC';
}

export interface CreateBusinessData {
  businessName: string;
  address?: string;
  city?: string;
  postalCode?: string;
  country?: string;
  taxId?: string;
  phone?: string;
  email?: string;
  website?: string;
  logo?: string;
  ice?: string;
  rc?: string;
  cnss?: string;
  ifField?: string;
  patent?: string;
  ownerId: string;
  industry?: string;
  companySize?: string;
  fiscalYearEnd?: number;
  timezone?: string;
  locale?: string;
}

export interface UpdateBusinessData {
  businessName?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  country?: string;
  taxId?: string;
  phone?: string;
  email?: string;
  website?: string;
  logo?: string;
  ice?: string;
  rc?: string;
  cnss?: string;
  ifField?: string;
  patent?: string;
  industry?: string;
  companySize?: string;
  fiscalYearEnd?: number;
  timezone?: string;
  locale?: string;
}

interface BusinessContextType {
  currentBusiness: Business | null;
  businesses: BusinessListItem[];
  isLoading: boolean;
  error: string | null;
  
  // Business operations
  fetchMyBusiness: () => Promise<void>;
  fetchBusinessById: (id: string) => Promise<Business | null>;
  fetchAllBusinesses: (page?: number, size?: number) => Promise<void>;
  searchBusinesses: (params: BusinessSearchParams) => Promise<void>;
  createBusiness: (data: CreateBusinessData) => Promise<Business | null>;
  updateBusiness: (id: string, data: UpdateBusinessData) => Promise<Business | null>;
  deleteBusiness: (id: string) => Promise<boolean>;
  activateBusiness: (id: string) => Promise<boolean>;
  deactivateBusiness: (id: string) => Promise<boolean>;
  
  // UI state
  clearError: () => void;
  refreshBusiness: () => Promise<void>;
}

const BusinessContext = createContext<BusinessContextType | undefined>(undefined);

export const useBusinessContext = () => {
  const context = useContext(BusinessContext);
  if (!context) {
    throw new Error('useBusinessContext must be used within a BusinessProvider');
  }
  return context;
};

interface BusinessProviderProps {
  children: ReactNode;
}

export const BusinessProvider: React.FC<BusinessProviderProps> = ({ children }) => {
  const [currentBusiness, setCurrentBusiness] = useState<Business | null>(null);
  const [businesses, setBusinesses] = useState<BusinessListItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleApiError = (err: any, defaultMessage: string) => {
    const errorMessage = err?.response?.data?.message || err?.message || defaultMessage;
    setError(errorMessage);
    console.error(defaultMessage, err);
    return null;
  };

  const fetchMyBusiness = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/business/my-business');
      if (response.data?.data) {
        setCurrentBusiness(response.data.data);
      }
    } catch (err: any) {
      handleApiError(err, 'Failed to fetch business');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchBusinessById = useCallback(async (id: string): Promise<Business | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get(`/business/${id}`);
      if (response.data?.data) {
        return response.data.data;
      }
      return null;
    } catch (err: any) {
      return handleApiError(err, 'Failed to fetch business');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchAllBusinesses = useCallback(async (page = 0, size = 20) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/business', {
        params: { page, size, sortBy: 'businessName', sortDirection: 'ASC' }
      });
      if (response.data?.data?.content) {
        setBusinesses(response.data.data.content);
      }
    } catch (err: any) {
      handleApiError(err, 'Failed to fetch businesses');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const searchBusinesses = useCallback(async (params: BusinessSearchParams) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.post('/business/search', params);
      if (response.data?.data?.content) {
        setBusinesses(response.data.data.content);
      }
    } catch (err: any) {
      handleApiError(err, 'Failed to search businesses');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createBusiness = useCallback(async (data: CreateBusinessData): Promise<Business | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.post('/business', data);
      if (response.data?.data) {
        await fetchAllBusinesses();
        return response.data.data;
      }
      return null;
    } catch (err: any) {
      return handleApiError(err, 'Failed to create business');
    } finally {
      setIsLoading(false);
    }
  }, [fetchAllBusinesses]);

  const updateBusiness = useCallback(async (id: string, data: UpdateBusinessData): Promise<Business | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.put(`/business/${id}`, data);
      if (response.data?.data) {
        if (currentBusiness?.id === id) {
          setCurrentBusiness(response.data.data);
        }
        await fetchAllBusinesses();
        return response.data.data;
      }
      return null;
    } catch (err: any) {
      return handleApiError(err, 'Failed to update business');
    } finally {
      setIsLoading(false);
    }
  }, [currentBusiness, fetchAllBusinesses]);

  const deleteBusiness = useCallback(async (id: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      await apiClient.delete(`/business/${id}`);
      await fetchAllBusinesses();
      return true;
    } catch (err: any) {
      handleApiError(err, 'Failed to delete business');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [fetchAllBusinesses]);

  const activateBusiness = useCallback(async (id: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      await apiClient.post(`/business/${id}/activate`);
      await fetchAllBusinesses();
      return true;
    } catch (err: any) {
      handleApiError(err, 'Failed to activate business');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [fetchAllBusinesses]);

  const deactivateBusiness = useCallback(async (id: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      await apiClient.post(`/business/${id}/deactivate`);
      await fetchAllBusinesses();
      return true;
    } catch (err: any) {
      handleApiError(err, 'Failed to deactivate business');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [fetchAllBusinesses]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const refreshBusiness = useCallback(async () => {
    if (currentBusiness) {
      await fetchMyBusiness();
    }
  }, [currentBusiness, fetchMyBusiness]);

  const value: BusinessContextType = {
    currentBusiness,
    businesses,
    isLoading,
    error,
    fetchMyBusiness,
    fetchBusinessById,
    fetchAllBusinesses,
    searchBusinesses,
    createBusiness,
    updateBusiness,
    deleteBusiness,
    activateBusiness,
    deactivateBusiness,
    clearError,
    refreshBusiness,
  };

  return (
    <BusinessContext.Provider value={value}>
      {children}
    </BusinessContext.Provider>
  );
};

