import React, { useState } from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { PlusCircle, Edit, Trash2 } from 'lucide-react';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Client, useClient } from '@/context/ClientContext';
import ClientForm from '@/components/ClientForm';
import { DataTable, Column, Action } from '@/components/ui/data-table';
import { toast } from 'sonner';

const ClientManagement = () => {
  const { clients, isLoading, deleteClient } = useClient();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);

  const handleEditClient = (client: Client) => {
    setSelectedClient(client);
    setIsFormOpen(true);
  };

  const handleDeleteClient = async (client: Client) => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer le client "${client.name}" ?`)) {
      try {
        await deleteClient(client.id);
        toast.success('Client supprimé avec succès');
      } catch (error) {
        console.error('Error deleting client:', error);
        toast.error('Erreur lors de la suppression du client');
      }
    }
  };

  const handleCloseForm = () => {
    setSelectedClient(null);
    setIsFormOpen(false);
  };

  // Define columns for the DataTable
  const columns: Column<Client>[] = [
    {
      header: 'Nom',
      accessorKey: 'name',
      sortable: true,
    },
    {
      header: 'Date de création',
      accessorKey: 'createdAt',
      cell: (row) => format(new Date(row.createdAt), 'dd MMMM yyyy', { locale: fr }),
      sortable: true,
    },
    {
      header: 'ICE',
      accessorKey: 'ice',
      cell: (row) => row.ice || '-',
      sortable: true,
    },
    {
      header: 'RC',
      accessorKey: 'rc',
      cell: (row) => row.rc || '-',
    },
    {
      header: 'Adresse',
      accessorKey: 'address',
      cell: (row) => (
        <div className="max-w-[200px] truncate">
          {row.address || '-'}
        </div>
      ),
    },
    {
      header: 'Email',
      accessorKey: 'email',
      cell: (row) => row.email || '-',
    },
  ];

  // Define actions for the DataTable
  const actions: Action<Client>[] = [
    {
      label: 'Modifier',
      onClick: handleEditClient,
      icon: <Edit className="h-4 w-4" />,
    },
    {
      label: 'Supprimer',
      onClick: handleDeleteClient,
      icon: <Trash2 className="h-4 w-4" />,
    },
  ];

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Gestion des Clients</h1>
          <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => setSelectedClient(null)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Nouveau Client
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>
                  {selectedClient ? 'Modifier le Client' : 'Ajouter un Client'}
                </DialogTitle>
              </DialogHeader>
              <ClientForm client={selectedClient} onClose={handleCloseForm} />
            </DialogContent>
          </Dialog>
        </div>

        <div className="bg-card rounded-lg shadow-sm p-4">
          <DataTable
            data={clients}
            columns={columns}
            actions={actions}
            isLoading={isLoading}
            searchable={true}
            searchPlaceholder="Rechercher par nom, ICE, ou email..."
            pagination={true}
            pageSize={10}
            keyExtractor={(row) => row.id}
          />
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ClientManagement;
