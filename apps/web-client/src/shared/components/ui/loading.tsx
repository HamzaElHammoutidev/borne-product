import React from 'react';
import { Loader2, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Loading spinner component with customizable size and appearance
 */
interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  color?: 'primary' | 'secondary' | 'muted' | 'destructive';
}

export function LoadingSpinner({ 
  size = 'md', 
  className,
  color = 'primary'
}: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8',
    xl: 'h-12 w-12'
  };

  const colorClasses = {
    primary: 'text-primary',
    secondary: 'text-secondary',
    muted: 'text-muted-foreground',
    destructive: 'text-destructive'
  };

  return (
    <Loader2 
      className={cn(
        'animate-spin',
        sizeClasses[size],
        colorClasses[color],
        className
      )} 
    />
  );
}

/**
 * Loading overlay component for covering content during loading
 */
interface LoadingOverlayProps {
  isLoading: boolean;
  message?: string;
  children: React.ReactNode;
  className?: string;
  showSpinner?: boolean;
  blur?: boolean;
}

export function LoadingOverlay({ 
  isLoading, 
  message, 
  children, 
  className,
  showSpinner = true,
  blur = true
}: LoadingOverlayProps) {
  if (!isLoading) {
    return <>{children}</>;
  }

  return (
    <div className={cn('relative', className)}>
      {children}
      <div className={cn(
        'absolute inset-0 flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm z-10',
        blur && 'backdrop-blur-sm'
      )}>
        {showSpinner && <LoadingSpinner size="lg" className="mb-4" />}
        {message && (
          <p className="text-sm text-muted-foreground text-center max-w-xs">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Progress bar component with customizable appearance
 */
interface ProgressBarProps {
  progress: number;
  className?: string;
  showPercentage?: boolean;
  size?: 'sm' | 'md' | 'lg';
  color?: 'primary' | 'secondary' | 'success' | 'warning' | 'destructive';
  animated?: boolean;
}

export function ProgressBar({ 
  progress, 
  className,
  showPercentage = false,
  size = 'md',
  color = 'primary',
  animated = true
}: ProgressBarProps) {
  const sizeClasses = {
    sm: 'h-1',
    md: 'h-2',
    lg: 'h-3'
  };

  const colorClasses = {
    primary: 'bg-primary',
    secondary: 'bg-secondary',
    success: 'bg-green-500',
    warning: 'bg-yellow-500',
    destructive: 'bg-destructive'
  };

  const clampedProgress = Math.max(0, Math.min(100, progress));

  return (
    <div className={cn('w-full', className)}>
      <div className={cn(
        'w-full bg-muted rounded-full overflow-hidden',
        sizeClasses[size]
      )}>
        <div
          className={cn(
            'h-full transition-all duration-300 ease-out',
            colorClasses[color],
            animated && 'animate-pulse'
          )}
          style={{ width: `${clampedProgress}%` }}
        />
      </div>
      {showPercentage && (
        <p className="text-xs text-muted-foreground mt-1 text-center">
          {Math.round(clampedProgress)}%
        </p>
      )}
    </div>
  );
}

/**
 * Loading state component with progress and status
 */
interface LoadingStateProps {
  isLoading: boolean;
  progress?: number;
  message?: string;
  error?: string | null;
  className?: string;
  showProgress?: boolean;
  showSpinner?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function LoadingState({ 
  isLoading,
  progress = 0,
  message,
  error,
  className,
  showProgress = false,
  showSpinner = true,
  size = 'md'
}: LoadingStateProps) {
  if (!isLoading && !error) {
    return null;
  }

  return (
    <div className={cn('flex flex-col items-center justify-center space-y-3 p-4', className)}>
      {isLoading && (
        <>
          {showSpinner && <LoadingSpinner size={size} />}
          {showProgress && (
            <ProgressBar 
              progress={progress} 
              showPercentage 
              size="sm"
              className="w-48"
            />
          )}
          {message && (
            <p className="text-sm text-muted-foreground text-center max-w-xs">
              {message}
            </p>
          )}
        </>
      )}
      
      {error && (
        <div className="flex flex-col items-center space-y-2">
          <XCircle className="h-6 w-6 text-destructive" />
          <p className="text-sm text-destructive text-center max-w-xs">
            {error}
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Skeleton loader component for content placeholders
 */
interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'rectangular' | 'circular';
  width?: string | number;
  height?: string | number;
  lines?: number;
}

export function Skeleton({ 
  className,
  variant = 'rectangular',
  width,
  height,
  lines = 1
}: SkeletonProps) {
  const baseClasses = 'animate-pulse bg-muted rounded';
  
  const variantClasses = {
    text: 'h-4',
    rectangular: 'h-4',
    circular: 'rounded-full'
  };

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
        className
      )}
      style={style}
    />
  );
}

/**
 * Loading button component with integrated loading state
 */
interface LoadingButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean;
  loadingText?: string;
  children: React.ReactNode;
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

export function LoadingButton({ 
  isLoading = false,
  loadingText,
  children,
  disabled,
  className,
  variant = 'default',
  size = 'default',
  ...props
}: LoadingButtonProps) {
  const baseClasses = 'inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50';
  
  const variantClasses = {
    default: 'bg-primary text-primary-foreground hover:bg-primary/90',
    destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
    outline: 'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
    secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
    ghost: 'hover:bg-accent hover:text-accent-foreground',
    link: 'text-primary underline-offset-4 hover:underline'
  };

  const sizeClasses = {
    default: 'h-10 px-4 py-2',
    sm: 'h-9 rounded-md px-3',
    lg: 'h-11 rounded-md px-8',
    icon: 'h-10 w-10'
  };

  return (
    <button
      className={cn(
        baseClasses,
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && <LoadingSpinner size="sm" className="mr-2" />}
      {isLoading ? (loadingText || 'Loading...') : children}
    </button>
  );
}

/**
 * Status indicator component for showing operation status
 */
interface StatusIndicatorProps {
  status: 'idle' | 'loading' | 'success' | 'error';
  message?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function StatusIndicator({ 
  status, 
  message, 
  className,
  size = 'md'
}: StatusIndicatorProps) {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8'
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'loading':
        return <LoadingSpinner size={size} className="text-primary" />;
      case 'success':
        return <CheckCircle className={cn(sizeClasses[size], 'text-green-500')} />;
      case 'error':
        return <XCircle className={cn(sizeClasses[size], 'text-destructive')} />;
      default:
        return <AlertCircle className={cn(sizeClasses[size], 'text-muted-foreground')} />;
    }
  };

  return (
    <div className={cn('flex items-center space-x-2', className)}>
      {getStatusIcon()}
      {message && (
        <span className={cn(
          'text-sm',
          status === 'success' && 'text-green-600',
          status === 'error' && 'text-destructive',
          status === 'loading' && 'text-primary',
          status === 'idle' && 'text-muted-foreground'
        )}>
          {message}
        </span>
      )}
    </div>
  );
}

