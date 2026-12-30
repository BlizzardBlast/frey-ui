import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type ToastOptions, ToastProvider, useToast } from './index';

function ToastHarness({
  onAction,
  autoDuration,
}: Readonly<{ onAction?: () => void; autoDuration?: number }>) {
  const { toast, dismissAll } = useToast();

  return (
    <div>
      <button
        type='button'
        onClick={() => {
          toast({
            title: 'Saved',
            description: 'Project updated successfully.',
            variant: 'success',
            duration: autoDuration,
            action: onAction
              ? {
                  label: 'Undo',
                  onClick: onAction,
                }
              : undefined,
          });
        }}
      >
        Show toast
      </button>

      <button type='button' onClick={dismissAll}>
        Dismiss all
      </button>
    </div>
  );
}

function ToastIdHarness({
  options,
}: Readonly<{ options: Readonly<ToastOptions> }>) {
  const { toast } = useToast();
  const [generatedId, setGeneratedId] = React.useState('');

  return (
    <div>
      <button
        type='button'
        onClick={() => {
          const nextId = toast(options);
          setGeneratedId(nextId);
        }}
      >
        Show custom toast
      </button>

      <output data-testid='generated-toast-id'>{generatedId}</output>
    </div>
  );
}

function VariantToastHarness() {
  const { toast } = useToast();

  return (
    <div>
      <button
        type='button'
        onClick={() => {
          toast({
            description: 'Default info toast',
            duration: 0,
          });
        }}
      >
        Show default toast
      </button>

      <button
        type='button'
        onClick={() => {
          toast({
            description: 'Error toast',
            variant: 'error',
            duration: 0,
          });
        }}
      >
        Show error toast
      </button>
    </div>
  );
}

function OverflowToastHarness() {
  const { toast } = useToast();

  return (
    <button
      type='button'
      onClick={() => {
        toast({ description: 'First toast', duration: 5000 });
        toast({ description: 'Second toast', duration: 5000 });
      }}
    >
      Show two toasts
    </button>
  );
}

function InvalidConsumer() {
  useToast();
  return <div>Invalid usage</div>;
}

