import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, Trash2 } from 'lucide-react';
import { Client } from '@bizsecure/shared';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useClients } from '@/context/ClientProvider';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import ClientForm from '@/components/ClientForm';

const ClientDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getClient, deleteClient } = useClients();
  const [client, setClient] = useState<Client | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  useEffect(() => {
    if (id) {
      const clientData = getClient(id);
      if (clientData) {
        setClient(clientData);
      } else {
        toast('Erreur', {
          description: 'Client non trouvé',
        });
        navigate('/clients');
      }
    }
  }, [id, getClient, navigate]);

  const handleEditClient = () => {
    setIsFormOpen(true);
  };

  const handleDeleteClient = async () => {
    if (!client) return;

    if (window.confirm(`Êtes-vous sûr de vouloir supprimer le client "${client.name}" ?`)) {
      try {
        await deleteClient(client.id);
        toast('Succès', {
          description: 'Client supprimé avec succès',
        });
        navigate('/clients');
      } catch (error) {
        console.error('Error deleting client:', error);
        toast('Erreur', {
          description: 'Erreur lors de la suppression du client',
        });
      }
    }
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
  };

  if (!client) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="flex items-center mb-6">
            <Button
              variant="outline"
              className="mr-2"
              onClick={() => navigate('/clients')}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Retour
            </Button>
            <h1 className="text-3xl font-bold">Chargement du client...</h1>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => navigate('/clients')}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <h1 className="text-3xl font-bold">{client.name}</h1>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleEditClient}>
              <Edit className="mr-2 h-4 w-4" />
              Modifier
            </Button>
            <Button variant="outline" onClick={handleDeleteClient}>
              <Trash2 className="mr-2 h-4 w-4" />
              Supprimer
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Informations générales</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {client.ice && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">ICE:</span>
                    <span className="font-medium">{client.ice}</span>
                  </div>
                )}
                {client.rc && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">RC:</span>
                    <span className="font-medium">{client.rc}</span>
                  </div>
                )}
                {client.address && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Adresse:</span>
                    <span className="font-medium">{client.address}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Contact</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {client.email && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Email:</span>
                    <span className="font-medium">{client.email}</span>
                  </div>
                )}
                {client.phone && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Téléphone:</span>
                    <span className="font-medium">{client.phone}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Modifier le Client</DialogTitle>
            </DialogHeader>
            <ClientForm client={client} onClose={handleCloseForm} />
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default ClientDetails; 