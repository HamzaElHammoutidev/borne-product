
import React from 'react';
import { Badge } from '@/components/ui/badge';

interface StatusConfig {
  label: string;
  variant: 'default' | 'secondary' | 'destructive' | 'outline';
}

type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';
type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';

const QUOTE_STATUS_CONFIG: Record<QuoteStatus, StatusConfig> = {
  draft: { label: 'Brouillon', variant: 'outline' },
  sent: { label: 'Envoyé', variant: 'default' },
  accepted: { label: 'Accepté', variant: 'default' },
  rejected: { label: 'Refusé', variant: 'destructive' },
  expired: { label: 'Expiré', variant: 'destructive' },
};

const INVOICE_STATUS_CONFIG: Record<InvoiceStatus, StatusConfig> = {
  draft: { label: 'Brouillon', variant: 'outline' },
  sent: { label: 'Envoyée', variant: 'default' },
  paid: { label: 'Payée', variant: 'default' },
  overdue: { label: 'En retard', variant: 'destructive' },
  cancelled: { label: 'Annulée', variant: 'destructive' },
};

interface DocumentStatusBadgeProps {
  status: QuoteStatus | InvoiceStatus;
  type: 'quote' | 'invoice';
}

const DocumentStatusBadge: React.FC<DocumentStatusBadgeProps> = ({ status, type }) => {
  const config = type === 'quote' 
    ? QUOTE_STATUS_CONFIG[status as QuoteStatus] 
    : INVOICE_STATUS_CONFIG[status as InvoiceStatus];

  return (
    <Badge variant={config.variant}>
      {config.label}
    </Badge>
  );
};

export default DocumentStatusBadge;
