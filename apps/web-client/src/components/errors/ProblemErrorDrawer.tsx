/**
 * Problem+JSON Error Drawer Component
 * Displays RFC-7807 Problem Details in a user-friendly drawer
 * 
 * Features:
 * - Shows error title, detail, and trace ID
 * - Validation errors displayed as list
 * - Copy trace ID to clipboard
 * - Link to support with pre-filled trace ID
 * - Retry action (if applicable)
 */

import React from 'react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  AlertCircle, 
  Copy, 
  ExternalLink, 
  RefreshCw,
  XCircle,
  Info
} from 'lucide-react';
import { ProblemDetail, formatValidationErrors, getProblemMessage, getSupportMessage } from '@/shared/types/problemDetails';
import { toast } from 'sonner';

interface ProblemErrorDrawerProps {
  /** Whether the drawer is open */
  open: boolean;
  
  /** Close handler */
  onClose: () => void;
  
  /** The Problem+JSON error to display */
  problem: ProblemDetail | null;
  
  /** Optional retry handler */
  onRetry?: () => void;
  
  /** Support email or URL */
  supportUrl?: string;
}

/**
 * Get status badge variant based on HTTP status code
 */
function getStatusVariant(status: number): 'default' | 'destructive' | 'secondary' {
  if (status >= 500) return 'destructive';
  if (status >= 400) return 'secondary';
  return 'default';
}

/**
 * Get icon based on status code
 */
function getStatusIcon(status: number) {
  if (status >= 500) return <XCircle className="h-5 w-5 text-destructive" />;
  if (status >= 400) return <AlertCircle className="h-5 w-5 text-warning" />;
  return <Info className="h-5 w-5 text-info" />;
}

export function ProblemErrorDrawer({
  open,
  onClose,
  problem,
  onRetry,
  supportUrl = 'mailto:support@bizsecure.ma'
}: ProblemErrorDrawerProps) {
  
  if (!problem) return null;
  
  const validationErrors = formatValidationErrors(problem);
  const errorMessage = getProblemMessage(problem);
  const supportMsg = getSupportMessage(problem);
  
  /**
   * Copy trace ID to clipboard
   */
  const handleCopyTraceId = async () => {
    try {
      await navigator.clipboard.writeText(problem.trace_id);
      toast.success('Trace ID copied to clipboard');
    } catch (err) {
      toast.error('Failed to copy trace ID');
    }
  };
  
  /**
   * Open support with pre-filled trace ID
   */
  const handleContactSupport = () => {
    const subject = encodeURIComponent(`Error Report - ${problem.title}`);
    const body = encodeURIComponent(
      `Error Details:\n\n` +
      `Title: ${problem.title}\n` +
      `Status: ${problem.status}\n` +
      `Trace ID: ${problem.trace_id}\n` +
      `Timestamp: ${problem.timestamp}\n` +
      `Path: ${problem.path || 'N/A'}\n` +
      `Method: ${problem.method || 'N/A'}\n\n` +
      `Description:\n${problem.detail}\n\n` +
      `Please describe what you were trying to do when this error occurred:`
    );
    
    window.open(`${supportUrl}?subject=${subject}&body=${body}`, '_blank');
  };
  
  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="sm:max-w-[540px]">
        <SheetHeader>
          <div className="flex items-center gap-3">
            {getStatusIcon(problem.status)}
            <div className="flex-1">
              <SheetTitle className="text-lg">
                {problem.title}
              </SheetTitle>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={getStatusVariant(problem.status)}>
                  {problem.status} {getStatusText(problem.status)}
                </Badge>
                {problem.method && problem.path && (
                  <Badge variant="outline" className="text-xs">
                    {problem.method} {problem.path}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </SheetHeader>
        
        <ScrollArea className="h-[calc(100vh-12rem)] mt-6">
          <div className="space-y-4">
            
            {/* Error Message */}
            <Alert>
              <AlertDescription className="text-sm">
                {errorMessage}
              </AlertDescription>
            </Alert>
            
            {/* Validation Errors */}
            {validationErrors.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold mb-2 text-muted-foreground">
                  Validation Errors:
                </h4>
                <div className="space-y-1">
                  {validationErrors.map((err, idx) => (
                    <Alert key={idx} variant="destructive" className="py-2">
                      <AlertDescription className="text-xs">
                        {err}
                      </AlertDescription>
                    </Alert>
                  ))}
                </div>
              </div>
            )}
            
            {/* Trace ID */}
            <div className="bg-muted/50 p-4 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Trace ID (for support)
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 gap-1.5"
                  onClick={handleCopyTraceId}
                >
                  <Copy className="h-3 w-3" />
                  Copy
                </Button>
              </div>
              <code className="text-xs font-mono bg-background px-2 py-1 rounded block break-all">
                {problem.trace_id}
              </code>
            </div>
            
            {/* Timestamp */}
            {problem.timestamp && (
              <div className="text-xs text-muted-foreground">
                <strong>Occurred:</strong>{' '}
                {new Date(problem.timestamp).toLocaleString()}
              </div>
            )}
            
            {/* Additional context (extensions) */}
            {problem.extensions && Object.keys(problem.extensions).length > 0 && (
              <div>
                <h4 className="text-sm font-semibold mb-2 text-muted-foreground">
                  Additional Information:
                </h4>
                <div className="bg-muted/30 p-3 rounded text-xs font-mono">
                  <pre className="whitespace-pre-wrap break-all">
                    {JSON.stringify(problem.extensions, null, 2)}
                  </pre>
                </div>
              </div>
            )}
            
            {/* Support message */}
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription className="text-xs">
                {supportMsg}
              </AlertDescription>
            </Alert>
            
          </div>
        </ScrollArea>
        
        <SheetFooter className="mt-4">
          <div className="flex gap-2 w-full">
            {onRetry && (
              <Button
                variant="outline"
                onClick={() => {
                  onRetry();
                  onClose();
                }}
                className="flex-1 gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Retry
              </Button>
            )}
            <Button
              variant="secondary"
              onClick={handleContactSupport}
              className="flex-1 gap-2"
            >
              <ExternalLink className="h-4 w-4" />
              Contact Support
            </Button>
            <Button
              onClick={onClose}
              className="flex-1"
            >
              Close
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

/**
 * Get human-readable status text
 */
function getStatusText(status: number): string {
  const statusTexts: Record<number, string> = {
    400: 'Bad Request',
    401: 'Unauthorized',
    403: 'Forbidden',
    404: 'Not Found',
    409: 'Conflict',
    422: 'Unprocessable',
    429: 'Too Many Requests',
    500: 'Server Error',
    502: 'Bad Gateway',
    503: 'Service Unavailable',
    504: 'Gateway Timeout',
  };
  
  return statusTexts[status] || 'Error';
}

