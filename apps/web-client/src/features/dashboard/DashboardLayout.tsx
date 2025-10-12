import React, { ReactNode, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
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
  UserCog,
  Building,
  Package
} from 'lucide-react';
import { useAuth } from '@/context/AuthProvider';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import RoleBasedAccess from '@/components/RoleBasedAccess';
import { cn } from '@/lib/utils';
import LanguageSelector from '@/components/LanguageSelector';
import { useTranslation } from '@/context/TranslationContext';

interface SidebarItemProps {
  icon: ReactNode;
  label: string;
  href: string;
  active?: boolean;
  onClick?: () => void;
}

const SidebarItem: React.FC<SidebarItemProps> = ({ 
  icon, 
  label, 
  href, 
  active = false,
  onClick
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
  const { t } = useTranslation();

  // If not authenticated, redirect to login
  if (!user) {
    navigate('/login');
    return null;
  }

  const closeMobileMenu = () => setMobileOpen(false);

  const sidebarContent = (
    <>
      <div className="p-4">
        <h1 className="text-xl font-bold">Boune</h1>
        <p className="text-sm text-muted-foreground">{t('common.dashboard')}</p>
      </div>
      <Separator />
      <div className="flex-1 overflow-auto py-4 px-3 space-y-1">
        <SidebarItem 
          icon={<LayoutDashboard className="h-4 w-4" />} 
          label={t('common.dashboard')} 
          href="/dashboard" 
          active={path === '/dashboard'} 
          onClick={closeMobileMenu}
        />
        <SidebarItem 
          icon={<FileText className="h-4 w-4" />} 
          label={t('common.quotes')} 
          href="/quotes" 
          active={path.startsWith('/quotes')} 
          onClick={closeMobileMenu}
        />
        <SidebarItem 
          icon={<Receipt className="h-4 w-4" />} 
          label={t('common.invoices')} 
          href="/invoices" 
          active={path.startsWith('/invoices')} 
          onClick={closeMobileMenu}
        />
        <SidebarItem 
          icon={<Users className="h-4 w-4" />} 
          label={t('common.clients')} 
          href="/clients" 
          active={path === '/clients'} 
          onClick={closeMobileMenu}
        />
        <SidebarItem 
          icon={<Package className="h-4 w-4" />} 
          label={t('common.products')} 
          href="/products" 
          active={path === '/products'} 
          onClick={closeMobileMenu}
        />
        <SidebarItem 
          icon={<Package className="h-4 w-4" />} 
          label="Inventory" 
          href="/inventory" 
          active={path.startsWith('/inventory')} 
          onClick={closeMobileMenu}
        />
        <SidebarItem 
          icon={<Hash className="h-4 w-4" />} 
          label={t('common.numbering')} 
          href="/sequential-numbering" 
          active={path === '/sequential-numbering'} 
          onClick={closeMobileMenu}
        />
        
        <SidebarItem 
          icon={<Settings className="h-4 w-4" />} 
          label={t('common.settings')} 
          href="/settings" 
          active={path === '/settings'} 
          onClick={closeMobileMenu}
        />
        {/* Admin Navigation - Only visible to admins and superadmins */}
        <RoleBasedAccess allowedRoles={['admin', 'superadmin']}>
          <h2 className="mb-2 px-4 text-lg font-semibold tracking-tight">
            {t('common.administration')}
          </h2>
          <div className="space-y-1">
            <RoleBasedAccess allowedRoles={['admin']}>
              <Link
                to="/admin/enterprise-users"
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-gray-500 transition-all hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-50",
                  path === "/admin/enterprise-users" ? "bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-50" : ""
                )}
              >
                <Users className="h-4 w-4" />
                <span>{t('common.enterpriseUsers')}</span>
              </Link>
            </RoleBasedAccess>
            
            <RoleBasedAccess allowedRoles={['superadmin']}>
              <Link
                to="/admin/enterprises"
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-gray-500 transition-all hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-50",
                  path === "/admin/enterprises" ? "bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-50" : ""
                )}
              >
                <Building className="h-4 w-4" />
                <span>{t('common.enterprises')}</span>
              </Link>
            </RoleBasedAccess>
            
            <RoleBasedAccess allowedRoles={['superadmin']}>
              <Link
                to="/admin/users"
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-gray-500 transition-all hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-50",
                  path === "/admin/users" ? "bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-50" : ""
                )}
              >
                <UserCog className="h-4 w-4" />
                <span>{t('common.userManagement')}</span>
              </Link>
            </RoleBasedAccess>
          </div>
        </RoleBasedAccess>
      </div>
      <div className="p-4 flex flex-col gap-2">
        
        <Button 
          variant="outline" 
          className="w-full justify-start text-muted-foreground"
          onClick={() => {
            logout();
            closeMobileMenu();
          }}
        >
          <LogOut className="h-4 w-4 mr-2" />
          {t('auth.logout')}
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
            <h1 className="text-lg font-bold">Boune</h1>
            <div className="flex items-center gap-2">
              <LanguageSelector />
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
