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
import { Client, useClients } from '@/context/ClientProvider';
import ClientForm from '@/components/ClientForm';
import { DataTable, Column, Action } from '@/components/ui/data-table';
import { toast } from 'sonner';
import { useTranslation } from '@/context/TranslationContext';

const ClientManagement = () => {
  const { clients, isLoading, deleteClient } = useClients();
  const { t, language } = useTranslation();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);

  const handleEditClient = (client: Client) => {
    setSelectedClient(client);
    setIsFormOpen(true);
  };

  const handleDeleteClient = async (client: Client) => {
    if (window.confirm(t('clients.confirmDelete', { name: client.name }))) {
      try {
        await deleteClient(client.id);
        toast.success(t('clients.deleteSuccess'));
      } catch (error) {
        console.error('Error deleting client:', error);
        toast.error(t('clients.deleteError'));
      }
    }
  };

  const handleCloseForm = () => {
    setSelectedClient(null);
    setIsFormOpen(false);
  };

  // Get the appropriate date-fns locale based on the current language
  const getLocale = () => {
    switch (language) {
      case 'fr':
        return fr;
      // Add other locales as needed
      default:
        return undefined;
    }
  };

  // Define columns for the DataTable
  const columns: Column<Client>[] = [
    {
      header: t('clients.name'),
      accessorKey: 'name',
      sortable: true,
    },
    {
      header: t('clients.createdAt'),
      accessorKey: 'createdAt',
      cell: (row) => format(new Date(row.createdAt), 'dd MMMM yyyy', { locale: getLocale() }),
      sortable: true,
    },
    {
      header: t('clients.ice'),
      accessorKey: 'ice',
      cell: (row) => row.ice || '-',
      sortable: true,
    },
    {
      header: t('clients.rc'),
      accessorKey: 'rc',
      cell: (row) => row.rc || '-',
    },
    {
      header: t('clients.address'),
      accessorKey: 'address',
      cell: (row) => (
        <div className="max-w-[200px] truncate">
          {row.address || '-'}
        </div>
      ),
    },
    {
      header: t('clients.email'),
      accessorKey: 'email',
      cell: (row) => row.email || '-',
    },
  ];

  // Define actions for the DataTable
  const actions: Action<Client>[] = [
    {
      label: t('common.edit'),
      onClick: handleEditClient,
      icon: <Edit className="h-4 w-4" />,
    },
    {
      label: t('common.delete'),
      onClick: handleDeleteClient,
      icon: <Trash2 className="h-4 w-4" />,
    },
  ];

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">{t('common.clients')}</h1>
          <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => setSelectedClient(null)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                {t('clients.newClient')}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>
                  {selectedClient ? t('clients.editClient') : t('clients.newClient')}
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
            searchPlaceholder={t('clients.searchPlaceholder')}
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
