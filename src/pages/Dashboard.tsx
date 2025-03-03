
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileText, 
  Receipt, 
  Users, 
  Hash,
  BarChart4
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useClient } from '@/context/ClientContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import DashboardLayout from '@/components/DashboardLayout';

const DashboardCard = ({ 
  title, 
  icon, 
  description, 
  count, 
  onClick 
}: { 
  title: string;
  icon: React.ReactNode;
  description: string;
  count: number;
  onClick: () => void;
}) => (
  <Card className="hover:shadow-md transition-shadow">
    <CardHeader className="flex flex-row items-center justify-between pb-2">
      <CardTitle className="text-lg font-medium">{title}</CardTitle>
      <div className="p-2 bg-primary/10 rounded-full">
        {icon}
      </div>
    </CardHeader>
    <CardContent>
      <div className="text-3xl font-bold">{count}</div>
      <p className="text-xs text-muted-foreground mt-1">{description}</p>
    </CardContent>
    <CardFooter>
      <Button 
        variant="ghost" 
        className="w-full justify-center"
        onClick={onClick}
      >
        Gérer
      </Button>
    </CardFooter>
  </Card>
);

const Dashboard = () => {
  const { user } = useAuth();
  const { clients } = useClient();
  const navigate = useNavigate();

  if (!user) {
    return null; // DashboardLayout will handle redirect
  }

  // Dashboard data including clients count
  const dashboardData = {
    quotes: 12,
    invoices: 8,
    clients: clients.length,
    numbering: 2,
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Tableau de Bord</h1>
          <p className="text-muted-foreground">Bienvenue, {user.name}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <DashboardCard
            title="Devis"
            icon={<FileText className="h-5 w-5 text-primary" />}
            description="Devis en cours"
            count={dashboardData.quotes}
            onClick={() => navigate('/quotes')}
          />
          
          <DashboardCard
            title="Factures"
            icon={<Receipt className="h-5 w-5 text-primary" />}
            description="Factures émises"
            count={dashboardData.invoices}
            onClick={() => navigate('/invoices')}
          />
          
          <DashboardCard
            title="Clients"
            icon={<Users className="h-5 w-5 text-primary" />}
            description="Clients actifs"
            count={dashboardData.clients}
            onClick={() => navigate('/clients')}
          />
          
          <DashboardCard
            title="Numérotation"
            icon={<Hash className="h-5 w-5 text-primary" />}
            description="Formats configurés"
            count={dashboardData.numbering}
            onClick={() => navigate('/sequential-numbering')}
          />
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Activité Récente</CardTitle>
              <CardDescription>Vos dernières actions dans le système</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                  <p className="text-sm">Devis #2024-DVS-00012 créé</p>
                  <span className="ml-auto text-xs text-muted-foreground">Aujourd'hui</span>
                </div>
                <div className="flex items-center">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                  <p className="text-sm">Facture #2024-FACT-00008 émise</p>
                  <span className="ml-auto text-xs text-muted-foreground">Hier</span>
                </div>
                <div className="flex items-center">
                  <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
                  <p className="text-sm">Nouveau client ajouté</p>
                  <span className="ml-auto text-xs text-muted-foreground">Il y a 2 jours</span>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Aperçu Financier</CardTitle>
              <CardDescription>Résumé de vos finances</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[200px] flex items-center justify-center">
                <div className="flex flex-col items-center text-center">
                  <BarChart4 className="h-16 w-16 text-muted-foreground/50" />
                  <p className="mt-2 text-sm text-muted-foreground">
                    Les statistiques financières seront disponibles lorsque vous aurez généré des factures.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