describe('Toast', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('throws when useToast is used outside ToastProvider', () => {
    expect(() => {
      render(<InvalidConsumer />);
    }).toThrow('useToast must be used within a ToastProvider.');
  });

  it('shows a toast through useToast()', async () => {
    const user = userEvent.setup();

    render(
      <ToastProvider>
        <ToastHarness />
      </ToastProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Show toast' }));

    expect(
      screen.getByText('Project updated successfully.')
    ).toBeInTheDocument();
    expect(screen.getByText('Saved')).toBeInTheDocument();
  });

  it('runs action callback and dismisses toast', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();

    render(
      <ToastProvider>
        <ToastHarness onAction={onAction} />
      </ToastProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Show toast' }));
    await user.click(screen.getByRole('button', { name: 'Undo' }));

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByText('Project updated successfully.')
    ).not.toBeInTheDocument();
  });

  it('dismisses toast from close button', async () => {
    const user = userEvent.setup();

    render(
      <ToastProvider>
        <ToastHarness />
      </ToastProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Show toast' }));
    await user.click(
      screen.getByRole('button', { name: 'Dismiss notification' })
    );

    expect(
      screen.queryByText('Project updated successfully.')
    ).not.toBeInTheDocument();
  });

  it('dismisses all visible toasts', async () => {
    const user = userEvent.setup();

    render(
      <ToastProvider>
        <ToastHarness />
      </ToastProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Show toast' }));
    await user.click(screen.getByRole('button', { name: 'Dismiss all' }));

    expect(
      screen.queryByText('Project updated successfully.')
    ).not.toBeInTheDocument();
  });

  it('uses incrementing fallback ids when crypto.randomUUID is unavailable', async () => {
    const user = userEvent.setup();

    vi.stubGlobal('crypto', undefined);

    render(
      <ToastProvider>
        <ToastIdHarness
          options={{
            description: 'Fallback id toast',
            duration: 0,
          }}
        />
      </ToastProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Show custom toast' }));

    expect(screen.getByTestId('generated-toast-id')).toHaveTextContent(
      /^toast-\d+$/
    );
  });

  it('applies default info variant and assertive aria-live for error variant', async () => {
    const user = userEvent.setup();

    render(
      <ToastProvider>
        <VariantToastHarness />
      </ToastProvider>
    );

    await user.click(
      screen.getByRole('button', { name: 'Show default toast' })
    );

    const defaultToastOutput = screen
      .getByText('Default info toast')
      .closest('output');

    expect(defaultToastOutput).toHaveAttribute('aria-live', 'polite');

    await user.click(screen.getByRole('button', { name: 'Show error toast' }));

    const errorToastOutput = screen.getByText('Error toast').closest('output');

    expect(errorToastOutput).toHaveAttribute('aria-live', 'assertive');
  });

  it('respects toast limit and removes overflowed items', async () => {
    const user = userEvent.setup();

    render(
      <ToastProvider limit={1}>
        <OverflowToastHarness />
      </ToastProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Show two toasts' }));

    expect(screen.getByText('Second toast')).toBeInTheDocument();
    expect(screen.queryByText('First toast')).not.toBeInTheDocument();
  });

  it('does not auto-dismiss when duration is zero', async () => {
    vi.useFakeTimers();

    render(
      <ToastProvider>
        <ToastHarness autoDuration={0} />
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Show toast' }));

    await act(async () => {
      vi.advanceTimersByTime(5000);
    });

    expect(
      screen.getByText('Project updated successfully.')
    ).toBeInTheDocument();
  });

  it('auto dismisses toast after duration', async () => {
    vi.useFakeTimers();

    render(
      <ToastProvider>
        <ToastHarness autoDuration={1200} />
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Show toast' }));

    expect(
      screen.getByText('Project updated successfully.')
    ).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(1300);
    });

    expect(
      screen.queryByText('Project updated successfully.')
    ).not.toBeInTheDocument();
  });

  it('has no accessibility violations', async () => {
    const user = userEvent.setup();

    render(
      <ToastProvider>
        <ToastHarness />
      </ToastProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Show toast' }));

    const results = await axe(document.body);

    expect(results).toHaveNoViolations();
  });

  it('renders viewport directly in server mode when document is unavailable', () => {
    vi.stubGlobal('document', undefined);

    const markup = renderToString(
      <ToastProvider>
        <div>Server child</div>
      </ToastProvider>
    );

    expect(markup).toContain('Notifications');
    expect(markup).toContain('Server child');
  });
});

it('replaces a repeated id, including timed and persistent updates', ({
  onTestFinished,
}) => {
  onTestFinished(() => {
    vi.useRealTimers();
  });
  vi.useFakeTimers();
  const { result } = renderHook(useToast, {
    wrapper: ({ children }) => (
      <React.StrictMode>
        <ToastProvider limit={2}>{children}</ToastProvider>
      </React.StrictMode>
    ),
  });
  const update = (description: string, duration: number) => {
    act(() => {
      result.current.toast({ id: 'job', description, duration });
    });
  };
  update('Starting', 100);
  act(() => {
    result.current.toast({
      id: '__proto__',
      description: 'Other',
      duration: 300,
    });
  });
  update('Finished', 0);
  expect(screen.queryByText('Starting')).toBeNull();
  expect(screen.getByText('Other')).toBeVisible();
  act(() => {
    vi.advanceTimersByTime(350);
  });
  expect(screen.getByText('Finished')).toBeVisible();
  expect(screen.queryByText('Other')).toBeNull();
  update('Retry', 100);
  act(() => {
    vi.advanceTimersByTime(60);
  });
  update('Restarted', 100);
  act(() => {
    vi.advanceTimersByTime(60);
  });
  expect(screen.queryByText('Retry')).toBeNull();
  expect(screen.getByText('Restarted')).toBeVisible();
  act(() => {
    vi.advanceTimersByTime(40);
  });
  expect(screen.queryByText('Restarted')).toBeNull();
});

it('keeps an action replacement and clears timers on eviction and unmount', ({
  onTestFinished,
}) => {
  vi.useFakeTimers();
  onTestFinished(() => {
    vi.useRealTimers();
  });
  const { result, unmount } = renderHook(useToast, {
    wrapper: ({ children }) => (
      <ToastProvider limit={1}>{children}</ToastProvider>
    ),
  });
  act(() => {
    result.current.toast({ id: 'first', description: 'Old', duration: 500 });
  });
  act(() => {
    result.current.toast({
      id: 'action',
      description: 'Apply',
      action: {
        label: 'Run',
        onClick: () =>
          result.current.toast({
            id: 'action',
            description: 'Completed',
            duration: 0,
          }),
      },
    });
  });
  expect(vi.getTimerCount()).toBe(1);
  fireEvent.click(screen.getByRole('button', { name: 'Run' }));
  expect(screen.getByText('Completed')).toBeVisible();
  expect(vi.getTimerCount()).toBe(0);
  act(() => {
    result.current.toast({ description: 'Last' });
  });
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});

it('evicts excess notifications when the limit drops without restarting survivors', ({
  onTestFinished,
}) => {
  vi.useFakeTimers();
  onTestFinished(() => {
    vi.useRealTimers();
  });
  const view = (limit: number) => (
    <ToastProvider limit={limit}>
      <OverflowToastHarness />
    </ToastProvider>
  );
  const { rerender } = render(view(2));
  fireEvent.click(screen.getByText('Show two toasts'));
  act(() => {
    vi.advanceTimersByTime(4000);
  });
  rerender(view(1));
  expect(screen.queryByText('First toast')).toBeNull();
  expect(screen.getByText('Second toast')).toBeVisible();
  expect(vi.getTimerCount()).toBe(1);
  rerender(view(3));
  expect(screen.queryByText('First toast')).toBeNull();
  act(() => {
    vi.advanceTimersByTime(1000);
  });
  expect(screen.queryByText('Second toast')).toBeNull();
});

it('uses the current limit when a delayed toast arrives after an increase', () => {
  let limit = 1;
  const { result, rerender } = renderHook(useToast, {
    wrapper: ({ children }) => (
      <ToastProvider limit={limit}>{children}</ToastProvider>
    ),
  });
  const delayed = result.current.toast;
  limit = 2;
  rerender();
  act(() => {
    result.current.toast({ description: 'Already visible', duration: 0 });
    delayed({ description: 'Finished later', duration: 0 });
  });
  expect(screen.getByText('Already visible')).toBeVisible();
  expect(screen.getByText('Finished later')).toBeVisible();
});

it('keeps a usable notification queue for an invalid limit', () => {
  const { result } = renderHook(useToast, {
    wrapper: ({ children }) => (
      <ToastProvider limit={Number.NaN}>{children}</ToastProvider>
    ),
  });
  act(() => {
    result.current.toast({ description: 'Available', duration: 0 });
  });
  expect(screen.getByText('Available')).toBeVisible();
});
