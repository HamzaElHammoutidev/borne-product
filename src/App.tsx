import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import { Auth } from 'aws-amplify';

import Index from '@/pages/Index';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import BusinessRegistration from '@/pages/BusinessRegistration';
import Dashboard from '@/pages/Dashboard';
import ClientManagement from '@/pages/ClientManagement';
import Invoices from '@/pages/Invoices';
import NewInvoice from '@/pages/NewInvoice';
import InvoiceDetails from '@/pages/InvoiceDetails';
import EditInvoice from '@/pages/EditInvoice';
import Quotes from '@/pages/Quotes';
import NewQuote from '@/pages/NewQuote';
import EditQuote from '@/pages/EditQuote';
import SequentialNumbering from '@/pages/SequentialNumbering';
import Settings from '@/pages/Settings';
import NotFound from '@/pages/NotFound';
import QuoteDetails from '@/pages/QuoteDetails';

import { Authenticator } from '@aws-amplify/ui-react';
import { amplifyConfig } from './amplify-config';
import { UserContext } from './context/UserContext';
import { ClientProvider } from './context/ClientContext';
import { InvoiceProvider } from './context/InvoiceContext';
import { QuoteProvider } from './context/QuoteContext';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUser = async () => {
      try {
        const authUser = await Auth.currentAuthenticatedUser();
        setUser(authUser);
      } catch (error) {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkUser();
  }, []);

  const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
    if (loading) {
      return <div>Loading...</div>;
    }

    if (!user) {
      window.location.href = '/login';
      return null;
    }

    return <>{children}</>;
  };

  return (
    <UserContext.Provider value={{ user, setUser }}>
      <ClientProvider>
        <InvoiceProvider>
          <QuoteProvider>
            <Router>
              <Routes>
                <Route path="/" element={<Index />} />
                
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/business-registration" element={<BusinessRegistration />} />
                
                <Route element={<ProtectedRoute />}>
                  <Route path="/dashboard" element={<Dashboard />} />
                  
                  <Route path="/clients" element={<ClientManagement />} />
                  
                  <Route path="/invoices" element={<Invoices />} />
                  <Route path="/invoices/new" element={<NewInvoice />} />
                  <Route path="/invoices/:id" element={<InvoiceDetails />} />
                  <Route path="/invoices/:id/edit" element={<EditInvoice />} />
                  
                  <Route path="/quotes" element={<Quotes />} />
                  <Route path="/quotes/new" element={<NewQuote />} />
                  <Route path="/quotes/:id" element={<QuoteDetails />} />
                  <Route path="/quotes/:id/edit" element={<EditQuote />} />
                  
                  <Route path="/numbering" element={<SequentialNumbering />} />
                  <Route path="/settings" element={<Settings />} />
                </Route>
                
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Router>
          </QuoteProvider>
        </InvoiceProvider>
      </ClientProvider>
    </UserContext.Provider>
  );
}

export default App;
