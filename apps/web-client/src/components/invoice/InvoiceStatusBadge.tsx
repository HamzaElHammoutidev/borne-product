import React from 'react';
import { Badge } from '@/components/ui/badge';
import { InvoiceStatus } from '@/shared/types/invoice';

interface InvoiceStatusBadgeProps {
  status: InvoiceStatus;
  className?: string;
}

const statusConfig = {
  draft: {
    label: 'Draft',
    variant: 'secondary' as const,
    className: 'bg-gray-100 text-gray-800 border-gray-200'
  },
  sent: {
    label: 'Sent',
    variant: 'default' as const,
    className: 'bg-blue-100 text-blue-800 border-blue-200'
  },
  paid: {
    label: 'Paid',
    variant: 'default' as const,
    className: 'bg-green-100 text-green-800 border-green-200'
  },
  overdue: {
    label: 'Overdue',
    variant: 'destructive' as const,
    className: 'bg-red-100 text-red-800 border-red-200'
  },
  cancelled: {
    label: 'Cancelled',
    variant: 'outline' as const,
    className: 'bg-gray-50 text-gray-600 border-gray-300'
  },
  archived: {
    label: 'Archived',
    variant: 'secondary' as const,
    className: 'bg-slate-100 text-slate-600 border-slate-200'
  }
};

export const InvoiceStatusBadge: React.FC<InvoiceStatusBadgeProps> = ({ 
  status, 
  className = '' 
}) => {
  const config = statusConfig[status];
  
  if (!config) {
    return (
      <Badge variant="outline" className={`${className}`}>
        {status}
      </Badge>
    );
  }
  
  return (
    <Badge 
      variant={config.variant} 
      className={`${config.className} ${className}`}
    >
      {config.label}
    </Badge>
  );
};

export default InvoiceStatusBadge;


