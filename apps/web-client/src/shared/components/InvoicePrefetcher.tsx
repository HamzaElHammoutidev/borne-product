import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useInvoicePrefetch } from '@/shared/hooks/useOptimizedInvoices';
import { useAuth } from '@/context/AuthProvider';
import { useSuperAdmin } from '@/context/SuperAdminContext';

/**
 * Invoice Prefetcher Component
 * 
 * Automatically prefetches invoice data based on user navigation and context
 * to improve perceived performance and reduce loading times.
 */
export const InvoicePrefetcher: React.FC = () => {
  const location = useLocation();
  const { user } = useAuth();
  const { selectedEnterprise } = useSuperAdmin();
  const { prefetchInvoiceList, prefetchInvoiceStats, prefetchRecentInvoices } = useInvoicePrefetch();

  useEffect(() => {
    // Prefetch based on current route
    const currentPath = location.pathname;
    
    // Always prefetch recent invoices and stats for dashboard
    if (currentPath === '/dashboard' || currentPath === '/') {
      prefetchRecentInvoices(20);
      prefetchInvoiceStats(user?.role === 'superadmin' ? selectedEnterprise?.id : undefined);
    }
    
    // Prefetch invoice list when navigating to invoices
    if (currentPath.startsWith('/invoices')) {
      const baseParams = {
        page: 1,
        limit: 20,
        sortBy: 'createdAt' as const,
        sortOrder: 'desc' as const,
      };
      
      // Prefetch with enterprise context if superadmin
      if (user?.role === 'superadmin' && selectedEnterprise) {
        prefetchInvoiceList({
          ...baseParams,
          enterpriseId: selectedEnterprise.id,
        });
      } else {
        prefetchInvoiceList(baseParams);
      }
      
      // Also prefetch stats
      prefetchInvoiceStats(user?.role === 'superadmin' ? selectedEnterprise?.id : undefined);
    }
    
    // Prefetch when user hovers over navigation links (if we detect it)
    // This could be enhanced with actual hover detection
  }, [location.pathname, user?.role, selectedEnterprise?.id, prefetchInvoiceList, prefetchInvoiceStats, prefetchRecentInvoices]);

  // This component doesn't render anything
  return null;
};

/**
 * Hook for manual prefetching in specific components
 */
export const useInvoiceNavigationPrefetch = () => {
  const { prefetchInvoiceList, prefetchInvoiceStats, prefetchRecentInvoices } = useInvoicePrefetch();
  const { user } = useAuth();
  const { selectedEnterprise } = useSuperAdmin();

  const prefetchForDashboard = () => {
    prefetchRecentInvoices(20);
    prefetchInvoiceStats(user?.role === 'superadmin' ? selectedEnterprise?.id : undefined);
  };

  const prefetchForInvoiceManagement = (params?: any) => {
    const baseParams = {
      page: 1,
      limit: 20,
      sortBy: 'createdAt' as const,
      sortOrder: 'desc' as const,
      ...params,
    };
    
    if (user?.role === 'superadmin' && selectedEnterprise) {
      prefetchInvoiceList({
        ...baseParams,
        enterpriseId: selectedEnterprise.id,
      });
    } else {
      prefetchInvoiceList(baseParams);
    }
    
    prefetchInvoiceStats(user?.role === 'superadmin' ? selectedEnterprise?.id : undefined);
  };

  const prefetchForInvoiceDetails = (invoiceId: string) => {
    // This would prefetch the specific invoice if we had that hook
    // For now, we can prefetch the list that might contain this invoice
    prefetchForInvoiceManagement();
  };

  return {
    prefetchForDashboard,
    prefetchForInvoiceManagement,
    prefetchForInvoiceDetails,
  };
};




