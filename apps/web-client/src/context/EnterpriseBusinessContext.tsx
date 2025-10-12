/**
 * Enterprise Business Context
 * Integrates all enterprise patterns from the Business Module Playbook
 * 
 * Features:
 * - Problem+JSON error handling with traceId
 * - Automatic Idempotency-Key generation
 * - X-Business-Id header injection
 * - RUM telemetry with correlation
 * - Optimistic updates
 * - Error recovery
 */

import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect } from 'react';
import { enterpriseApiClient } from '@/shared/infrastructure/api/enterpriseApiClient';
import { useProblemError } from '@/hooks/useProblemError';
import { telemetry } from '@/shared/services/telemetry';
import { Business, BusinessListItem, CreateBusinessData, UpdateBusinessData } from './BusinessContext';

interface EnterpriseBusinessContextType {
  // State
  currentBusiness: Business | null;
  businesses: BusinessListItem[];
  isLoading: boolean;
  
  // Operations with enterprise patterns
  selectBusiness: (business: Business | null) => void;
  fetchMyBusiness: () => Promise<void>;
  fetchBusinessById: (id: string) => Promise<Business | null>;
  createBusiness: (data: CreateBusinessData) => Promise<Business | null>;
  updateBusiness: (id: string, data: UpdateBusinessData) => Promise<Business | null>;
  
  // Error handling
  problem: any;
  showErrorDrawer: boolean;
  clearError: () => void;
  ErrorDrawer: React.FC<{ onRetry?: () => void }>;
  
  // Permissions (RBAC)
  canEditBusiness: () => boolean;
  canEditSettings: () => boolean;
  canViewFinancials: () => boolean;
}

const EnterpriseBusinessContext = createContext<EnterpriseBusinessContextType | undefined>(undefined);

export const useEnterpriseBusinessContext = () => {
  const context = useContext(EnterpriseBusinessContext);
  if (!context) {
    throw new Error('useEnterpriseBusinessContext must be used within EnterpriseBusinessProvider');
  }
  return context;
};

interface EnterpriseBusinessProviderProps {
  children: ReactNode;
  /** Current user's role (from auth context) */
  userRole?: string;
}

