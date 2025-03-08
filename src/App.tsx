import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { EnterpriseProvider } from './context/EnterpriseContext';
import { ClientProvider } from './context/ClientContext';
import { QuoteProvider } from './context/QuoteContext';
import { InvoiceProvider } from './context/InvoiceContext';
import { NumberingProvider } from './context/NumberingContext';
import { TranslationProvider } from './context/TranslationContext';
import ProtectedRoute from './components/ProtectedRoute';
import RoleBasedRoute from './components/RoleBasedRoute';
import userDataService from './services/userDataService';

// Auth Pages
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import ForgotPassword from './pages/Auth/ForgotPassword';
import ResetPassword from './pages/Auth/ResetPassword';
import BusinessRegistration from './pages/Auth/BusinessRegistration';

// Dashboard Pages
import Dashboard from './pages/Dashboard';
import Settings from './pages/Settings';
import Profile from './pages/Settings';
import SequentialNumbering from './pages/SequentialNumbering';

// Client Pages
import ClientManagement from './pages/ClientManagement';
import ClientDetails from './pages/ClientDetails';

// Quote Pages
import Quotes from './pages/Quotes';
import QuoteDetails from './pages/QuoteDetails';
import NewQuote from './pages/NewQuote';

// Invoice Pages
import Invoices from './pages/Invoices';
import InvoiceDetails from './pages/InvoiceDetails';
import NewInvoice from './pages/NewInvoice';

// Admin Pages
import UserManagement from './pages/Admin/UserManagement';
import EnterpriseUserManagement from './pages/Admin/EnterpriseUserManagement';
import EnterpriseManagement from './pages/Admin/EnterpriseManagement';
import EnterpriseUsers from './pages/Admin/EnterpriseUsers';

// Initialize the user data service before rendering the app
console.log("App: Initializing userDataService...");
userDataService.initialize();
console.log("App: userDataService initialized");

function App() {
  return (
    <Router>
      <TranslationProvider>
        <AuthProvider>
          <EnterpriseProvider>
            <NumberingProvider>
              <ClientProvider>
                <QuoteProvider>
                  <InvoiceProvider>
                    <Routes>
                      {/* Auth Routes */}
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
                  </InvoiceProvider>
                </QuoteProvider>
              </ClientProvider>
            </NumberingProvider>
          </EnterpriseProvider>
        </AuthProvider>
      </TranslationProvider>
    </Router>
  );
}

export default App;
