import React from 'react';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/context/TranslationContext';

type BadgeVariant = 'outline' | 'default' | 'destructive' | 'secondary';

interface DocumentStatusBadgeProps {
  type: 'quote' | 'invoice';
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired' | 'paid' | 'overdue' | 'cancelled' | 'archived';
}

const DocumentStatusBadge: React.FC<DocumentStatusBadgeProps> = ({ type, status }) => {
  const { t } = useTranslation();
  let label: string;
  let variant: BadgeVariant = 'default';

  // Define status labels and variants based on document type and status
  if (type === 'quote') {
    switch (status) {
      case 'draft':
        label = t('quotes.draft');
        variant = 'secondary';
        break;
      case 'sent':
        label = t('quotes.sent');
        variant = 'default';
        break;
      case 'accepted':
        label = 'Accepté';
        variant = 'default';
        break;
      case 'rejected':
        label = 'Refusé';
        variant = 'destructive';
        break;
      case 'expired':
        label = 'Expiré';
        variant = 'destructive';
        break;
      case 'archived':
        label = 'Archivé';
        variant = 'outline';
        break;
      default:
        label = status;
        variant = 'outline';
    }
  } else {
    // Invoice statuses
    switch (status) {
      case 'draft':
        label = 'Brouillon';
        variant = 'secondary';
        break;
      case 'sent':
        label = 'Envoyée';
        variant = 'default';
        break;
      case 'paid':
        label = 'Payée';
        variant = 'default';
        break;
      case 'overdue':
        label = 'En retard';
        variant = 'destructive';
        break;
      case 'cancelled':
        label = 'Annulée';
        variant = 'destructive';
        break;
      case 'archived':
        label = 'Archivée';
        variant = 'outline';
        break;
      default:
        label = status;
        variant = 'outline';
    }
  }

  return <Badge variant={variant}>{label}</Badge>;
};

export default DocumentStatusBadge;
