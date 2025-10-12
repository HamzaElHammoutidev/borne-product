import React, { useState, memo } from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  Mail,
  Phone,
  Calendar,
  Copy,
  Check,
  Eye,
  Edit,
  Trash2,
  MoreVertical,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Client } from '@/shared/types/client';
import { toast } from 'sonner';
import { useTranslation } from '@/context/TranslationContext';

interface ClientCardProps {
  client: Client;
  onView: (client: Client) => void;
  onEdit: (client: Client) => void;
  onDelete: (client: Client) => void;
  language?: string;
}

export const ClientCard: React.FC<ClientCardProps> = memo(({
  client,
  onView,
  onEdit,
  onDelete,
  language = 'fr',
}) => {
  const [copiedIce, setCopiedIce] = useState(false);
  const { t } = useTranslation();

  const handleCopyIce = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!client.ice) return;

    try {
      await navigator.clipboard.writeText(client.ice);
      setCopiedIce(true);
      toast.success(t('common.copied') || 'Copied to clipboard');
      
      setTimeout(() => {
        setCopiedIce(false);
      }, 2000);
    } catch (error) {
      toast.error(t('common.copyError') || 'Failed to copy');
    }
  };

  const getLocale = () => {
    return language === 'fr' ? fr : undefined;
  };

  return (
    <Card className="hover:shadow-md transition-shadow duration-200 border-gray-200">
      <CardContent className="p-4 space-y-3">
        {/* Header with name and menu */}
        <div className="flex items-start justify-between">
          <button
            onClick={() => onView(client)}
            className="text-lg font-semibold text-primary hover:underline text-left flex-1"
          >
            {client.name}
          </button>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 -mr-2"
                onClick={(e) => e.stopPropagation()}
              >
                <MoreVertical className="h-4 w-4" />
                <span className="sr-only">Open menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onView(client)}>
                <Eye className="mr-2 h-4 w-4" />
                {t('common.view')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onEdit(client)}>
                <Edit className="mr-2 h-4 w-4" />
                {t('common.edit')}
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => onDelete(client)}
                className="text-red-600 focus:text-red-700"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                {t('common.delete')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* ICE with copy button */}
        {client.ice && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">ICE:</span>
            <code className="text-sm font-mono bg-gray-100 px-2 py-0.5 rounded flex-1">
              {client.ice}
            </code>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={handleCopyIce}
              title={copiedIce ? t('common.copied') || 'Copied!' : t('common.clickToCopy') || 'Click to copy'}
            >
              {copiedIce ? (
                <Check className="h-3 w-3 text-green-600" />
              ) : (
                <Copy className="h-3 w-3 text-muted-foreground" />
              )}
            </Button>
          </div>
        )}

        {/* Contact info */}
        <div className="space-y-2 text-sm">
          {client.email && (
            <a
              href={`mailto:${client.email}`}
              className="flex items-center gap-2 text-blue-600 hover:text-blue-800 transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              <Mail className="h-4 w-4 flex-shrink-0" />
              <span className="truncate">{client.email}</span>
            </a>
          )}

          {client.phone && (
            <a
              href={`tel:${client.phone}`}
              className="flex items-center gap-2 text-blue-600 hover:text-blue-800 transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              <Phone className="h-4 w-4 flex-shrink-0" />
              <span>{client.phone}</span>
            </a>
          )}

          {client.createdAt && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="h-4 w-4 flex-shrink-0" />
              <span className="text-xs">
                {format(new Date(client.createdAt), 'dd MMM yyyy', { locale: getLocale() })}
              </span>
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex gap-2 pt-2 border-t border-gray-100">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => onView(client)}
          >
            <Eye className="mr-1.5 h-4 w-4" />
            {t('common.view')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => onEdit(client)}
          >
            <Edit className="mr-1.5 h-4 w-4" />
            {t('common.edit')}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
});

ClientCard.displayName = 'ClientCard';

export default ClientCard;

