import React from 'react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { LayoutDashboard, Building, FileText, Users, Receipt, ClipboardList, Package, Settings, LogOut } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

const items = [
  {
    title: "Tableau de bord",
    href: "/dashboard",
    icon: <LayoutDashboard className="mr-2 h-4 w-4" />,
  },
  {
    title: "Clients",
    href: "/clients",
    icon: <Users className="mr-2 h-4 w-4" />,
  },
  {
    title: "Devis",
    href: "/quotes",
    icon: <ClipboardList className="mr-2 h-4 w-4" />,
  },
  {
    title: "Factures",
    href: "/invoices",
    icon: <Receipt className="mr-2 h-4 w-4" />,
  },
  {
    title: "Produits & Services",
    href: "/products",
    icon: <Package className="mr-2 h-4 w-4" />,
  },
  {
    title: "Numérotation",
    href: "/numbering",
    icon: <FileText className="mr-2 h-4 w-4" />,
  },
  {
    title: "Paramètres",
    href: "/settings",
    icon: <Settings className="mr-2 h-4 w-4" />,
  },
]

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <Sheet>
        <SheetTrigger asChild>
          <button className="md:hidden fixed top-4 left-4 bg-white rounded-full p-2 shadow">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-menu"><line x1="4" x2="20" y1="12" y2="12" /><line x1="4" x2="20" y1="6" y2="6" /><line x1="4" x2="20" y1="18" y2="18" /></svg>
          </button>
        </SheetTrigger>
        <SheetContent className="w-full sm:w-64">
          <SheetHeader className="text-left">
            <SheetTitle>Menu</SheetTitle>
            <SheetDescription>
              Navigation du tableau de bord
            </SheetDescription>
          </SheetHeader>
          <Separator className="my-4" />
          <div className="flex flex-col space-y-2">
            {items.map((item) => (
              <Link key={item.title} to={item.href} className="flex items-center space-x-2 px-4 py-2 rounded-md hover:bg-gray-100">
                {item.icon}
                <span>{item.title}</span>
              </Link>
            ))}
          </div>
          <Separator className="my-4" />
          <button onClick={handleLogout} className="flex items-center space-x-2 px-4 py-2 rounded-md hover:bg-gray-100">
            <LogOut className="mr-2 h-4 w-4" />
            <span>Se déconnecter</span>
          </button>
        </SheetContent>
      </Sheet>

      <div className="hidden md:flex flex-col w-64 fixed top-0 left-0 h-full bg-white border-r shadow-sm">
        <div className="flex items-center justify-center h-16 border-b">
          <span className="font-bold text-lg">Gestionnaire</span>
        </div>
        <div className="flex flex-col space-y-2 p-4">
          {items.map((item) => (
            <Link key={item.title} to={item.href} className="flex items-center space-x-2 px-4 py-2 rounded-md hover:bg-gray-100">
              {item.icon}
              <span>{item.title}</span>
            </Link>
          ))}
        </div>
        <Separator />
        <div className="p-4 mt-auto">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center space-x-2">
                <Avatar>
                  {user?.photoURL ? (
                    <AvatarImage src={user.photoURL} alt={user?.displayName || "Profile"} />
                  ) : (
                    <AvatarFallback>{user?.displayName?.charAt(0)}</AvatarFallback>
                  )}
                </Avatar>
                <span>{user?.displayName}</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleLogout}>
                Se déconnecter
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="md:ml-64 p-4">
        {children}
      </div>
    </div>
  );
};

export default DashboardLayout;
