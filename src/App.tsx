import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { NumberingProvider } from "./context/NumberingContext";
import { ClientProvider } from "./context/ClientContext";
import { QuoteProvider } from "./context/QuoteContext";
import { InvoiceProvider } from "./context/InvoiceContext";
import { useEffect } from "react";
import userService from "./services/userService";
import { toast } from "sonner";

// Pages
import Index from "./pages/Index";
import Login from "./pages/Auth/Login";
import Register from "./pages/Auth/Register";
import ForgotPassword from "./pages/Auth/ForgotPassword";
import ResetPassword from "./pages/Auth/ResetPassword";
import Dashboard from "./pages/Dashboard";
import SequentialNumbering from "./pages/SequentialNumbering";
import ClientManagement from "./pages/ClientManagement";
import Quotes from "./pages/Quotes";
import NewQuote from "./pages/NewQuote";
import EditQuote from "./pages/EditQuote";
import QuoteDetails from "./pages/QuoteDetails";
import Invoices from "./pages/Invoices";
import NewInvoice from "./pages/NewInvoice";
import EditInvoice from "./pages/EditInvoice";
import InvoiceDetails from "./pages/InvoiceDetails";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import UserManagement from "./pages/UserManagement";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

// Setup default superadmin details
const DEFAULT_SUPERADMIN = {
  email: "superadmin@example.com",
  password: "SuperAdmin123!",
  name: "Super Admin"
};

// Component to initialize the superadmin user
const SuperAdminInitializer = () => {
  useEffect(() => {
    const initSuperAdmin = async () => {
      try {
        await userService.ensureSuperAdmin(
          DEFAULT_SUPERADMIN.email,
          DEFAULT_SUPERADMIN.password,
          DEFAULT_SUPERADMIN.name
        );
      } catch (error) {
        console.error("Failed to initialize superadmin:", error);
        // We don't want to show an error toast to users on app startup
        // as this is an initialization function
      }
    };
    
    initSuperAdmin();
  }, []);
  
  return null;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <SuperAdminInitializer />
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
                    <Route path="/sequential-numbering" element={<SequentialNumbering />} />
                    <Route path="/clients" element={<ClientManagement />} />
                    <Route path="/quotes" element={<Quotes />} />
                    <Route path="/quotes/new" element={<NewQuote />} />
                    <Route path="/quotes/:id" element={<QuoteDetails />} />
                    <Route path="/quotes/:id/edit" element={<EditQuote />} />
                    <Route path="/invoices" element={<Invoices />} />
                    <Route path="/invoices/new" element={<NewInvoice />} />
                    <Route path="/invoices/:id" element={<InvoiceDetails />} />
                    <Route path="/invoices/:id/edit" element={<EditInvoice />} />
                    <Route path="/users" element={<UserManagement />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </InvoiceProvider>
              </QuoteProvider>
            </ClientProvider>
          </NumberingProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
