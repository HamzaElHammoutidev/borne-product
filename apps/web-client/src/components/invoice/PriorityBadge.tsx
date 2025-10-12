import React from 'react';
import { Badge } from '@/components/ui/badge';
import { InvoicePriority } from '@/shared/types/invoice';
import { AlertTriangle, Minus, TrendingUp } from 'lucide-react';

interface PriorityBadgeProps {
  priority: InvoicePriority;
  className?: string;
  showIcon?: boolean;
}

const priorityConfig = {
  low: {
    label: 'Low',
    variant: 'secondary' as const,
    className: 'bg-green-50 text-green-700 border-green-200',
    icon: Minus,
    iconClassName: 'text-green-600'
  },
  medium: {
    label: 'Medium',
    variant: 'default' as const,
    className: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    icon: TrendingUp,
    iconClassName: 'text-yellow-600'
  },
  high: {
    label: 'High',
    variant: 'destructive' as const,
    className: 'bg-red-50 text-red-700 border-red-200',
    icon: AlertTriangle,
    iconClassName: 'text-red-600'
  }
};

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({ 
  priority, 
  className = '',
  showIcon = true
}) => {
  const config = priorityConfig[priority];
  
  if (!config) {
    return (
      <Badge variant="outline" className={`${className}`}>
        {priority}
      </Badge>
    );
  }
  
  const IconComponent = config.icon;
  
  return (
    <Badge 
      variant={config.variant} 
      className={`${config.className} ${className} flex items-center gap-1`}
    >
      {showIcon && (
        <IconComponent className={`w-3 h-3 ${config.iconClassName}`} />
      )}
      {config.label}
    </Badge>
  );
};

export default PriorityBadge;


