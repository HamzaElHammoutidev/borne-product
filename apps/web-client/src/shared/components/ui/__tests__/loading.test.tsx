import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { 
  LoadingSpinner, 
  LoadingOverlay, 
  ProgressBar, 
  LoadingState, 
  Skeleton, 
  LoadingButton, 
  StatusIndicator 
} from '../loading';

describe('Loading Components', () => {
  describe('LoadingSpinner', () => {
    it('should render with default props', () => {
      render(<LoadingSpinner />);
      const spinner = screen.getByRole('status', { hidden: true });
      expect(spinner).toBeInTheDocument();
    });

    it('should render with different sizes', () => {
      const { rerender } = render(<LoadingSpinner size="sm" />);
      expect(screen.getByRole('status', { hidden: true })).toHaveClass('h-4 w-4');

      rerender(<LoadingSpinner size="lg" />);
      expect(screen.getByRole('status', { hidden: true })).toHaveClass('h-8 w-8');
    });

    it('should render with different colors', () => {
      const { rerender } = render(<LoadingSpinner color="primary" />);
      expect(screen.getByRole('status', { hidden: true })).toHaveClass('text-primary');

      rerender(<LoadingSpinner color="destructive" />);
      expect(screen.getByRole('status', { hidden: true })).toHaveClass('text-destructive');
    });
  });

  describe('LoadingOverlay', () => {
    it('should not render when not loading', () => {
      render(
        <LoadingOverlay isLoading={false}>
          <div>Content</div>
        </LoadingOverlay>
      );
      
      expect(screen.getByText('Content')).toBeInTheDocument();
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    it('should render overlay when loading', () => {
      render(
        <LoadingOverlay isLoading={true} message="Loading data...">
          <div>Content</div>
        </LoadingOverlay>
      );
      
      expect(screen.getByText('Content')).toBeInTheDocument();
      expect(screen.getByText('Loading data...')).toBeInTheDocument();
    });

    it('should render without spinner when showSpinner is false', () => {
      render(
        <LoadingOverlay isLoading={true} showSpinner={false}>
          <div>Content</div>
        </LoadingOverlay>
      );
      
      expect(screen.getByText('Content')).toBeInTheDocument();
      expect(screen.queryByRole('status', { hidden: true })).not.toBeInTheDocument();
    });
  });

  describe('ProgressBar', () => {
    it('should render with correct progress', () => {
      render(<ProgressBar progress={50} />);
      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toBeInTheDocument();
      
      const fill = progressBar.querySelector('div');
      expect(fill).toHaveStyle('width: 50%');
    });

    it('should clamp progress values', () => {
      const { rerender } = render(<ProgressBar progress={-10} />);
      let fill = screen.getByRole('progressbar').querySelector('div');
      expect(fill).toHaveStyle('width: 0%');

      rerender(<ProgressBar progress={150} />);
      fill = screen.getByRole('progressbar').querySelector('div');
      expect(fill).toHaveStyle('width: 100%');
    });

    it('should show percentage when enabled', () => {
      render(<ProgressBar progress={75} showPercentage />);
      expect(screen.getByText('75%')).toBeInTheDocument();
    });

    it('should render with different colors', () => {
      const { rerender } = render(<ProgressBar progress={50} color="primary" />);
      expect(screen.getByRole('progressbar').querySelector('div')).toHaveClass('bg-primary');

      rerender(<ProgressBar progress={50} color="success" />);
      expect(screen.getByRole('progressbar').querySelector('div')).toHaveClass('bg-green-500');
    });
  });

  describe('LoadingState', () => {
    it('should not render when not loading and no error', () => {
      render(<LoadingState isLoading={false} />);
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    it('should render loading state', () => {
      render(
        <LoadingState 
          isLoading={true} 
          message="Loading data..." 
          progress={50}
          showProgress
        />
      );
      
      expect(screen.getByText('Loading data...')).toBeInTheDocument();
      expect(screen.getByRole('progressbar')).toBeInTheDocument();
    });

    it('should render error state', () => {
      render(
        <LoadingState 
          isLoading={false} 
          error="Something went wrong" 
        />
      );
      
      expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    });
  });

  describe('Skeleton', () => {
    it('should render single skeleton', () => {
      render(<Skeleton />);
      const skeleton = screen.getByRole('status', { hidden: true });
      expect(skeleton).toBeInTheDocument();
      expect(skeleton).toHaveClass('animate-pulse');
    });

    it('should render multiple lines', () => {
      render(<Skeleton lines={3} />);
      const skeletons = screen.getAllByRole('status', { hidden: true });
      expect(skeletons).toHaveLength(3);
    });

    it('should render with different variants', () => {
      const { rerender } = render(<Skeleton variant="circular" />);
      expect(screen.getByRole('status', { hidden: true })).toHaveClass('rounded-full');

      rerender(<Skeleton variant="text" />);
      expect(screen.getByRole('status', { hidden: true })).toHaveClass('h-4');
    });

    it('should render without animation when disabled', () => {
      render(<Skeleton animated={false} />);
      const skeleton = screen.getByRole('status', { hidden: true });
      expect(skeleton).not.toHaveClass('animate-pulse');
    });
  });

  describe('LoadingButton', () => {
    it('should render normal button when not loading', () => {
      render(<LoadingButton>Save</LoadingButton>);
      expect(screen.getByRole('button')).toBeInTheDocument();
      expect(screen.getByText('Save')).toBeInTheDocument();
    });

    it('should render loading state', () => {
      render(
        <LoadingButton isLoading={true} loadingText="Saving...">
          Save
        </LoadingButton>
      );
      
      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(screen.getByText('Saving...')).toBeInTheDocument();
    });

    it('should be disabled when loading', () => {
      render(<LoadingButton isLoading={true}>Save</LoadingButton>);
      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('should render with different variants', () => {
      const { rerender } = render(<LoadingButton variant="primary">Save</LoadingButton>);
      expect(screen.getByRole('button')).toHaveClass('bg-primary');

      rerender(<LoadingButton variant="destructive">Delete</LoadingButton>);
      expect(screen.getByRole('button')).toHaveClass('bg-destructive');
    });
  });

  describe('StatusIndicator', () => {
    it('should render idle state', () => {
      render(<StatusIndicator status="idle" message="Ready" />);
      expect(screen.getByText('Ready')).toBeInTheDocument();
    });

    it('should render loading state', () => {
      render(<StatusIndicator status="loading" message="Loading..." />);
      expect(screen.getByText('Loading...')).toBeInTheDocument();
      expect(screen.getByRole('status', { hidden: true })).toBeInTheDocument();
    });

    it('should render success state', () => {
      render(<StatusIndicator status="success" message="Success!" />);
      expect(screen.getByText('Success!')).toBeInTheDocument();
    });

    it('should render error state', () => {
      render(<StatusIndicator status="error" message="Error occurred" />);
      expect(screen.getByText('Error occurred')).toBeInTheDocument();
    });

    it('should render without message', () => {
      render(<StatusIndicator status="success" />);
      expect(screen.queryByText('Success!')).not.toBeInTheDocument();
    });
  });
});

