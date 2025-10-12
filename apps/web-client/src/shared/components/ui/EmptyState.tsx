import React from 'react';
import { LucideIcon, Search, Filter, Users, FileX } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
    variant?: 'default' | 'outline' | 'secondary';
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  type?: 'no-data' | 'no-results' | 'no-filtered-results' | 'error';
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  secondaryAction,
  type = 'no-data',
}) => {
  const getDefaultIcon = () => {
    switch (type) {
      case 'no-results':
        return Search;
      case 'no-filtered-results':
        return Filter;
      case 'error':
        return FileX;
      default:
        return Users;
    }
  };

  const Icon = icon || getDefaultIcon();

  const getIconColor = () => {
    switch (type) {
      case 'error':
        return 'text-red-500 dark:text-red-400';
      case 'no-results':
      case 'no-filtered-results':
        return 'text-amber-500 dark:text-amber-400';
      default:
        return 'text-gray-500 dark:text-gray-400';
    }
  };

  const getBgColor = () => {
    switch (type) {
      case 'error':
        return 'bg-red-50 dark:bg-red-950/20';
      case 'no-results':
      case 'no-filtered-results':
        return 'bg-amber-50 dark:bg-amber-950/20';
      default:
        return 'bg-gray-100 dark:bg-gray-800/50';
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className={`rounded-full ${getBgColor()} p-6 mb-6 ${getIconColor()}`}>
        <Icon className="h-12 w-12" />
      </div>
      
      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-50 mb-2">
        {title}
      </h3>
      
      {description && (
        <p className="text-sm text-muted-foreground max-w-md mb-6">
          {description}
        </p>
      )}
      
      {(action || secondaryAction) && (
        <div className="flex flex-col sm:flex-row gap-3">
          {action && (
            <Button
              onClick={action.onClick}
              variant={action.variant || 'default'}
            >
              {action.label}
            </Button>
          )}
          {secondaryAction && (
            <Button
              onClick={secondaryAction.onClick}
              variant="outline"
            >
              {secondaryAction.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

export default EmptyState;

