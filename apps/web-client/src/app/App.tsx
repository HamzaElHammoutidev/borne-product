import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { TooltipProvider } from '@/shared/components/ui/tooltip';
import { Toaster } from 'sonner';
import ErrorBoundary from '@/shared/components/ErrorBoundary';
import ProtectedRoute from './router/ProtectedRoute';
import RoleBasedRoute from './router/RoleBasedRoute';
import userDataService from '@/shared/services/userDataService';
import syncService from '@/shared/services/syncService';
import AppInitializer from './providers/AppInitializer';
import AppLoading from '@/shared/components/AppLoading';
import MockToggle from '@/shared/components/MockToggle';

// Providers
import AuthProvider, { useAuth } from '@/context/AuthProvider';
import ClientProvider from '@/context/ClientProvider';
import InvoiceProvider from '@/context/InvoiceProvider';
import { TranslationProvider } from '@/context/TranslationContext';
import { EnterpriseProvider } from '@/context/EnterpriseContext';
import { SuperAdminProvider } from '@/context/SuperAdminContext';
import { QuoteProvider } from '@/context/QuoteProvider';
import { NumberingProvider } from '@/context/NumberingContext';
import { InvoicePrefetcher } from '@/shared/components/InvoicePrefetcher';

// Auth Pages
import Login from '@/features/authentication/Login';
import Register from '@/features/authentication/Register';
import ForgotPassword from '@/features/authentication/ForgotPassword';
import ResetPassword from '@/features/authentication/ResetPassword';
import BusinessRegistration from '@/features/authentication/BusinessRegistration';

// Dashboard Pages
import Dashboard from '@/features/dashboard/Dashboard';
import Settings from '@/features/settings/Settings';
import Profile from '@/features/settings/Settings';
import SequentialNumbering from '@/features/settings/SequentialNumbering';

// Client Pages
import ClientManagement from '@/features/clients/ClientManagement';
import ClientDetails from '@/features/clients/ClientDetails';

// Quote Pages
import Quotes from '@/features/quotes/Quotes';
import QuoteDetails from '@/features/quotes/QuoteDetails';
import NewQuote from '@/features/quotes/NewQuote';

// Invoice Pages
import Invoices from '@/features/invoices/Invoices';
import InvoiceDetails from '@/features/invoices/InvoiceDetails';
import NewInvoice from '@/features/invoices/NewInvoice';

// Product Pages
import ProductsManagement from '@/features/products/ProductsManagement';

// Inventory Pages
import InventoryManagement from '@/features/inventory/pages/InventoryManagement';
import InventoryItemDetails from '@/features/inventory/pages/InventoryItemDetails';
import WarehouseManagement from '@/features/inventory/pages/WarehouseManagement';
import StockMovements from '@/features/inventory/pages/StockMovements';
import InventoryTransfers from '@/features/inventory/pages/InventoryTransfers';
import ReorderAlertsDashboard from '@/features/inventory/pages/ReorderAlertsDashboard';

// Admin Pages
import UserManagement from '@/features/shared/Admin/UserManagement';
import EnterpriseUserManagement from '@/features/shared/Admin/EnterpriseUserManagement';
import EnterpriseManagement from '@/features/shared/Admin/EnterpriseManagement';
import EnterpriseUsers from '@/features/shared/Admin/EnterpriseUsers';

// Initialize services with proper error handling
const initializeServices = () => {
  try {
    console.log("App: Initializing userDataService...");
    userDataService.initialize();
    console.log("App: userDataService initialized");
    
    console.log("App: Initializing syncService...");
    syncService.initialize();
    console.log("App: syncService initialized");
  } catch (error) {
    console.error("Error initializing services:", error);
  }
};

// Initialize on app load
initializeServices();

