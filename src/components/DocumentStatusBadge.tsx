import React from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { QuoteStatus, InvoiceStatus } from '@bizsecure/shared';

interface DocumentStatusBadgeProps {
  type: 'quote' | 'invoice';
  status: QuoteStatus | InvoiceStatus;
}

const DocumentStatusBadge: React.FC<DocumentStatusBadgeProps> = ({ type, status }) => {
  const getStatusColor = () => {
    switch (status) {
      case 'draft':
        return 'bg-gray-200 text-gray-700';
      case 'sent':
        return 'bg-blue-100 text-blue-700';
      case 'accepted':
        return 'bg-green-100 text-green-700';
      case 'rejected':
        return 'bg-red-100 text-red-700';
      case 'expired':
        return 'bg-orange-100 text-orange-700';
      case 'paid':
        return 'bg-green-100 text-green-700';
      case 'overdue':
        return 'bg-red-100 text-red-700';
      case 'cancelled':
        return 'bg-gray-100 text-gray-700';
      case 'archived':
        return 'bg-gray-200 text-gray-600';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusLabel = () => {
    switch (status) {
      case 'draft':
        return 'Brouillon';
      case 'sent':
        return 'Envoyé';
      case 'accepted':
        return 'Accepté';
      case 'rejected':
        return 'Rejeté';
      case 'expired':
        return 'Expiré';
      case 'paid':
        return 'Payé';
      case 'overdue':
        return 'En retard';
      case 'cancelled':
        return 'Annulé';
      case 'archived':
        return 'Archivé';
      default:
        return status;
    }
  };

  return (
    <Badge className={cn('text-xs font-medium', getStatusColor())}>
      {getStatusLabel()}
    </Badge>
  );
};

export default DocumentStatusBadge;
