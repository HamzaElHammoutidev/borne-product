/**
 * API Error Boundary Component
 * 
 * Gracefully handles API errors and provides recovery options
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RefreshCw, Home, Bug } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import apiMonitor from '@/shared/infrastructure/api/apiMonitor';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  showDetails?: boolean;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  errorCount: number;
}

export class ApiErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorCount: 0,
    };
  }
  
  static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      error,
    };
  }
  
  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Log error to monitoring service
    apiMonitor.logError(error, 'ERROR_BOUNDARY');
    
    // Call custom error handler if provided
    this.props.onError?.(error, errorInfo);
    
    this.setState(prevState => ({
      errorInfo,
      errorCount: prevState.errorCount + 1,
    }));
    
    // Log to console in development
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught an error:', error, errorInfo);
    }
  }
  
  handleReset = (): void => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };
  
  handleReload = (): void => {
    window.location.reload();
  };
  
  handleGoHome = (): void => {
    window.location.href = '/';
  };
  
  handleReportBug = (): void => {
    const bugReport = {
      error: this.state.error?.message,
      stack: this.state.error?.stack,
      componentStack: this.state.errorInfo?.componentStack,
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString(),
      url: window.location.href,
    };
    
    // Copy to clipboard
    navigator.clipboard.writeText(JSON.stringify(bugReport, null, 2));
    
    alert('Bug report copied to clipboard. Please paste it in your bug report.');
  };
  
  render(): ReactNode {
    if (this.state.hasError) {
      // Use custom fallback if provided
      if (this.props.fallback) {
        return this.props.fallback;
      }
      
      const { error, errorInfo, errorCount } = this.state;
      
      // Show different UI based on error count
      if (errorCount > 3) {
        return (
          <div className="min-h-screen flex items-center justify-center bg-background p-4">
            <Card className="max-w-2xl w-full">
              <CardHeader>
                <div className="flex items-center space-x-2">
                  <AlertCircle className="h-6 w-6 text-destructive" />
                  <CardTitle>Critical Error</CardTitle>
                </div>
                <CardDescription>
                  The application has encountered multiple errors and may be unstable.
                </CardDescription>
              </CardHeader>
              
              <CardContent className="space-y-4">
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Multiple Errors Detected</AlertTitle>
                  <AlertDescription>
                    The application has crashed {errorCount} times. Please refresh the page or contact support.
                  </AlertDescription>
                </Alert>
                
                {this.props.showDetails && error && (
                  <div className="bg-muted p-4 rounded-md">
                    <p className="text-sm font-mono text-muted-foreground">
                      {error.toString()}
                    </p>
                  </div>
                )}
              </CardContent>
              
              <CardFooter className="flex space-x-2">
                <Button onClick={this.handleReload} variant="default">
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Reload Application
                </Button>
                <Button onClick={this.handleReportBug} variant="outline">
                  <Bug className="mr-2 h-4 w-4" />
                  Report Bug
                </Button>
              </CardFooter>
            </Card>
          </div>
        );
      }
      
      // Regular error UI
      return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
          <Card className="max-w-2xl w-full">
            <CardHeader>
              <div className="flex items-center space-x-2">
                <AlertCircle className="h-6 w-6 text-destructive" />
                <CardTitle>Something went wrong</CardTitle>
              </div>
              <CardDescription>
                We're sorry, but something unexpected happened. Please try again.
              </CardDescription>
            </CardHeader>
            
            <CardContent className="space-y-4">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error Details</AlertTitle>
                <AlertDescription>
                  {error?.message || 'An unknown error occurred'}
                </AlertDescription>
              </Alert>
              
              {this.props.showDetails && errorInfo && (
                <details className="bg-muted p-4 rounded-md">
                  <summary className="cursor-pointer text-sm font-medium mb-2">
                    Technical Details
                  </summary>
                  <pre className="text-xs font-mono overflow-auto max-h-64">
                    {error?.stack}
                    {'\n\n'}
                    {errorInfo.componentStack}
                  </pre>
                </details>
              )}
              
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <p>
                  If this problem persists, please contact support with the error details above.
                </p>
              </div>
            </CardContent>
            
            <CardFooter className="flex space-x-2">
              <Button onClick={this.handleReset} variant="default">
                <RefreshCw className="mr-2 h-4 w-4" />
                Try Again
              </Button>
              <Button onClick={this.handleGoHome} variant="outline">
                <Home className="mr-2 h-4 w-4" />
                Go Home
              </Button>
              <Button onClick={this.handleReportBug} variant="outline">
                <Bug className="mr-2 h-4 w-4" />
                Report Bug
              </Button>
            </CardFooter>
          </Card>
        </div>
      );
    }
    
    return this.props.children;
  }
}

/**
 * Functional wrapper for easier usage
 */
export function withApiErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  errorBoundaryProps?: Omit<Props, 'children'>
): React.FC<P> {
  return (props: P) => (
    <ApiErrorBoundary {...errorBoundaryProps}>
      <Component {...props} />
    </ApiErrorBoundary>
  );
}

export default ApiErrorBoundary;
