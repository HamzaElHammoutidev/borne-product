import React from 'react';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, Clock, Truck, XCircle } from 'lucide-react';
import { TransferStatus } from '../services/inventoryTransferService';

interface TransferStatusBadgeProps {
  status: TransferStatus;
  showIcon?: boolean;
}

const TransferStatusBadge: React.FC<TransferStatusBadgeProps> = ({
  status,
  showIcon = true,
}) => {
  const getStatusConfig = () => {
    switch (status) {
      case TransferStatus.PENDING:
        return {
          variant: 'outline' as const,
          icon: Clock,
          className: 'border-yellow-500 text-yellow-700',
          label: 'Pending',
        };
      case TransferStatus.IN_TRANSIT:
        return {
          variant: 'secondary' as const,
          icon: Truck,
          className: 'bg-blue-100 text-blue-700',
          label: 'In Transit',
        };
      case TransferStatus.COMPLETED:
        return {
          variant: 'default' as const,
          icon: CheckCircle,
          className: 'bg-green-100 text-green-700 border-green-300',
          label: 'Completed',
        };
      case TransferStatus.CANCELLED:
        return {
          variant: 'destructive' as const,
          icon: XCircle,
          className: 'bg-red-100 text-red-700 border-red-300',
          label: 'Cancelled',
        };
      default:
        return {
          variant: 'outline' as const,
          icon: Clock,
          className: '',
          label: status,
        };
    }
  };
  
  const config = getStatusConfig();
  const Icon = config.icon;
  
  return (
    <Badge variant={config.variant} className={config.className}>
      {showIcon && <Icon className="h-3 w-3 mr-1" />}
      {config.label}
    </Badge>
  );
};

export default TransferStatusBadge;

