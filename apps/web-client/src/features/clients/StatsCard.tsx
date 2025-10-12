import React, { useState, useEffect, memo } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface StatsCardProps {
  label: string;
  value: number | string;
  trend?: number; // Percentage change (positive or negative)
  isLoading?: boolean;
  onClick?: () => void;
  variant?: 'default' | 'success' | 'primary' | 'warning';
  icon?: React.ReactNode;
}

export const StatsCard: React.FC<StatsCardProps> = memo(({
  label,
  value,
  trend,
  isLoading = false,
  onClick,
  variant = 'default',
  icon,
}) => {
  const [displayValue, setDisplayValue] = useState(0);
  const numericValue = typeof value === 'number' ? value : parseInt(String(value)) || 0;

  // Animate number count-up effect
  useEffect(() => {
    if (isLoading || typeof value !== 'number') return;
    
    const duration = 1000; // 1 second
    const steps = 30;
    const increment = numericValue / steps;
    const stepDuration = duration / steps;
    
    let currentStep = 0;
    const timer = setInterval(() => {
      currentStep++;
      if (currentStep >= steps) {
        setDisplayValue(numericValue);
        clearInterval(timer);
      } else {
        setDisplayValue(Math.floor(increment * currentStep));
      }
    }, stepDuration);

    return () => clearInterval(timer);
  }, [numericValue, isLoading, value]);

  const getVariantClasses = () => {
    switch (variant) {
      case 'success':
        return 'text-green-600 dark:text-green-400';
      case 'primary':
        return 'text-blue-600 dark:text-blue-400';
      case 'warning':
        return 'text-amber-600 dark:text-amber-400';
      default:
        return 'text-gray-900 dark:text-gray-100';
    }
  };

  const getTrendIcon = () => {
    if (!trend) return null;
    if (trend > 0) return <TrendingUp className="h-4 w-4" />;
    if (trend < 0) return <TrendingDown className="h-4 w-4" />;
    return <Minus className="h-4 w-4" />;
  };

  const getTrendColor = () => {
    if (!trend) return '';
    if (trend > 0) return 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800';
    if (trend < 0) return 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800';
    return 'text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/30 border-gray-200 dark:border-gray-700';
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-0.5 animate-pulse">
        <Skeleton className="h-3 w-24 bg-gray-200 dark:bg-gray-700" />
        <Skeleton className="h-8 w-16 bg-gray-200 dark:bg-gray-700" />
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col gap-0.5 transition-all duration-200 ${
        onClick ? 'cursor-pointer hover:scale-105' : ''
      }`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyPress={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          onClick();
        }
      }}
    >
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground uppercase tracking-wide font-medium">
          {label}
        </span>
        {trend !== undefined && (
          <span 
            className={`flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-full border ${getTrendColor()}`}
            title={`${trend > 0 ? '+' : ''}${trend}% from last period`}
          >
            {getTrendIcon()}
            <span className="font-semibold">{Math.abs(trend)}%</span>
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        {icon && <span className="opacity-50">{icon}</span>}
        <span className={`text-2xl font-bold ${getVariantClasses()} tabular-nums`}>
          {typeof value === 'number' ? displayValue : value}
        </span>
      </div>
    </div>
  );
});

StatsCard.displayName = 'StatsCard';

export default StatsCard;

