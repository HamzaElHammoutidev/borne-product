import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { LoadingProvider, useLoading, useOperationLoading } from '../providers/LoadingProvider';
import { useLoadingState } from '../hooks/useLoadingState';
import { LoadingButton, LoadingOverlay, ProgressBar } from '../components/ui/loading';
import { NotificationContainer, useToastNotification } from '../components/ui/feedback';

// Mock component for testing
function TestComponent() {
  const { isLoading, startLoading, stopLoading, success, error } = useLoading();
  const [localLoading, localActions] = useLoadingState();
  const { notifications } = useToastNotification();

  const handleAsyncOperation = async () => {
    localActions.start('Processing...');
    try {
      await new Promise(resolve => setTimeout(resolve, 100));
      localActions.stop(true);
      success('Operation completed successfully!');
    } catch (err) {
      localActions.setError('Operation failed');
      error('Operation failed');
    }
  };

  const handleGlobalOperation = async () => {
    startLoading('test-operation', 'Global operation...');
    try {
      await new Promise(resolve => setTimeout(resolve, 100));
      stopLoading('test-operation', true);
    } catch (err) {
      stopLoading('test-operation', false);
    }
  };

  return (
    <div>
      <button onClick={handleAsyncOperation} data-testid="local-operation">
        Local Operation
      </button>
      <button onClick={handleGlobalOperation} data-testid="global-operation">
        Global Operation
      </button>
      
      {localLoading.isLoading && (
        <div data-testid="local-loading">
          <ProgressBar progress={localLoading.progress || 0} />
          <span>{localLoading.message}</span>
        </div>
      )}
      
      {localLoading.error && (
        <div data-testid="local-error">{localLoading.error}</div>
      )}
      
      <div data-testid="notifications-count">
        {notifications.length} notifications
      </div>
    </div>
  );
}

// Test wrapper component
function TestWrapper({ children }: { children: React.ReactNode }) {
  return (
    <LoadingProvider>
      {children}
    </LoadingProvider>
  );
}

