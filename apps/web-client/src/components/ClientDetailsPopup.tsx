import React from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  Mail,
  Phone,
  MapPin,
  Building,
  Calendar,
  User,
  FileText,
  Hash,
  Globe,
  CreditCard,
  Edit,
  X
} from 'lucide-react';

import { Client } from '@/shared/types/client';
import { useTranslation } from '@/context/TranslationContext';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

interface ClientDetailsPopupProps {
  client: Client | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit?: (client: Client) => void;
}

const ClientDetailsPopup: React.FC<ClientDetailsPopupProps> = ({
  client,
  isOpen,
  onClose,
  onEdit
}) => {
  const { t, language } = useTranslation();

  if (!client) return null;

  const getLocale = () => {
    switch (language) {
      case 'fr':
        return fr;
      default:
        return undefined;
    }
  };

  const formatDate = (dateString: string | Date) => {
    try {
      return format(new Date(dateString), 'dd MMMM yyyy', { locale: getLocale() });
    } catch {
      return dateString.toString();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl w-[95vw] max-h-[95vh] overflow-y-auto [&>button]:hidden">
        <DialogHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <User className="h-6 w-6" />
            {client.name}
          </DialogTitle>
          <div className="flex gap-2">
            {onEdit && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onEdit(client)}
                className="flex items-center gap-2"
              >
                <Edit className="h-4 w-4" />
                {t('common.edit')}
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Client Status and Identifiers */}
          <div className="flex flex-wrap gap-2 items-center">
            <Badge variant="secondary" className="flex items-center gap-1">
              <User className="h-3 w-3" />
              {t('clients.client')}
            </Badge>
            {client.ice && (
              <Badge variant="outline" className="font-mono">
                ICE: {client.ice}
              </Badge>
            )}
            {client.rc && (
              <Badge variant="outline" className="font-mono">
                RC: {client.rc}
              </Badge>
            )}
          </div>

          {/* Main Information Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Building className="h-5 w-5" />
                  {t('clients.basicInfo')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">
                      {t('clients.name')}
                    </label>
                    <p className="text-lg font-semibold mt-1">{client.name}</p>
                  </div>
                  
                  {client.ice && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">
                        {t('clients.ice')}
                      </label>
                      <p className="font-mono text-sm bg-muted px-3 py-2 rounded-md mt-1">
                        {client.ice}
                      </p>
                    </div>
                  )}
                  
                  {client.rc && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">
                        {t('clients.rc')}
                      </label>
                      <p className="font-mono text-sm bg-muted px-3 py-2 rounded-md mt-1">
                        {client.rc}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Contact Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Mail className="h-5 w-5" />
                  {t('clients.contactInfo')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {client.email && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        {t('clients.email')}
                      </label>
                      <a 
                        href={`mailto:${client.email}`}
                        className="text-primary hover:text-primary/80 underline block mt-1"
                      >
                        {client.email}
                      </a>
                    </div>
                  )}
                  
                  {client.phone && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {t('clients.phone')}
                      </label>
                      <a 
                        href={`tel:${client.phone}`}
                        className="text-primary hover:text-primary/80 underline block mt-1"
                      >
                        {client.phone}
                      </a>
                    </div>
                  )}
                  
                  {client.address && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {t('clients.address')}
                      </label>
                      <p className="text-sm whitespace-pre-line mt-1">{client.address}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Location Information */}
          {(client.city || client.postalCode || client.country) && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Globe className="h-5 w-5" />
                  {t('clients.locationInfo')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {client.city && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">
                        {t('clients.city')}
                      </label>
                      <p className="mt-1">{client.city}</p>
                    </div>
                  )}
                  
                  {client.postalCode && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">
                        {t('clients.postalCode')}
                      </label>
                      <p className="mt-1 font-mono">{client.postalCode}</p>
                    </div>
                  )}
                  
                  {client.country && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">
                        {t('clients.country')}
                      </label>
                      <p className="mt-1">{client.country}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* System Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Calendar className="h-5 w-5" />
                {t('clients.systemInfo')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('clients.clientId')}
                  </label>
                  <p className="font-mono text-xs bg-muted px-3 py-2 rounded-md mt-1">
                    {client.id}
                  </p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('clients.createdAt')}
                  </label>
                  <p className="mt-1 flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {formatDate(client.createdAt)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ClientDetailsPopup;
