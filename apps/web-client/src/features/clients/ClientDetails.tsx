import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Edit, 
  Trash2, 
  Mail, 
  Phone, 
  MapPin, 
  Building, 
  Calendar,
  RefreshCw,
  FileText,
  DollarSign,
  User,
  ChevronLeft,
  ChevronRight,
  Building2
} from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Client } from '@/context/ClientProvider';
import { useTranslation } from '@/context/TranslationContext';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ConfirmationDialog } from '@/shared/components/ui/confirmation-dialog';
import ClientForm from '@/components/ClientForm';
import { useClient } from '@/shared/hooks/useClients';
import clientService from '@/shared/services/clientService';
import ContactsList from './ContactsList';

const ClientDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t, language } = useTranslation();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Use the new hook for real-time client data
  const { data: client, isLoading, error, refetch } = useClient(id || '');

  // Get locale for date formatting
  const getLocale = () => {
    switch (language) {
      case 'fr':
        return fr;
      default:
        return undefined;
    }
  };

  const handleEditClient = () => {
    setIsFormOpen(true);
  };

  const handleDeleteClick = () => {
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!client) return;

    setIsDeleting(true);
    try {
      await clientService.deleteClient(client.id);
      toast.success(t('clients.deleteSuccess'));
      setIsDeleteDialogOpen(false);
      navigate('/clients');
    } catch (error) {
      console.error('Error deleting client:', error);
      toast.error(t('clients.deleteError'));
      setIsDeleting(false);
      setIsDeleteDialogOpen(false);
    }
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    refetch(); // Refresh client data after form operations
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center mb-6">
          <Button
            variant="outline"
            className="mr-2"
            onClick={() => navigate('/clients')}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t('common.back')}
          </Button>
          <h1 className="text-3xl font-bold">{t('common.loading')}...</h1>
        </div>
        <div className="flex items-center justify-center p-8">
          <RefreshCw className="h-8 w-8 animate-spin" />
          <span className="ml-2">{t('common.loadingClient')}</span>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !client) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center mb-6">
          <Button
            variant="outline"
            className="mr-2"
            onClick={() => navigate('/clients')}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t('common.back')}
          </Button>
          <h1 className="text-3xl font-bold">{t('common.error')}</h1>
        </div>
        <Alert variant="destructive">
          <AlertDescription>
            {error?.message || t('clients.notFound')}
          </AlertDescription>
        </Alert>
        <div className="mt-4">
          <Button onClick={() => refetch()} variant="outline">
            <RefreshCw className="mr-2 h-4 w-4" />
            {t('common.tryAgain')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Enhanced Header Section */}
      <div className="flex flex-col gap-4">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-muted-foreground" aria-label="Breadcrumb">
          <button
            onClick={() => navigate('/clients')}
            className="hover:text-primary transition-colors"
            aria-label="Go back to clients list"
          >
            {t('common.clients') || 'Clients'}
          </button>
          <ChevronRight className="h-4 w-4" />
          <span className="text-foreground font-medium">{client.name}</span>
        </nav>

        {/* Main Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-start gap-4">
            {/* Avatar Placeholder */}
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg flex-shrink-0">
              {client.name.charAt(0).toUpperCase()}
            </div>
            
            <div className="flex-1">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-3xl font-bold">{client.name}</h1>
                <Badge variant="default" className="bg-green-100 text-green-800 border-green-200 hover:bg-green-100">
                  <span className="inline-block w-2 h-2 bg-green-500 rounded-full mr-1.5 animate-pulse" />
                  Active
                </Badge>
              </div>
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <Badge variant="secondary" className="text-xs">
                  <Building2 className="mr-1 h-3 w-3" />
                  {t('clients.client')}
                </Badge>
                {client.ice && (
                  <Badge variant="outline" className="text-xs font-mono">
                    ICE: {client.ice}
                  </Badge>
                )}
                {client.rc && (
                  <Badge variant="outline" className="text-xs font-mono">
                    RC: {client.rc}
                  </Badge>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => refetch()} disabled={isLoading}>
              <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              {t('common.refresh')}
            </Button>
            <Button variant="outline" onClick={handleEditClient}>
              <Edit className="mr-2 h-4 w-4" />
              {t('common.edit')}
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDeleteClick}
              disabled={isDeleting}
            >
              <Trash2 className={`mr-2 h-4 w-4 ${isDeleting ? 'animate-spin' : ''}`} />
              {isDeleting ? t('common.deleting') : t('common.delete')}
            </Button>
          </div>
        </div>
      </div>

      {/* Client Information Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building className="h-5 w-5" />
                {t('clients.basicInfo')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-gray-500">{t('clients.name')}</label>
                  <p className="text-lg font-semibold">{client.name}</p>
                </div>
                
                {client.ice && (
                  <div>
                    <label className="text-sm font-medium text-gray-500">{t('clients.ice')}</label>
                    <p className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">{client.ice}</p>
                  </div>
                )}
                
                {client.rc && (
                  <div>
                    <label className="text-sm font-medium text-gray-500">{t('clients.rc')}</label>
                    <p className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">{client.rc}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                {t('clients.contactInfo')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                {client.email && (
                  <div>
                    <label className="text-sm font-medium text-gray-500 flex items-center gap-1">
                      <Mail className="h-3 w-3" />
                      {t('clients.email')}
                    </label>
                    <a 
                      href={`mailto:${client.email}`}
                      className="text-blue-600 hover:text-blue-800 underline"
                    >
                      {client.email}
                    </a>
                  </div>
                )}
                
                {client.phone && (
                  <div>
                    <label className="text-sm font-medium text-gray-500 flex items-center gap-1">
                      <Phone className="h-3 w-3" />
                      {t('clients.phone')}
                    </label>
                    <a 
                      href={`tel:${client.phone}`}
                      className="text-blue-600 hover:text-blue-800 underline"
                    >
                      {client.phone}
                    </a>
                  </div>
                )}
                
                {client.address && (
                  <div>
                    <label className="text-sm font-medium text-gray-500 flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {t('clients.address')}
                    </label>
                    <p className="text-sm whitespace-pre-line">{client.address}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* System Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                {t('clients.systemInfo')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-gray-500">{t('clients.clientId')}</label>
                  <p className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">{client.id}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-gray-500">{t('clients.createdAt')}</label>
                  <p className="text-sm">
                    {format(new Date(client.createdAt), 'PPP', { locale: getLocale() })}
                  </p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-gray-500">{t('clients.updatedAt')}</label>
                  <p className="text-sm">
                    {format(new Date(client.updatedAt || client.createdAt), 'PPP', { locale: getLocale() })}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
      </div>

      {/* Contacts Section (NEW - Phase 2) */}
      <ContactsList clientId={client.id} clientName={client.name} />

      {/* Related Information */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                {t('clients.relatedDocuments')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-gray-500">
                <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>{t('clients.noDocumentsYet')}</p>
                <p className="text-sm">{t('clients.documentsComingSoon')}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                {t('clients.financialSummary')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-gray-500">
                <DollarSign className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>{t('clients.noFinancialData')}</p>
                <p className="text-sm">{t('clients.financialDataComingSoon')}</p>
              </div>
            </CardContent>
          </Card>
      </div>

      {/* Edit Dialog */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>{t('clients.editClient')}</DialogTitle>
            </DialogHeader>
            <ClientForm 
              client={client} 
              onClose={handleCloseForm}
            />
          </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
          open={isDeleteDialogOpen}
          onOpenChange={setIsDeleteDialogOpen}
          onConfirm={handleDeleteConfirm}
          title={t('clients.confirmDelete')}
          description={`${t('clients.confirmDeleteMessage')} "${client.name}"? ${t('clients.confirmDeleteWarning')}`}
          confirmText={t('common.delete')}
          cancelText={t('common.cancel')}
          variant="destructive"
          isLoading={isDeleting}
        />
    </div>
  );
};

export default ClientDetails; 