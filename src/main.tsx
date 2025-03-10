import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from "@/components/ui/theme-provider"
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext.tsx';
import Dashboard from './pages/Dashboard.tsx';
import Clients from './pages/Clients.tsx';
import NewClient from './pages/NewClient.tsx';
import EditClient from './pages/EditClient.tsx';
import Quotes from './pages/Quotes.tsx';
import NewQuote from './pages/NewQuote.tsx';
import EditQuote from './pages/EditQuote.tsx';
import Invoices from './pages/Invoices.tsx';
import NewInvoice from './pages/NewInvoice.tsx';
import EditInvoice from './pages/EditInvoice.tsx';
import Settings from './pages/Settings.tsx';
import Numbering from './pages/Numbering.tsx';
import { ClientProvider } from './context/ClientContext.tsx';
import { QuoteProvider } from './context/QuoteContext.tsx';
import { InvoiceProvider } from './context/InvoiceContext.tsx';
import { NumberingProvider } from './context/NumberingContext.tsx';
import ProductManagement from './pages/ProductManagement';

const queryClient = new QueryClient();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider defaultTheme="light" storageKey="theme">
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ClientProvider>
            <QuoteProvider>
              <InvoiceProvider>
                <ProductProvider>
                  <NumberingProvider>
                    <Router>
                      <Routes>
                        <Route path="/" element={<App />} />
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/clients" element={<Clients />} />
                        <Route path="/clients/new" element={<NewClient />} />
                        <Route path="/clients/:id/edit" element={<EditClient />} />
                        <Route path="/quotes" element={<Quotes />} />
                        <Route path="/quotes/new" element={<NewQuote />} />
                        <Route path="/quotes/:id/edit" element={<EditQuote />} />
                        <Route path="/invoices" element={<Invoices />} />
                        <Route path="/invoices/new" element={<NewInvoice />} />
                        <Route path="/invoices/:id/edit" element={<EditInvoice />} />
                        <Route path="/settings" element={<Settings />} />
                        <Route path="/numbering" element={<Numbering />} />
                        <Route path="/products" element={<ProductManagement />} />
                      </Routes>
                    </Router>
                  </NumberingProvider>
                </ProductProvider>
              </InvoiceProvider>
            </QuoteProvider>
          </ClientProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </React.StrictMode>,
)