export const EnterpriseBusinessProvider: React.FC<EnterpriseBusinessProviderProps> = ({ 
  children,
  userRole = 'USER'
}) => {
  const [currentBusiness, setCurrentBusiness] = useState<Business | null>(null);
  const [businesses, setBusinesses] = useState<BusinessListItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // Problem+JSON error handling
  const { problem, showError, clearError, ErrorDrawer } = useProblemError();
  
  /**
   * Select a business and update tenant context
   */
  const selectBusiness = useCallback((business: Business | null) => {
    setCurrentBusiness(business);
    
    // Update API client tenant context
    if (business) {
      enterpriseApiClient.setBusinessId(business.id);
      telemetry.setBusinessContext(business.id);
      
      // Track business selection
      telemetry.trackBusiness('selected', {
        business_id: business.id,
        business_name: business.businessName,
      });
    } else {
      enterpriseApiClient.setBusinessId(null);
      telemetry.setBusinessContext(null);
    }
  }, []);
  
  /**
   * Fetch current user's business
   */
  const fetchMyBusiness = useCallback(async () => {
    setIsLoading(true);
    
    try {
      telemetry.trackBusiness('fetch.started');
      
      const response = await enterpriseApiClient.get('/business/my-business', {
        skipBusinessId: true, // No business context needed for this call
      });
      
      if (response?.data) {
        const business = response.data;
        setCurrentBusiness(business);
        
        // Update tenant context
        enterpriseApiClient.setBusinessId(business.id);
        telemetry.setBusinessContext(business.id);
        
        telemetry.trackBusiness('fetch.succeeded', {
          business_id: business.id,
        });
      }
      
    } catch (err: any) {
      telemetry.trackError(err, { operation: 'fetch_my_business' });
      showError(err);
    } finally {
      setIsLoading(false);
    }
  }, [showError]);
  
  /**
   * Fetch business by ID
   */
  const fetchBusinessById = useCallback(async (id: string): Promise<Business | null> => {
    setIsLoading(true);
    
    try {
      telemetry.trackBusiness('fetch_by_id.started', { business_id: id });
      
      const response = await enterpriseApiClient.get(`/business/${id}`);
      
      if (response?.data) {
        telemetry.trackBusiness('fetch_by_id.succeeded', { business_id: id });
        return response.data;
      }
      
      return null;
      
    } catch (err: any) {
      telemetry.trackError(err, { operation: 'fetch_business_by_id', business_id: id });
      showError(err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [showError]);
  
  /**
   * Create a new business
   * Uses Idempotency-Key automatically via enterpriseApiClient
   */
  const createBusiness = useCallback(async (data: CreateBusinessData): Promise<Business | null> => {
    setIsLoading(true);
    
    try {
      telemetry.trackBusiness('create.clicked', {
        business_name: data.businessName,
        industry: data.industry,
      });
      
      // POST request automatically gets Idempotency-Key from enterpriseApiClient
      const response = await enterpriseApiClient.post('/business', data, {
        skipBusinessId: true, // Business doesn't exist yet
      });
      
      if (response?.data) {
        const newBusiness = response.data;
        
        telemetry.trackBusiness('create.succeeded', {
          business_id: newBusiness.id,
          business_name: newBusiness.businessName,
          trace_id: (response as any)._traceId,
        });
        
        // Auto-select the new business
        selectBusiness(newBusiness);
        
        return newBusiness;
      }
      
      return null;
      
    } catch (err: any) {
      telemetry.trackBusiness('create.failed', {
        business_name: data.businessName,
        error: err?.message,
      });
      telemetry.trackError(err, { operation: 'create_business', data });
      showError(err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [showError, selectBusiness]);
  
  /**
   * Update business
   * Uses Idempotency-Key automatically via enterpriseApiClient
   */
  const updateBusiness = useCallback(async (id: string, data: UpdateBusinessData): Promise<Business | null> => {
    setIsLoading(true);
    
    try {
      telemetry.trackBusiness('update.clicked', {
        business_id: id,
        fields: Object.keys(data),
      });
      
      // PUT request automatically gets Idempotency-Key
      const response = await enterpriseApiClient.put(`/business/${id}`, data);
      
      if (response?.data) {
        const updated = response.data;
        
        // Update current business if it's the one being edited
        if (currentBusiness?.id === id) {
          setCurrentBusiness(updated);
        }
        
        telemetry.trackBusiness('update.succeeded', {
          business_id: id,
          trace_id: (response as any)._traceId,
        });
        
        return updated;
      }
      
      return null;
      
    } catch (err: any) {
      telemetry.trackBusiness('update.failed', {
        business_id: id,
        error: err?.message,
      });
      telemetry.trackError(err, { operation: 'update_business', business_id: id, data });
      showError(err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [currentBusiness, showError]);
  
  /**
   * RBAC: Check if user can edit business
   */
  const canEditBusiness = useCallback((): boolean => {
    return ['OWNER', 'ADMIN', 'SUPERADMIN'].includes(userRole);
  }, [userRole]);
  
  /**
   * RBAC: Check if user can edit settings
   */
  const canEditSettings = useCallback((): boolean => {
    return ['OWNER', 'ADMIN', 'SUPERADMIN'].includes(userRole);
  }, [userRole]);
  
  /**
   * RBAC: Check if user can view financials
   */
  const canViewFinancials = useCallback((): boolean => {
    return ['OWNER', 'ADMIN', 'STAFF', 'SUPERADMIN'].includes(userRole);
  }, [userRole]);
  
  const value: EnterpriseBusinessContextType = {
    currentBusiness,
    businesses,
    isLoading,
    selectBusiness,
    fetchMyBusiness,
    fetchBusinessById,
    createBusiness,
    updateBusiness,
    problem,
    showErrorDrawer: !!problem,
    clearError,
    ErrorDrawer,
    canEditBusiness,
    canEditSettings,
    canViewFinancials,
  };
  
  return (
    <EnterpriseBusinessContext.Provider value={value}>
      {children}
    </EnterpriseBusinessContext.Provider>
  );
};

