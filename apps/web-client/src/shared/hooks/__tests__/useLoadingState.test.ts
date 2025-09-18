import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useLoadingState, useMultipleLoadingStates, useAsyncOperation } from '../useLoadingState';

describe('useLoadingState', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Basic loading state management', () => {
    it('should initialize with loading false', () => {
      const { result } = renderHook(() => useLoadingState());
      const [state] = result.current;

      expect(state.isLoading).toBe(false);
      expect(state.progress).toBe(0);
      expect(state.message).toBeUndefined();
      expect(state.error).toBeNull();
    });

    it('should start loading with message', () => {
      const { result } = renderHook(() => useLoadingState());
      const [, actions] = result.current;

      act(() => {
        actions.start('Loading data...');
      });

      const [state] = result.current;
      expect(state.isLoading).toBe(true);
      expect(state.message).toBe('Loading data...');
      expect(state.startTime).toBeDefined();
    });

    it('should stop loading successfully', () => {
      const { result } = renderHook(() => useLoadingState());
      const [, actions] = result.current;

      act(() => {
        actions.start('Loading...');
      });

      act(() => {
        actions.stop(true);
      });

      const [state] = result.current;
      expect(state.isLoading).toBe(false);
      expect(state.progress).toBe(100);
      expect(state.error).toBeNull();
    });

    it('should set error and stop loading', () => {
      const { result } = renderHook(() => useLoadingState());
      const [, actions] = result.current;

      act(() => {
        actions.start('Loading...');
      });

      act(() => {
        actions.setError('Something went wrong');
      });

      const [state] = result.current;
      expect(state.isLoading).toBe(false);
      expect(state.error).toBe('Something went wrong');
    });

    it('should update progress and message', () => {
      const { result } = renderHook(() => useLoadingState());
      const [, actions] = result.current;

      act(() => {
        actions.start('Starting...');
      });

      act(() => {
        actions.setProgress(50, 'Halfway done');
      });

      const [state] = result.current;
      expect(state.progress).toBe(50);
      expect(state.message).toBe('Halfway done');
    });

    it('should reset loading state', () => {
      const { result } = renderHook(() => useLoadingState());
      const [, actions] = result.current;

      act(() => {
        actions.start('Loading...');
        actions.setProgress(75, 'Almost done');
      });

      act(() => {
        actions.reset();
      });

      const [state] = result.current;
      expect(state.isLoading).toBe(false);
      expect(state.progress).toBe(0);
      expect(state.message).toBeUndefined();
      expect(state.error).toBeNull();
    });
  });

  describe('Timeout handling', () => {
    it('should handle timeout correctly', async () => {
      const onTimeout = vi.fn();
      const { result } = renderHook(() => useLoadingState({
        timeout: 100,
        onTimeout
      }));
      const [, actions] = result.current;

      act(() => {
        actions.start('Loading...');
      });

      // Wait for timeout
      await new Promise(resolve => setTimeout(resolve, 150));

      const [state] = result.current;
      expect(state.isLoading).toBe(false);
      expect(state.error).toBe('Operation timed out');
      expect(onTimeout).toHaveBeenCalled();
    });

    it('should not timeout if operation completes in time', async () => {
      const onTimeout = vi.fn();
      const { result } = renderHook(() => useLoadingState({
        timeout: 1000,
        onTimeout
      }));
      const [, actions] = result.current;

      act(() => {
        actions.start('Loading...');
      });

      act(() => {
        actions.stop(true);
      });

      // Wait longer than timeout
      await new Promise(resolve => setTimeout(resolve, 1100));

      expect(onTimeout).not.toHaveBeenCalled();
    });
  });

  describe('Progress simulation', () => {
    it('should simulate progress when enabled', async () => {
      const { result } = renderHook(() => useLoadingState({
        showProgress: true,
        estimatedDuration: 1000
      }));
      const [, actions] = result.current;

      act(() => {
        actions.start('Loading...');
      });

      // Wait a bit for progress to update
      await new Promise(resolve => setTimeout(resolve, 200));

      const [state] = result.current;
      expect(state.progress).toBeGreaterThan(0);
      expect(state.progress).toBeLessThanOrEqual(95);
    });
  });

  describe('Callback handling', () => {
    it('should call onSuccess when operation succeeds', () => {
      const onSuccess = vi.fn();
      const { result } = renderHook(() => useLoadingState({
        onSuccess
      }));
      const [, actions] = result.current;

      act(() => {
        actions.start('Loading...');
      });

      act(() => {
        actions.stop(true);
      });

      expect(onSuccess).toHaveBeenCalled();
    });

    it('should call onError when error occurs', () => {
      const onError = vi.fn();
      const { result } = renderHook(() => useLoadingState({
        onError
      }));
      const [, actions] = result.current;

      act(() => {
        actions.start('Loading...');
      });

      act(() => {
        actions.setError('Test error');
      });

      expect(onError).toHaveBeenCalledWith(expect.any(Error));
    });
  });
});

