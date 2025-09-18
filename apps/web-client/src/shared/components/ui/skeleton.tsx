import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Enhanced skeleton loader components for various content types
 */

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'rectangular' | 'circular' | 'rounded';
  width?: string | number;
  height?: string | number;
  lines?: number;
  animated?: boolean;
}

export function Skeleton({ 
  className,
  variant = 'rectangular',
  width,
  height,
  lines = 1,
  animated = true
}: SkeletonProps) {
  const baseClasses = 'bg-muted rounded';
  
  const variantClasses = {
    text: 'h-4',
    rectangular: 'h-4',
    circular: 'rounded-full',
    rounded: 'rounded-lg'
  };

  const animationClasses = animated ? 'animate-pulse' : '';

  const style: React.CSSProperties = {};
  if (width) style.width = typeof width === 'number' ? `${width}px` : width;
  if (height) style.height = typeof height === 'number' ? `${height}px` : height;

  if (lines > 1) {
    return (
      <div className="space-y-2">
        {Array.from({ length: lines }).map((_, index) => (
          <div
            key={index}
            className={cn(
              baseClasses,
              variantClasses[variant],
              animationClasses,
              index === lines - 1 && 'w-3/4', // Last line is shorter
              className
            )}
            style={index === 0 ? style : undefined}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className={cn(
        baseClasses,
        variantClasses[variant],
        animationClasses,
        className
      )}
      style={style}
    />
  );
}

/**
 * Skeleton for user profile cards
 */
interface UserProfileSkeletonProps {
  className?: string;
  showAvatar?: boolean;
  showActions?: boolean;
}

export function UserProfileSkeleton({ 
  className,
  showAvatar = true,
  showActions = true
}: UserProfileSkeletonProps) {
  return (
    <div className={cn('p-4 border rounded-lg', className)}>
      <div className="flex items-center space-x-4">
        {showAvatar && (
          <Skeleton variant="circular" width={48} height={48} />
        )}
        <div className="flex-1 space-y-2">
          <Skeleton width="60%" height={20} />
          <Skeleton width="40%" height={16} />
        </div>
        {showActions && (
          <div className="flex space-x-2">
            <Skeleton width={80} height={32} />
            <Skeleton width={80} height={32} />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Skeleton for data table rows
 */
interface TableRowSkeletonProps {
  columns: number;
  className?: string;
}

export function TableRowSkeleton({ columns, className }: TableRowSkeletonProps) {
  return (
    <tr className={cn('border-b', className)}>
      {Array.from({ length: columns }).map((_, index) => (
        <td key={index} className="px-4 py-3">
          <Skeleton width="80%" height={16} />
        </td>
      ))}
    </tr>
  );
}

/**
 * Skeleton for data table
 */
interface TableSkeletonProps {
  rows?: number;
  columns?: number;
  className?: string;
  showHeader?: boolean;
}

export function TableSkeleton({ 
  rows = 5, 
  columns = 4, 
  className,
  showHeader = true
}: TableSkeletonProps) {
  return (
    <div className={cn('border rounded-lg overflow-hidden', className)}>
      <table className="w-full">
        {showHeader && (
          <thead className="bg-muted">
            <tr>
              {Array.from({ length: columns }).map((_, index) => (
                <th key={index} className="px-4 py-3 text-left">
                  <Skeleton width="60%" height={16} />
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <TableRowSkeleton key={rowIndex} columns={columns} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Skeleton for form fields
 */
interface FormSkeletonProps {
  fields?: number;
  className?: string;
  showLabels?: boolean;
}

export function FormSkeleton({ 
  fields = 3, 
  className,
  showLabels = true
}: FormSkeletonProps) {
  return (
    <div className={cn('space-y-4', className)}>
      {Array.from({ length: fields }).map((_, index) => (
        <div key={index} className="space-y-2">
          {showLabels && <Skeleton width="25%" height={16} />}
          <Skeleton width="100%" height={40} />
        </div>
      ))}
    </div>
  );
}

/**
 * Skeleton for card layouts
 */
interface CardSkeletonProps {
  className?: string;
  showHeader?: boolean;
  showFooter?: boolean;
  contentLines?: number;
}

export function CardSkeleton({ 
  className,
  showHeader = true,
  showFooter = false,
  contentLines = 3
}: CardSkeletonProps) {
  return (
    <div className={cn('border rounded-lg p-4', className)}>
      {showHeader && (
        <div className="mb-4">
          <Skeleton width="70%" height={20} className="mb-2" />
          <Skeleton width="40%" height={16} />
        </div>
      )}
      
      <div className="space-y-2">
        {Array.from({ length: contentLines }).map((_, index) => (
          <Skeleton 
            key={index} 
            width={index === contentLines - 1 ? '60%' : '100%'} 
            height={16} 
          />
        ))}
      </div>
      
      {showFooter && (
        <div className="mt-4 pt-4 border-t">
          <div className="flex justify-end space-x-2">
            <Skeleton width={80} height={32} />
            <Skeleton width={80} height={32} />
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Skeleton for list items
 */
interface ListSkeletonProps {
  items?: number;
  className?: string;
  showAvatars?: boolean;
  showActions?: boolean;
}

export function ListSkeleton({ 
  items = 5, 
  className,
  showAvatars = false,
  showActions = false
}: ListSkeletonProps) {
  return (
    <div className={cn('space-y-3', className)}>
      {Array.from({ length: items }).map((_, index) => (
        <div key={index} className="flex items-center space-x-3 p-3 border rounded-lg">
          {showAvatars && (
            <Skeleton variant="circular" width={40} height={40} />
          )}
          <div className="flex-1 space-y-2">
            <Skeleton width="60%" height={16} />
            <Skeleton width="40%" height={14} />
          </div>
          {showActions && (
            <Skeleton width={60} height={28} />
          )}
        </div>
      ))}
    </div>
  );
}

/**
 * Skeleton for dashboard widgets
 */
interface DashboardWidgetSkeletonProps {
  className?: string;
  showChart?: boolean;
  showMetrics?: boolean;
}

export function DashboardWidgetSkeleton({ 
  className,
  showChart = false,
  showMetrics = true
}: DashboardWidgetSkeletonProps) {
  return (
    <div className={cn('border rounded-lg p-6', className)}>
      <div className="mb-4">
        <Skeleton width="50%" height={20} className="mb-2" />
        <Skeleton width="30%" height={16} />
      </div>
      
      {showMetrics && (
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="text-center">
            <Skeleton width="60%" height={24} className="mx-auto mb-1" />
            <Skeleton width="40%" height={14} className="mx-auto" />
          </div>
          <div className="text-center">
            <Skeleton width="60%" height={24} className="mx-auto mb-1" />
            <Skeleton width="40%" height={14} className="mx-auto" />
          </div>
        </div>
      )}
      
      {showChart && (
        <div className="h-32">
          <Skeleton width="100%" height="100%" variant="rounded" />
        </div>
      )}
    </div>
  );
}

/**
 * Skeleton for navigation menu
 */
interface NavigationSkeletonProps {
  items?: number;
  className?: string;
  showIcons?: boolean;
}

export function NavigationSkeleton({ 
  items = 6, 
  className,
  showIcons = true
}: NavigationSkeletonProps) {
  return (
    <nav className={cn('space-y-2', className)}>
      {Array.from({ length: items }).map((_, index) => (
        <div key={index} className="flex items-center space-x-3 p-2">
          {showIcons && (
            <Skeleton variant="rectangular" width={20} height={20} />
          )}
          <Skeleton width="70%" height={16} />
        </div>
      ))}
    </nav>
  );
}

/**
 * Skeleton for loading states with shimmer effect
 */
interface ShimmerSkeletonProps extends SkeletonProps {
  shimmer?: boolean;
}

export function ShimmerSkeleton({ 
  shimmer = true,
  className,
  ...props
}: ShimmerSkeletonProps) {
  return (
    <div className={cn('relative overflow-hidden', className)}>
      <Skeleton {...props} animated={false} />
      {shimmer && (
        <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      )}
    </div>
  );
}

/**
 * Skeleton for specific content types
 */
export const SkeletonComponents = {
  UserProfile: UserProfileSkeleton,
  Table: TableSkeleton,
  TableRow: TableRowSkeleton,
  Form: FormSkeleton,
  Card: CardSkeleton,
  List: ListSkeleton,
  DashboardWidget: DashboardWidgetSkeleton,
  Navigation: NavigationSkeleton,
  Shimmer: ShimmerSkeleton,
  Base: Skeleton
};