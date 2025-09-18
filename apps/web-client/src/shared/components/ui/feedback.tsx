import React, { useState, useEffect } from 'react';
import { 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Info, 
  X, 
  RefreshCw,
  ExternalLink,
  Copy,
  Download
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './button';

/**
 * Enhanced notification system with rich feedback
 */
export interface NotificationData {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title?: string;
  message: string;
  duration?: number;
  persistent?: boolean;
  actions?: NotificationAction[];
  progress?: number;
  timestamp?: number;
}

export interface NotificationAction {
  label: string;
  action: () => void;
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  icon?: React.ReactNode;
}

interface NotificationProps {
  notification: NotificationData;
  onDismiss: (id: string) => void;
  onAction: (id: string, action: () => void) => void;
}

export function Notification({ notification, onDismiss, onAction }: NotificationProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Animate in
    const timer = setTimeout(() => setIsVisible(true), 10);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (notification.duration && notification.duration > 0 && !notification.persistent) {
      const interval = setInterval(() => {
        setProgress(prev => {
          const newProgress = prev + (100 / (notification.duration! / 100));
          if (newProgress >= 100) {
            clearInterval(interval);
            handleDismiss();
            return 100;
          }
          return newProgress;
        });
      }, 100);

      return () => clearInterval(interval);
    }
  }, [notification.duration, notification.persistent]);

  const handleDismiss = () => {
    setIsVisible(false);
    setTimeout(() => onDismiss(notification.id), 300);
  };

  const getIcon = () => {
    switch (notification.type) {
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'warning':
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      case 'info':
        return <Info className="h-5 w-5 text-blue-500" />;
    }
  };

  const getColors = () => {
    switch (notification.type) {
      case 'success':
        return 'bg-green-50 border-green-200 text-green-800';
      case 'error':
        return 'bg-red-50 border-red-200 text-red-800';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      case 'info':
        return 'bg-blue-50 border-blue-200 text-blue-800';
    }
  };

  return (
    <div
      className={cn(
        'max-w-sm w-full shadow-lg rounded-lg border p-4 transition-all duration-300',
        getColors(),
        isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'
      )}
    >
      <div className="flex items-start">
        <div className="flex-shrink-0">
          {getIcon()}
        </div>
        <div className="ml-3 flex-1">
          {notification.title && (
            <h4 className="text-sm font-medium mb-1">
              {notification.title}
            </h4>
          )}
          <p className="text-sm">
            {notification.message}
          </p>
          
          {notification.progress !== undefined && (
            <div className="mt-2">
              <div className="w-full bg-gray-200 rounded-full h-1">
                <div
                  className="bg-current h-1 rounded-full transition-all duration-300"
                  style={{ width: `${notification.progress}%` }}
                />
              </div>
            </div>
          )}

          {notification.actions && notification.actions.length > 0 && (
            <div className="mt-3 flex space-x-2">
              {notification.actions.map((action, index) => (
                <Button
                  key={index}
                  variant={action.variant || 'outline'}
                  size="sm"
                  onClick={() => onAction(notification.id, action.action)}
                  className="text-xs"
                >
                  {action.icon && <span className="mr-1">{action.icon}</span>}
                  {action.label}
                </Button>
              ))}
            </div>
          )}
        </div>
        <div className="ml-4 flex-shrink-0">
          <button
            onClick={handleDismiss}
            className="inline-flex text-gray-400 hover:text-gray-600 focus:outline-none"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Notification container component
 */
interface NotificationContainerProps {
  notifications: NotificationData[];
  onDismiss: (id: string) => void;
  onAction: (id: string, action: () => void) => void;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
  maxNotifications?: number;
  className?: string;
}

export function NotificationContainer({ 
  notifications, 
  onDismiss, 
  onAction,
  position = 'top-right',
  maxNotifications = 5,
  className
}: NotificationContainerProps) {
  const positionClasses = {
    'top-right': 'top-4 right-4',
    'top-left': 'top-4 left-4',
    'bottom-right': 'bottom-4 right-4',
    'bottom-left': 'bottom-4 left-4',
    'top-center': 'top-4 left-1/2 transform -translate-x-1/2',
    'bottom-center': 'bottom-4 left-1/2 transform -translate-x-1/2'
  };

  const displayNotifications = notifications.slice(0, maxNotifications);

  if (displayNotifications.length === 0) {
    return null;
  }

  return (
    <div className={cn(
      'fixed z-50 space-y-2',
      positionClasses[position],
      className
    )}>
      {displayNotifications.map((notification) => (
        <Notification
          key={notification.id}
          notification={notification}
          onDismiss={onDismiss}
          onAction={onAction}
        />
      ))}
    </div>
  );
}

/**
 * Toast notification hook for easy usage
 */
export function useToastNotification() {
  const [notifications, setNotifications] = useState<NotificationData[]>([]);

  const addNotification = (notification: Omit<NotificationData, 'id'>) => {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    const newNotification: NotificationData = {
      ...notification,
      id,
      timestamp: Date.now()
    };

    setNotifications(prev => [...prev, newNotification]);
    return id;
  };

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const clearAll = () => {
    setNotifications([]);
  };

  const success = (message: string, options?: Partial<NotificationData>) => {
    return addNotification({
      type: 'success',
      message,
      duration: 5000,
      ...options
    });
  };

  const error = (message: string, options?: Partial<NotificationData>) => {
    return addNotification({
      type: 'error',
      message,
      duration: 8000,
      persistent: true,
      ...options
    });
  };

  const warning = (message: string, options?: Partial<NotificationData>) => {
    return addNotification({
      type: 'warning',
      message,
      duration: 6000,
      ...options
    });
  };

  const info = (message: string, options?: Partial<NotificationData>) => {
    return addNotification({
      type: 'info',
      message,
      duration: 4000,
      ...options
    });
  };

  const handleAction = (id: string, action: () => void) => {
    action();
    removeNotification(id);
  };

  return {
    notifications,
    addNotification,
    removeNotification,
    clearAll,
    success,
    error,
    warning,
    info,
    handleAction
  };
}

/**
 * Progress feedback component for long-running operations
 */
interface ProgressFeedbackProps {
  isVisible: boolean;
  progress: number;
  message: string;
  onCancel?: () => void;
  className?: string;
}

export function ProgressFeedback({ 
  isVisible, 
  progress, 
  message, 
  onCancel,
  className
}: ProgressFeedbackProps) {
  if (!isVisible) return null;

  return (
    <div className={cn(
      'fixed inset-0 bg-black/50 flex items-center justify-center z-50',
      className
    )}>
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
        <div className="text-center">
          <div className="mb-4">
            <div className="w-16 h-16 mx-auto mb-4 relative">
              <div className="w-16 h-16 border-4 border-gray-200 rounded-full"></div>
              <div 
                className="w-16 h-16 border-4 border-blue-500 rounded-full absolute top-0 left-0 border-t-transparent animate-spin"
                style={{ 
                  transform: `rotate(${(progress / 100) * 360}deg)`,
                  transition: 'transform 0.3s ease'
                }}
              ></div>
            </div>
          </div>
          
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {message}
          </h3>
          
          <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
            <div
              className="bg-blue-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          
          <p className="text-sm text-gray-600 mb-4">
            {Math.round(progress)}% complete
          </p>
          
          {onCancel && (
            <Button
              variant="outline"
              size="sm"
              onClick={onCancel}
              className="text-gray-600"
            >
              Cancel
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Status message component for inline feedback
 */
interface StatusMessageProps {
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  className?: string;
  showIcon?: boolean;
  dismissible?: boolean;
  onDismiss?: () => void;
}

export function StatusMessage({ 
  type, 
  message, 
  className,
  showIcon = true,
  dismissible = false,
  onDismiss
}: StatusMessageProps) {
  const [isVisible, setIsVisible] = useState(true);

  const handleDismiss = () => {
    setIsVisible(false);
    onDismiss?.();
  };

  if (!isVisible) return null;

  const getIcon = () => {
    if (!showIcon) return null;
    
    switch (type) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'warning':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      case 'info':
        return <Info className="h-4 w-4 text-blue-500" />;
    }
  };

  const getColors = () => {
    switch (type) {
      case 'success':
        return 'bg-green-50 border-green-200 text-green-800';
      case 'error':
        return 'bg-red-50 border-red-200 text-red-800';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      case 'info':
        return 'bg-blue-50 border-blue-200 text-blue-800';
    }
  };

  return (
    <div className={cn(
      'flex items-center justify-between p-3 rounded-md border',
      getColors(),
      className
    )}>
      <div className="flex items-center">
        {getIcon()}
        <span className="ml-2 text-sm font-medium">
          {message}
        </span>
      </div>
      
      {dismissible && (
        <button
          onClick={handleDismiss}
          className="ml-4 text-gray-400 hover:text-gray-600"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