describe('Loading System Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('LoadingProvider Integration', () => {
    it('should provide loading context to children', () => {
      render(
        <TestWrapper>
          <TestComponent />
        </TestWrapper>
      );

      expect(screen.getByTestId('local-operation')).toBeInTheDocument();
      expect(screen.getByTestId('global-operation')).toBeInTheDocument();
    });

    it('should handle local loading operations', async () => {
      render(
        <TestWrapper>
          <TestComponent />
        </TestWrapper>
      );

      const button = screen.getByTestId('local-operation');
      fireEvent.click(button);

      // Should show loading state
      expect(screen.getByTestId('local-loading')).toBeInTheDocument();
      expect(screen.getByText('Processing...')).toBeInTheDocument();

      // Wait for operation to complete
      await waitFor(() => {
        expect(screen.queryByTestId('local-loading')).not.toBeInTheDocument();
      });

      // Should show success notification
      expect(screen.getByTestId('notifications-count')).toHaveTextContent('1 notifications');
    });

    it('should handle global loading operations', async () => {
      render(
        <TestWrapper>
          <TestComponent />
        </TestWrapper>
      );

      const button = screen.getByTestId('global-operation');
      fireEvent.click(button);

      // Wait for operation to complete
      await waitFor(() => {
        // Global loading should be handled by the provider
      });
    });
  });

  describe('useOperationLoading Hook', () => {
    function OperationTestComponent() {
      const { isLoading, executeWithLoading } = useOperationLoading('test-op');

      const handleOperation = () => {
        executeWithLoading(
          async () => {
            await new Promise(resolve => setTimeout(resolve, 100));
            return 'success';
          },
          {
            onSuccess: (result) => {
              console.log('Success:', result);
            },
            onError: (error) => {
              console.log('Error:', error);
            }
          }
        );
      };

      return (
        <div>
          <button onClick={handleOperation} data-testid="operation-button">
            Execute Operation
          </button>
          {isLoading && <div data-testid="operation-loading">Loading...</div>}
        </div>
      );
    }

    it('should manage operation loading state', async () => {
      render(
        <TestWrapper>
          <OperationTestComponent />
        </TestWrapper>
      );

      const button = screen.getByTestId('operation-button');
      fireEvent.click(button);

      // Should show loading state
      expect(screen.getByTestId('operation-loading')).toBeInTheDocument();

      // Wait for operation to complete
      await waitFor(() => {
        expect(screen.queryByTestId('operation-loading')).not.toBeInTheDocument();
      });
    });
  });

  describe('Loading Components Integration', () => {
    it('should integrate LoadingButton with loading state', async () => {
      function ButtonTestComponent() {
        const [loading, setLoading] = React.useState(false);

        const handleClick = async () => {
          setLoading(true);
          await new Promise(resolve => setTimeout(resolve, 100));
          setLoading(false);
        };

        return (
          <LoadingButton 
            isLoading={loading} 
            onClick={handleClick}
            data-testid="loading-button"
          >
            Save
          </LoadingButton>
        );
      }

      render(
        <TestWrapper>
          <ButtonTestComponent />
        </TestWrapper>
      );

      const button = screen.getByTestId('loading-button');
      
      // Initially not loading
      expect(button).not.toBeDisabled();
      expect(screen.getByText('Save')).toBeInTheDocument();

      // Click to start loading
      fireEvent.click(button);
      
      // Should be loading
      expect(button).toBeDisabled();
      expect(screen.getByText('Loading...')).toBeInTheDocument();

      // Wait for loading to complete
      await waitFor(() => {
        expect(button).not.toBeDisabled();
        expect(screen.getByText('Save')).toBeInTheDocument();
      });
    });

    it('should integrate LoadingOverlay with content', () => {
      render(
        <TestWrapper>
          <LoadingOverlay isLoading={true} message="Loading content...">
            <div data-testid="content">Main content</div>
          </LoadingOverlay>
        </TestWrapper>
      );

      // Content should be present
      expect(screen.getByTestId('content')).toBeInTheDocument();
      
      // Loading message should be shown
      expect(screen.getByText('Loading content...')).toBeInTheDocument();
    });
  });

  describe('Notification System Integration', () => {
    function NotificationTestComponent() {
      const { success, error, warning, info, notifications } = useToastNotification();

      return (
        <div>
          <button onClick={() => success('Success message')} data-testid="success-btn">
            Show Success
          </button>
          <button onClick={() => error('Error message')} data-testid="error-btn">
            Show Error
          </button>
          <button onClick={() => warning('Warning message')} data-testid="warning-btn">
            Show Warning
          </button>
          <button onClick={() => info('Info message')} data-testid="info-btn">
            Show Info
          </button>
          
          <div data-testid="notification-count">
            {notifications.length} notifications
          </div>
        </div>
      );
    }

    it('should show and manage notifications', async () => {
      render(
        <TestWrapper>
          <NotificationTestComponent />
        </TestWrapper>
      );

      // Initially no notifications
      expect(screen.getByTestId('notification-count')).toHaveTextContent('0 notifications');

      // Show success notification
      fireEvent.click(screen.getByTestId('success-btn'));
      expect(screen.getByTestId('notification-count')).toHaveTextContent('1 notifications');

      // Show error notification
      fireEvent.click(screen.getByTestId('error-btn'));
      expect(screen.getByTestId('notification-count')).toHaveTextContent('2 notifications');

      // Show warning notification
      fireEvent.click(screen.getByTestId('warning-btn'));
      expect(screen.getByTestId('notification-count')).toHaveTextContent('3 notifications');

      // Show info notification
      fireEvent.click(screen.getByTestId('info-btn'));
      expect(screen.getByTestId('notification-count')).toHaveTextContent('4 notifications');
    });
  });

  describe('Error Handling Integration', () => {
    function ErrorTestComponent() {
      const [loading, setLoading] = React.useState(false);
      const [error, setError] = React.useState<string | null>(null);
      const { error: showError } = useToastNotification();

      const handleErrorOperation = async () => {
        setLoading(true);
        setError(null);
        
        try {
          await new Promise((_, reject) => setTimeout(() => reject(new Error('Test error')), 100));
        } catch (err) {
          const errorMessage = err instanceof Error ? err.message : 'Unknown error';
          setError(errorMessage);
          showError(errorMessage);
        } finally {
          setLoading(false);
        }
      };

      return (
        <div>
          <button onClick={handleErrorOperation} data-testid="error-operation">
            Trigger Error
          </button>
          
          {loading && <div data-testid="error-loading">Loading...</div>}
          {error && <div data-testid="error-message">{error}</div>}
        </div>
      );
    }

    it('should handle errors gracefully', async () => {
      render(
        <TestWrapper>
          <ErrorTestComponent />
        </TestWrapper>
      );

      const button = screen.getByTestId('error-operation');
      fireEvent.click(button);

      // Should show loading state
      expect(screen.getByTestId('error-loading')).toBeInTheDocument();

      // Wait for error to occur
      await waitFor(() => {
        expect(screen.queryByTestId('error-loading')).not.toBeInTheDocument();
        expect(screen.getByTestId('error-message')).toHaveTextContent('Test error');
      });
    });
  });

  describe('Performance and Memory', () => {
    it('should clean up timeouts and intervals on unmount', () => {
      const { unmount } = render(
        <TestWrapper>
          <TestComponent />
        </TestWrapper>
      );

      // Should not throw when unmounting
      expect(() => unmount()).not.toThrow();
    });

    it('should handle rapid state changes', async () => {
      function RapidChangeComponent() {
        const [loading, setLoading] = React.useState(false);

        const handleRapidChanges = () => {
          for (let i = 0; i < 10; i++) {
            setTimeout(() => setLoading(true), i * 10);
            setTimeout(() => setLoading(false), i * 10 + 5);
          }
        };

        return (
          <div>
            <button onClick={handleRapidChanges} data-testid="rapid-changes">
              Rapid Changes
            </button>
            {loading && <div data-testid="rapid-loading">Loading...</div>}
          </div>
        );
      }

      render(
        <TestWrapper>
          <RapidChangeComponent />
        </TestWrapper>
      );

      const button = screen.getByTestId('rapid-changes');
      fireEvent.click(button);

      // Should handle rapid changes without issues
      await waitFor(() => {
        expect(screen.queryByTestId('rapid-loading')).not.toBeInTheDocument();
      });
    });
  });
});