// Wrapper component that uses the auth context
const AppWithAuth: React.FC = () => {
  const auth = useAuth();
  
  return (
    <AppInitializer isAuthLoading={auth.isLoading}>
      <EnterpriseProvider>
        <SuperAdminProvider>
          <NumberingProvider>
            <ClientProvider>
              <QuoteProvider>
                <InvoiceProvider>
                <ErrorBoundary>
                  <InvoicePrefetcher />
                  <Routes>
                    {/* Auth Routes - No contexts needed at this level */}
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/reset-password" element={<ResetPassword />} />
                    <Route path="/business-registration" element={<BusinessRegistration />} />

                    {/* Protected Routes */}
                    <Route element={<ProtectedRoute />}>
                      {/* Dashboard */}
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route path="/settings" element={<Settings />} />
                      <Route path="/profile" element={<Profile />} />
                      <Route path="/sequential-numbering" element={<SequentialNumbering />} />

                      {/* Clients */}
                      <Route path="/clients" element={<ClientManagement />} />
                      <Route path="/clients/:id" element={<ClientDetails />} />

                      {/* Products */}
                      <Route path="/products" element={<ProductsManagement />} />

                      {/* Inventory */}
                      <Route path="/inventory" element={<InventoryManagement />} />
                      <Route path="/inventory/items/:id" element={<InventoryItemDetails />} />
                      <Route path="/inventory/warehouses" element={<WarehouseManagement />} />
                      <Route path="/inventory/movements" element={<StockMovements />} />
                      <Route path="/inventory/transfers" element={<InventoryTransfers />} />
                      <Route path="/inventory/reorder-alerts" element={<ReorderAlertsDashboard />} />

                      {/* Quotes */}
                      <Route path="/quotes" element={<Quotes />} />
                      <Route path="/quotes/new" element={<NewQuote />} />
                      <Route path="/quotes/:id" element={<QuoteDetails />} />
                      <Route path="/quotes/:id/edit" element={<NewQuote />} />

                      {/* Invoices */}
                      <Route path="/invoices" element={<Invoices />} />
                      <Route path="/invoices/new" element={<NewInvoice />} />
                      <Route path="/invoices/:id" element={<InvoiceDetails />} />
                      <Route path="/invoices/:id/edit" element={<NewInvoice />} />

                      {/* Admin Routes */}
                      <Route element={<RoleBasedRoute allowedRoles={['superadmin']} />}>
                        <Route path="/admin/users" element={<UserManagement />} />
                      </Route>

                      {/* Enterprise Admin Routes */}
                      <Route element={<RoleBasedRoute allowedRoles={['admin']} />}>
                        <Route path="/admin/enterprise-users" element={<EnterpriseUserManagement />} />
                      </Route>

                      {/* Super Admin Routes */}
                      <Route element={<RoleBasedRoute allowedRoles={['superadmin']} />}>
                        <Route path="/admin/enterprises" element={<EnterpriseManagement />} />
                        <Route path="/admin/enterprises/:enterpriseId/users" element={<EnterpriseUsers />} />
                      </Route>
                    </Route>

                    {/* Redirect root to dashboard or login */}
                    <Route path="/" element={<Navigate to="/dashboard" replace />} />
                    <Route path="*" element={<Navigate to="/dashboard" replace />} />
                  </Routes>
                </ErrorBoundary>
              </InvoiceProvider>
            </QuoteProvider>
          </ClientProvider>
        </NumberingProvider>
        </SuperAdminProvider>
      </EnterpriseProvider>
    </AppInitializer>
  );
};

function App() {
  // Clean up on unmount
  useEffect(() => {
    return () => {
      syncService.cleanup();
    };
  }, []);

  // Handle errors at the application level
  const handleAppError = (error: Error, errorInfo: React.ErrorInfo) => {
    console.error('Application error:', error, errorInfo);
    // Here you could send the error to a monitoring service like Sentry
  };

  // State to track if the app is initially loading
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  
  // Effect to simulate initial loading
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsInitialLoading(false);
    }, 1000);
    
    return () => clearTimeout(timer);
  }, []);
  
  // Show loading screen during initial load
  if (isInitialLoading) {
    return <AppLoading />;
  }

  return (
    <ErrorBoundary onError={handleAppError}>
      <TooltipProvider>
        <TranslationProvider>
          <Router
            future={{
              v7_startTransition: true,
              v7_relativeSplatPath: true
            }}
          >
            <AuthProvider>
              <AppWithAuth />
            </AuthProvider>
          </Router>
          <Toaster position="top-right" closeButton />
          <MockToggle />
        </TranslationProvider>
      </TooltipProvider>
    </ErrorBoundary>
  );
}

export default App;