describe('useMultipleLoadingStates', () => {
  it('should manage multiple loading states', () => {
    const { result } = renderHook(() => useMultipleLoadingStates());
    const {
      startLoading,
      stopLoading,
      isLoading,
      hasAnyLoading
    } = result.current;

    act(() => {
      startLoading('operation1', 'Loading operation 1');
      startLoading('operation2', 'Loading operation 2');
    });

    expect(isLoading('operation1')).toBe(true);
    expect(isLoading('operation2')).toBe(true);
    expect(hasAnyLoading).toBe(true);

    act(() => {
      stopLoading('operation1', true);
    });

    expect(isLoading('operation1')).toBe(false);
    expect(isLoading('operation2')).toBe(true);
    expect(hasAnyLoading).toBe(true);

    act(() => {
      stopLoading('operation2', true);
    });

    expect(isLoading('operation2')).toBe(false);
    expect(hasAnyLoading).toBe(false);
  });

  it('should handle loading errors', () => {
    const { result } = renderHook(() => useMultipleLoadingStates());
    const {
      startLoading,
      setLoadingError,
      getLoadingState
    } = result.current;

    act(() => {
      startLoading('operation1', 'Loading...');
    });

    act(() => {
      setLoadingError('operation1', 'Operation failed');
    });

    const state = getLoadingState('operation1');
    expect(state.isLoading).toBe(false);
    expect(state.error).toBe('Operation failed');
  });

  it('should update progress for specific operations', () => {
    const { result } = renderHook(() => useMultipleLoadingStates());
    const {
      startLoading,
      setLoadingProgress,
      getLoadingState
    } = result.current;

    act(() => {
      startLoading('operation1', 'Loading...');
    });

    act(() => {
      setLoadingProgress('operation1', 50, 'Halfway done');
    });

    const state = getLoadingState('operation1');
    expect(state.progress).toBe(50);
    expect(state.message).toBe('Halfway done');
  });
});

describe('useAsyncOperation', () => {
  it('should execute async operation with loading state', async () => {
    const mockOperation = vi.fn().mockResolvedValue('success');
    const { result } = renderHook(() => useAsyncOperation(mockOperation));
    const [loadingState, execute] = result.current;

    expect(loadingState.isLoading).toBe(false);

    let executionPromise: Promise<any>;
    act(() => {
      executionPromise = execute('arg1', 'arg2');
    });

    expect(loadingState.isLoading).toBe(true);

    await act(async () => {
      await executionPromise;
    });

    expect(mockOperation).toHaveBeenCalledWith('arg1', 'arg2');
    expect(loadingState.isLoading).toBe(false);
  });

  it('should handle async operation errors', async () => {
    const mockOperation = vi.fn().mockRejectedValue(new Error('Operation failed'));
    const { result } = renderHook(() => useAsyncOperation(mockOperation));
    const [loadingState, execute] = result.current;

    let executionPromise: Promise<any>;
    act(() => {
      executionPromise = execute();
    });

    await act(async () => {
      await executionPromise;
    });

    expect(loadingState.isLoading).toBe(false);
    expect(loadingState.error).toBe('Operation failed');
  });

  it('should return undefined on error', async () => {
    const mockOperation = vi.fn().mockRejectedValue(new Error('Operation failed'));
    const { result } = renderHook(() => useAsyncOperation(mockOperation));
    const [, execute] = result.current;

    let result: any;
    await act(async () => {
      result = await execute();
    });

    expect(result).toBeUndefined();
  });
});

