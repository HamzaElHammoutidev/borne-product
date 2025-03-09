
import React, { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FileText, 
  Receipt, 
  Users, 
  Settings, 
  LogOut,
  Hash
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

interface SidebarItemProps {
  icon: ReactNode;
  label: string;
  href: string;
  active?: boolean;
}

const SidebarItem: React.FC<SidebarItemProps> = ({ 
  icon, 
  label, 
  href, 
  active = false 
}) => {
  const navigate = useNavigate();
  
  return (
    <Button
      variant={active ? "secondary" : "ghost"}
      className={`w-full justify-start ${active ? 'bg-secondary' : ''}`}
      onClick={() => navigate(href)}
    >
      {icon}
      <span className="ml-2">{label}</span>
    </Button>
  );
};

interface DashboardLayoutProps {
  children: ReactNode;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const path = window.location.pathname;

  // If not authenticated, redirect to login
  if (!user) {
    navigate('/login');
    return null;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <div className="hidden md:flex w-64 flex-col bg-card border-r">
        <div className="p-4">
          <h1 className="text-xl font-bold">Business Manager</h1>
          <p className="text-sm text-muted-foreground">Gestion d'entreprise</p>
        </div>
        <Separator />
        <div className="flex-1 overflow-auto py-4 px-3 space-y-1">
          <SidebarItem 
            icon={<LayoutDashboard className="h-4 w-4" />} 
            label="Tableau de bord" 
            href="/dashboard" 
            active={path === '/dashboard'} 
          />
          <SidebarItem 
            icon={<FileText className="h-4 w-4" />} 
            label="Devis" 
            href="/quotes" 
            active={path.startsWith('/quotes')} 
          />
          <SidebarItem 
            icon={<Receipt className="h-4 w-4" />} 
            label="Factures" 
            href="/invoices" 
            active={path.startsWith('/invoices')} 
          />
          <SidebarItem 
            icon={<Users className="h-4 w-4" />} 
            label="Clients" 
            href="/clients" 
            active={path === '/clients'} 
          />
          <SidebarItem 
            icon={<Hash className="h-4 w-4" />} 
            label="Numérotation" 
            href="/sequential-numbering" 
            active={path === '/sequential-numbering'} 
          />
          <SidebarItem 
            icon={<Settings className="h-4 w-4" />} 
            label="Paramètres" 
            href="/settings" 
            active={path === '/settings'} 
          />
        </div>
        <div className="p-4">
          <Button 
            variant="outline" 
            className="w-full justify-start text-muted-foreground"
            onClick={() => logout()}
          >
            <LogOut className="h-4 w-4 mr-2" />
            Déconnexion
          </Button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden bg-background">
        {/* Mobile top bar */}
        <div className="md:hidden p-4 border-b bg-card">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-bold">Business Manager</h1>
            <Button variant="outline" size="icon" onClick={() => {/* Toggle mobile menu */}}>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
              </svg>
            </Button>
          </div>
        </div>
        
        {/* Content area */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
