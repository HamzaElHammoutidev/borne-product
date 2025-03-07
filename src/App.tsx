
import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import './App.css';

// Pages
import Index from './pages/Index';
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import ForgotPassword from './pages/Auth/ForgotPassword';
import ResetPassword from './pages/Auth/ResetPassword';
import Dashboard from './pages/Dashboard';
import Quotes from './pages/Quotes';
import NewQuote from './pages/NewQuote';
import EditQuote from './pages/EditQuote';
import QuoteDetails from './pages/QuoteDetails';
import Invoices from './pages/Invoices';
import NewInvoice from './pages/NewInvoice';
import EditInvoice from './pages/EditInvoice';
import InvoiceDetails from './pages/InvoiceDetails';
import ClientManagement from './pages/ClientManagement';
import SequentialNumbering from './pages/SequentialNumbering';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';
import UserManagement from './pages/UserManagement';

// Context Providers
import { AuthProvider } from './context/AuthContext';
import { ClientProvider } from './context/ClientContext';
import { QuoteProvider } from './context/QuoteContext';
import { InvoiceProvider } from './context/InvoiceContext';
import { NumberingProvider } from './context/NumberingContext';
import userService from './services/userService';

// Set up QueryClient
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

// Initialize superadmin for dev environment
const initSuperAdmin = async () => {
  try {
    await userService.ensureSuperAdmin(
      'superadmin@example.com',
      'SuperAdmin123!',
      'Super Admin'
    );
  } catch (error) {
    console.error('Error initializing superadmin:', error);
  }
};

const App = () => {
  useEffect(() => {
    // Only attempt to create superadmin in development
    if (import.meta.env.DEV || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      initSuperAdmin();
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <AuthProvider>
          <NumberingProvider>
            <ClientProvider>
              <QuoteProvider>
                <InvoiceProvider>
                  <Routes>
                    <Route path="/" element={<Index />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/reset-password/:token" element={<ResetPassword />} />
                    
                    <Route path="/dashboard" element={<Dashboard />} />
                    
                    <Route path="/quotes" element={<Quotes />} />
                    <Route path="/quotes/new" element={<NewQuote />} />
                    <Route path="/quotes/:id" element={<QuoteDetails />} />
                    <Route path="/quotes/:id/edit" element={<EditQuote />} />
                    
                    <Route path="/invoices" element={<Invoices />} />
                    <Route path="/invoices/new" element={<NewInvoice />} />
                    <Route path="/invoices/:id" element={<InvoiceDetails />} />
                    <Route path="/invoices/:id/edit" element={<EditInvoice />} />
                    
                    <Route path="/clients" element={<ClientManagement />} />
                    <Route path="/sequential-numbering" element={<SequentialNumbering />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="/users" element={<UserManagement />} />
                    
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                  <Toaster position="top-right" />
                </InvoiceProvider>
              </QuoteProvider>
            </ClientProvider>
          </NumberingProvider>
        </AuthProvider>
      </Router>
    </QueryClientProvider>
  );
};

export default App;
