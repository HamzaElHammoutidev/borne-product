
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { LogOut } from 'lucide-react';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Redirect to login if not authenticated
  React.useEffect(() => {
    if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto py-4 px-4 sm:px-6 flex justify-between items-center">
          <h1 className="text-xl font-medium">Business Manager</h1>
          <Button variant="ghost" size="sm" onClick={logout}>
            <LogOut className="h-4 w-4 mr-2" />
            Déconnexion
          </Button>
        </div>
      </header>
      
      <main className="container mx-auto py-8 px-4 sm:px-6">
        <div className="glass-card p-8 animate-fade-in">
          <h2 className="text-2xl font-semibold mb-6">Tableau de bord</h2>
          <p className="text-muted-foreground">
            Bienvenue sur votre espace de gestion d'entreprise. Cette interface sera enrichie
            lors des prochaines étapes avec les fonctionnalités de gestion des devis, factures et clients.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <div className="bg-white shadow-soft rounded-lg p-6 border border-border">
              <h3 className="font-medium mb-2">Devis</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Gérez vos devis clients et suivez leur statut
              </p>
              <Button variant="outline" className="w-full" disabled>
                À venir
              </Button>
            </div>
            
            <div className="bg-white shadow-soft rounded-lg p-6 border border-border">
              <h3 className="font-medium mb-2">Factures</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Créez et suivez vos factures client
              </p>
              <Button variant="outline" className="w-full" disabled>
                À venir
              </Button>
            </div>
            
            <div className="bg-white shadow-soft rounded-lg p-6 border border-border">
              <h3 className="font-medium mb-2">Clients</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Gérez votre base clients
              </p>
              <Button variant="outline" className="w-full" disabled>
                À venir
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
