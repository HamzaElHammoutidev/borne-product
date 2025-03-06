import React, { ReactNode, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FileText, 
  Receipt, 
  Users, 
  Settings, 
  LogOut,
  Hash,
  Menu,
  X,
  Shield
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';

interface SidebarItemProps {
  icon: ReactNode;
  label: string;
  href: string;
  active?: boolean;
  onClick?: () => void;
  badge?: string;
}

const SidebarItem: React.FC<SidebarItemProps> = ({ 
  icon, 
  label, 
  href, 
  active = false,
  onClick,
  badge
}) => {
  const navigate = useNavigate();
  
  return (
    <Button
      variant={active ? "secondary" : "ghost"}
      className={`w-full justify-start ${active ? 'bg-secondary' : ''}`}
      onClick={() => {
        navigate(href);
        if (onClick) onClick();
      }}
    >
      {icon}
      <span className="ml-2">{label}</span>
      {badge && (
        <Badge variant="outline" className="ml-auto">
          {badge}
        </Badge>
      )}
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
  const [mobileOpen, setMobileOpen] = useState(false);

  // If not authenticated, redirect to login
  if (!user) {
    navigate('/login');
    return null;
  }

  const closeMobileMenu = () => setMobileOpen(false);

  // Get user role badge text
  const getRoleBadgeText = () => {
    if (!user?.role) return 'Utilisateur';
    
    switch (user.role) {
      case 'superadmin':
        return 'Super Admin';
      case 'admin':
        return 'Admin';
      case 'user':
      default:
        return 'Utilisateur';
    }
  };

  // Check if user has admin or superadmin role
  const isAdminOrHigher = user?.role === 'admin' || user?.role === 'superadmin';

  const sidebarContent = (
    <>
      <div className="p-4">
        <h1 className="text-xl font-bold">Business Manager</h1>
        <div className="flex justify-between items-center">
          <p className="text-sm text-muted-foreground">Gestion d'entreprise</p>
          {user?.role && (
            <Badge variant="outline" className="ml-2">
              {getRoleBadgeText()}
            </Badge>
          )}
        </div>
      </div>
      <Separator />
      <div className="flex-1 overflow-auto py-4 px-3 space-y-1">
        <SidebarItem 
          icon={<LayoutDashboard className="h-4 w-4" />} 
          label="Tableau de bord" 
          href="/dashboard" 
          active={path === '/dashboard'} 
          onClick={closeMobileMenu}
        />
        <SidebarItem 
          icon={<FileText className="h-4 w-4" />} 
          label="Devis" 
          href="/quotes" 
          active={path.startsWith('/quotes')} 
          onClick={closeMobileMenu}
        />
        <SidebarItem 
          icon={<Receipt className="h-4 w-4" />} 
          label="Factures" 
          href="/invoices" 
          active={path.startsWith('/invoices')} 
          onClick={closeMobileMenu}
        />
        <SidebarItem 
          icon={<Users className="h-4 w-4" />} 
          label="Clients" 
          href="/clients" 
          active={path === '/clients'} 
          onClick={closeMobileMenu}
        />
        <SidebarItem 
          icon={<Hash className="h-4 w-4" />} 
          label="Numérotation" 
          href="/sequential-numbering" 
          active={path === '/sequential-numbering'} 
          onClick={closeMobileMenu}
        />
        
        {/* Admin section - only visible to admin and superadmin */}
        {isAdminOrHigher && (
          <SidebarItem 
            icon={<Shield className="h-4 w-4" />} 
            label="Utilisateurs" 
            href="/users" 
            active={path === '/users'} 
            onClick={closeMobileMenu}
          />
        )}
        
        <SidebarItem 
          icon={<Settings className="h-4 w-4" />} 
          label="Paramètres" 
          href="/settings" 
          active={path === '/settings'} 
          onClick={closeMobileMenu}
        />
      </div>
      <div className="p-4">
        <Button 
          variant="outline" 
          className="w-full justify-start text-muted-foreground"
          onClick={() => {
            logout();
            closeMobileMenu();
          }}
        >
          <LogOut className="h-4 w-4 mr-2" />
          Déconnexion
        </Button>
      </div>
    </>
  );

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex md:w-64 flex-col bg-card border-r">
        {sidebarContent}
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden bg-background">
        {/* Mobile top bar */}
        <div className="md:hidden p-4 border-b bg-card">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-bold">Business Manager</h1>
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon">
                  {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0">
                <div className="flex flex-col h-full">
                  {sidebarContent}
                </div>
              </SheetContent>
            </Sheet>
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
