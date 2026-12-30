import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { describe, expect, it, vi } from 'vitest';
import Button from '../Button';
import DropdownMenu from '../DropdownMenu';
import Portal from '../utils/Portal';
import Dialog from './index';

describe('Dialog', () => {
  it('throws when trigger is used outside of Dialog', () => {
    expect(() => {
      render(<Dialog.Trigger>Invalid usage</Dialog.Trigger>);
    }).toThrow('Dialog components must be wrapped in <Dialog>');
  });

  it('throws when asChild trigger receives a non-element child', () => {
    expect(() => {
      render(
        <Dialog>
          <Dialog.Trigger asChild>Invalid child</Dialog.Trigger>
        </Dialog>
      );
    }).toThrow(
      'Dialog.Trigger with asChild expects a single valid React element child.'
    );
  });

  it('renders title and content when open', () => {
    render(
      <Dialog open>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Delete item</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>Are you sure?</Dialog.Body>
        </Dialog.Content>
      </Dialog>
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Delete item' })
    ).toBeInTheDocument();
    expect(screen.getByText('Are you sure?')).toBeInTheDocument();
  });

  it('does not render when closed', () => {
    render(
      <Dialog open={false}>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Closed dialog</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>Hidden</Dialog.Body>
        </Dialog.Content>
      </Dialog>
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens from the default native trigger button', async () => {
    const user = userEvent.setup();

    render(
      <Dialog>
        <Dialog.Trigger>Open dialog</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Native trigger dialog</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>Body content</Dialog.Body>
        </Dialog.Content>
      </Dialog>
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Open dialog' }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('does not open when native trigger click is defaultPrevented', async () => {
    const user = userEvent.setup();

    render(
      <Dialog>
        <Dialog.Trigger
          onClick={(event) => {
            event.preventDefault();
          }}
        >
          Prevent native open
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Prevented native dialog</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>Body content</Dialog.Body>
        </Dialog.Content>
      </Dialog>
    );

    await user.click(
      screen.getByRole('button', { name: 'Prevent native open' })
    );

    expect(
      screen.queryByRole('heading', { name: 'Prevented native dialog' })
    ).not.toBeInTheDocument();
  });

  it('handles open transitions when activeElement is not an HTMLElement', () => {
    const hadOwnActiveElement = Object.hasOwn(document, 'activeElement');
    const ownDescriptor = hadOwnActiveElement
      ? Object.getOwnPropertyDescriptor(document, 'activeElement')
      : undefined;

    Object.defineProperty(document, 'activeElement', {
      configurable: true,
      get: () => null,
    });

    try {
      render(
        <Dialog open>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>No active element dialog</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>Body content</Dialog.Body>
          </Dialog.Content>
        </Dialog>
      );

      expect(screen.getByRole('dialog')).toBeInTheDocument();
    } finally {
      if (hadOwnActiveElement && ownDescriptor) {
        Object.defineProperty(document, 'activeElement', ownDescriptor);
      } else {
        delete (document as { activeElement?: Element | null }).activeElement;
      }
    }
  });

  it('does not open when asChild trigger click is defaultPrevented', async () => {
    const user = userEvent.setup();

    render(
      <Dialog>
        <Dialog.Trigger asChild>
          <Button
            onClick={(event) => {
              event.preventDefault();
            }}
          >
            Prevent open
          </Button>
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Prevented dialog</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>Body content</Dialog.Body>
        </Dialog.Content>
      </Dialog>
    );

    await user.click(screen.getByRole('button', { name: 'Prevent open' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('calls onOpenChange when close button is clicked', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    render(
      <Dialog open onOpenChange={onOpenChange}>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Close action</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>Body</Dialog.Body>
        </Dialog.Content>
      </Dialog>
    );

    await user.click(screen.getByRole('button', { name: 'Close dialog' }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('uses showModal when available', () => {
    const originalShowModal = HTMLDialogElement.prototype.showModal;
    const showModalSpy = vi.fn(function mockedShowModal(
      this: HTMLDialogElement
    ) {
      this.setAttribute('open', '');
    });

    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value: showModalSpy,
    });

    try {
      render(
        <Dialog open>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Show modal branch</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>Body</Dialog.Body>
          </Dialog.Content>
        </Dialog>
      );

      expect(showModalSpy).toHaveBeenCalled();
    } finally {
      if (originalShowModal) {
        Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
          configurable: true,
          value: originalShowModal,
        });
      } else {
        delete (HTMLDialogElement.prototype as { showModal?: unknown })
          .showModal;
      }
    }
  });

  it('handles cancel and close events from the native dialog element', () => {
    const onOpenChange = vi.fn();

    render(
      <Dialog open onOpenChange={onOpenChange}>
        <Dialog.Content closeOnEscape={false}>
          <Dialog.Header>
            <Dialog.Title>Cancel and close events</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>Body</Dialog.Body>
        </Dialog.Content>
      </Dialog>
    );

    const dialog = screen.getByRole('dialog');
    const cancelEvent = new Event('cancel', {
      bubbles: true,
      cancelable: true,
    });

    fireEvent(dialog, cancelEvent);
    expect(cancelEvent.defaultPrevented).toBe(true);

    dialog.removeAttribute('open');
    fireEvent(dialog, new Event('close', { bubbles: true }));
    expect(dialog).toHaveAttribute('open');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('requests a controlled close without letting native cancel preempt the owner', () => {
    render(
      <Dialog open>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Cancelable by escape</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>Body</Dialog.Body>
        </Dialog.Content>
      </Dialog>
    );

    const dialog = screen.getByRole('dialog');
    const cancelEvent = new Event('cancel', {
      bubbles: true,
      cancelable: true,
    });

    fireEvent(dialog, cancelEvent);

    expect(cancelEvent.defaultPrevented).toBe(true);
    expect(dialog).toHaveAttribute('open');
  });

  it('calls onOpenChange when clicking overlay backdrop', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    render(
      <Dialog open onOpenChange={onOpenChange}>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Backdrop close</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>Body</Dialog.Body>
        </Dialog.Content>
      </Dialog>
    );

    await user.click(screen.getByRole('dialog'));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('does not close from overlay when closeOnOverlayClick is false', async () => {
    const onOpenChange = vi.fn();
    const user = userEvent.setup();

    render(
      <Dialog open onOpenChange={onOpenChange}>
        <Dialog.Content closeOnOverlayClick={false}>
          <Dialog.Header>
            <Dialog.Title>No overlay close</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>Body</Dialog.Body>
        </Dialog.Content>
      </Dialog>
    );

    await user.click(document.body);

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('uses dialog.close when available while transitioning to closed state', () => {
    const closeSpy = vi.fn();

    const { rerender } = render(
      <Dialog open>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Close function path</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>Body</Dialog.Body>
        </Dialog.Content>
      </Dialog>
    );

    const dialog = screen.getByRole('dialog');

    Object.defineProperty(dialog, 'open', {
      configurable: true,
      writable: true,
      value: true,
    });
    Object.defineProperty(dialog, 'close', {
      configurable: true,
      value: closeSpy,
    });

    rerender(
      <Dialog open={false}>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Close function path</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>Body</Dialog.Body>
        </Dialog.Content>
      </Dialog>
    );

    expect(closeSpy).toHaveBeenCalled();
  });

  it('falls back to removing open attribute when close is unavailable', () => {
    const { rerender } = render(
      <Dialog open>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Close fallback path</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>Body</Dialog.Body>
        </Dialog.Content>
      </Dialog>
    );

    const dialog = screen.getByRole('dialog');

    dialog.setAttribute('open', '');
    Object.defineProperty(dialog, 'open', {
      configurable: true,
      writable: true,
      value: false,
    });
    Object.defineProperty(dialog, 'close', {
      configurable: true,
      value: undefined,
    });

    rerender(
      <Dialog open={false}>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Close fallback path</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>Body</Dialog.Body>
        </Dialog.Content>
      </Dialog>
    );

    expect(dialog.hasAttribute('open')).toBe(false);
  });

  it('cleans up close timeout when reopened before transition ends', () => {
    vi.useFakeTimers();

    try {
      const { rerender } = render(
        <Dialog open>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Timer cleanup</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>Body</Dialog.Body>
          </Dialog.Content>
        </Dialog>
      );

      rerender(
        <Dialog open={false}>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Timer cleanup</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>Body</Dialog.Body>
          </Dialog.Content>
        </Dialog>
      );

      rerender(
        <Dialog open>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Timer cleanup</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>Body</Dialog.Body>
          </Dialog.Content>
        </Dialog>
      );

      act(() => {
        vi.advanceTimersByTime(300);
      });

      expect(screen.getByRole('dialog')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('ignores native close events while controlled open state is false', () => {
    const onOpenChange = vi.fn();

    vi.useFakeTimers();

    try {
      const { rerender } = render(
        <Dialog open onOpenChange={onOpenChange}>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Controlled close ignore</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>Body</Dialog.Body>
          </Dialog.Content>
        </Dialog>
      );

      rerender(
        <Dialog open={false} onOpenChange={onOpenChange}>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Controlled close ignore</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>Body</Dialog.Body>
          </Dialog.Content>
        </Dialog>
      );

      const dialog = document.querySelector('dialog');

      expect(dialog).not.toBeNull();
      fireEvent(
        dialog as HTMLDialogElement,
        new Event('close', { bubbles: true })
      );
      expect(onOpenChange).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(300);
      });

      expect(document.querySelector('dialog')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('skips open and close calls when the native dialog state already matches', () => {
    let nativeOpenState = true;
    const openDescriptor = Object.getOwnPropertyDescriptor(
      HTMLDialogElement.prototype,
      'open'
    );
    const showModalDescriptor = Object.getOwnPropertyDescriptor(
      HTMLDialogElement.prototype,
      'showModal'
    );
    const closeDescriptor = Object.getOwnPropertyDescriptor(
      HTMLDialogElement.prototype,
      'close'
    );
    const showModalSpy = vi.fn();
    const closeSpy = vi.fn();

    vi.useFakeTimers();
    Object.defineProperty(HTMLDialogElement.prototype, 'open', {
      configurable: true,
      get: () => nativeOpenState,
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value: showModalSpy,
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value: closeSpy,
    });

    try {
      const { rerender } = render(
        <Dialog open>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Native state match</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>Body</Dialog.Body>
          </Dialog.Content>
        </Dialog>
      );

      expect(showModalSpy).not.toHaveBeenCalled();

      nativeOpenState = false;

      rerender(
        <Dialog open={false}>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Native state match</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>Body</Dialog.Body>
          </Dialog.Content>
        </Dialog>
      );

      expect(closeSpy).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(300);
      });

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    } finally {
      if (openDescriptor) {
        Object.defineProperty(
          HTMLDialogElement.prototype,
          'open',
          openDescriptor
        );
      }

      if (showModalDescriptor) {
        Object.defineProperty(
          HTMLDialogElement.prototype,
          'showModal',
          showModalDescriptor
        );
      } else {
        delete (HTMLDialogElement.prototype as { showModal?: unknown })
          .showModal;
      }

      if (closeDescriptor) {
        Object.defineProperty(
          HTMLDialogElement.prototype,
          'close',
          closeDescriptor
        );
      } else {
        Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
      }

      vi.useRealTimers();
    }
  });

  it('renders the footer compound component', () => {
    render(
      <Dialog open>
        <Dialog.Content>
          <Dialog.Footer data-testid='dialog-footer'>
            Footer actions
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog>
    );

    expect(screen.getByTestId('dialog-footer')).toHaveTextContent(
      'Footer actions'
    );
  });

  it('closes on Escape key when enabled', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    render(
      <Dialog open onOpenChange={onOpenChange}>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Escape close</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>Body</Dialog.Body>
        </Dialog.Content>
      </Dialog>
    );

    await user.keyboard('{Escape}');

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('ignores non-Escape keys in the fallback document keydown handler', () => {
    const onOpenChange = vi.fn();
    const showModalDescriptor = Object.getOwnPropertyDescriptor(
      HTMLDialogElement.prototype,
      'showModal'
    );

    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value: undefined,
    });

    try {
      render(
        <Dialog open onOpenChange={onOpenChange}>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Fallback keydown</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>Body</Dialog.Body>
          </Dialog.Content>
        </Dialog>
      );

      fireEvent.keyDown(document, { key: 'Enter' });

      expect(onOpenChange).not.toHaveBeenCalled();
    } finally {
      if (showModalDescriptor) {
        Object.defineProperty(
          HTMLDialogElement.prototype,
          'showModal',
          showModalDescriptor
        );
      } else {
        delete (HTMLDialogElement.prototype as { showModal?: unknown })
          .showModal;
      }
    }
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <Dialog open>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>A11y dialog</Dialog.Title>
            <Dialog.Description>Optional description</Dialog.Description>
          </Dialog.Header>
          <Dialog.Body>Body content</Dialog.Body>
        </Dialog.Content>
      </Dialog>
    );

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('does not reference a missing description by default', () => {
    render(
      <Dialog defaultOpen>
        <Dialog.Content>
          <Dialog.Title>Dialog title</Dialog.Title>
        </Dialog.Content>
      </Dialog>
    );

    expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-describedby');
  });
});

it('keeps the dialog open until accepted and ignores a stale native close after reopening', () => {
  const change = vi.fn();
  const view = (open: boolean) => (
    <Dialog open={open} onOpenChange={change}>
      <Dialog.Trigger>Open</Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Title>Owner</Dialog.Title>
      </Dialog.Content>
    </Dialog>
  );
  const { rerender } = render(view(true));
  const dialog = screen.getByRole('dialog');
  fireEvent(dialog, new Event('cancel', { cancelable: true }));
  expect(change).toHaveBeenCalledExactlyOnceWith(false);
  expect(screen.getByText('Open')).toHaveAttribute('aria-expanded', 'true');
  rerender(view(false));
  expect(dialog).not.toHaveAttribute('open');
  rerender(view(true));
  fireEvent(dialog, new Event('close'));
  expect(change).toHaveBeenCalledTimes(1);
  expect(dialog).toHaveAttribute('open');
});

it('releases an open menu and restores focus before the dialog exit animation ends', async () => {
  const menuChange = vi.fn();
  const view = (open: boolean) => (
    <Dialog open={open}>
      <Dialog.Trigger>Settings</Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Title>Preferences</Dialog.Title>
        <DropdownMenu defaultOpen onOpenChange={menuChange}>
          <DropdownMenu.Trigger>Pick</DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.Item>Blue</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu>
      </Dialog.Content>
    </Dialog>
  );
  const { rerender } = render(view(false));
  const trigger = screen.getByText('Settings');
  trigger.focus();
  rerender(view(true));
  await waitFor(() => expect(screen.getByText('Blue')).toHaveFocus());
  rerender(view(false));
  expect(document.querySelector('dialog')).not.toHaveAttribute('open');
  expect(document.querySelector('[role=menu]')).toBeNull();
  expect(trigger.closest('[inert]')).toBeNull();
  expect(trigger).toHaveFocus();
  fireEvent.keyDown(trigger, { key: 'Escape' });
  expect(menuChange).not.toHaveBeenCalled();
});

it('mounts descendant portals directly under the nearest dialog', () => {
  const { unmount } = render(
    <Dialog defaultOpen>
      <Dialog.Content>
        <Dialog.Title>Settings</Dialog.Title>
        <Portal>
          <button type='button'>Choice</button>
        </Portal>
      </Dialog.Content>
    </Dialog>
  );
  expect(screen.getByText('Choice').parentElement?.parentElement).toBe(
    screen.getByRole('dialog')
  );
  unmount();
  expect(document.querySelector('[data-frey-portal]')).toBeNull();
});

it('connects a default-open menu to its dialog before isolating and focusing', async () => {
  render(
    <Dialog defaultOpen>
      <Dialog.Content>
        <Dialog.Title>Settings</Dialog.Title>
        <DropdownMenu defaultOpen initialFocus='selected'>
          <DropdownMenu.Trigger>Pick</DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.RadioGroup
              aria-label='Theme'
              value='dark'
              onValueChange={vi.fn()}
            >
              <DropdownMenu.RadioItem value='light'>
                Light
              </DropdownMenu.RadioItem>
              <DropdownMenu.RadioItem value='dark'>Dark</DropdownMenu.RadioItem>
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Content>
        </DropdownMenu>
      </Dialog.Content>
    </Dialog>
  );
  const selected = await screen.findByRole('menuitemradio', { name: 'Dark' });
  expect(selected.closest('dialog')).toBeInTheDocument();
  expect(selected.closest('[inert]')).toBeNull();
  expect(selected).toHaveFocus();
  selected.hidden = true;
  await waitFor(() => expect(screen.getByText('Light')).toHaveFocus());
});

it.each([true, false])(
  'handles nested cancel only in the child (closeOnEscape=%s)',
  (closeOnEscape) => {
    const parent = vi.fn();
    const child = vi.fn();
    render(
      <Dialog open onOpenChange={parent}>
        <Dialog.Content>
          <Dialog.Title>Parent</Dialog.Title>
          <Dialog open onOpenChange={child}>
            <Dialog.Content closeOnEscape={closeOnEscape}>
              <Dialog.Title>Child</Dialog.Title>
            </Dialog.Content>
          </Dialog>
        </Dialog.Content>
      </Dialog>
    );
    const dialog = screen.getByRole('dialog', { name: 'Child' });
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(child).toHaveBeenCalledTimes(closeOnEscape ? 1 : 0);
    fireEvent(dialog, new Event('close'));
    expect(parent).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Parent' })).toHaveAttribute(
      'open'
    );
  }
);

it('restores the original body overflow after the last fallback dialog unmounts', () => {
  const original = document.body.style.overflow;
  const descriptor = Object.getOwnPropertyDescriptor(
    HTMLDialogElement.prototype,
    'showModal'
  );
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value: undefined,
  });
  document.body.style.overflow = 'auto';
  try {
    const view = (first: boolean) => (
      <>
        {first && (
          <Dialog open>
            <Dialog.Content>
              <Dialog.Title>First</Dialog.Title>
            </Dialog.Content>
          </Dialog>
        )}
        <Dialog open>
          <Dialog.Content>
            <Dialog.Title>Second</Dialog.Title>
          </Dialog.Content>
        </Dialog>
      </>
    );
    const { rerender, unmount } = render(view(true));
    expect(document.body.style.overflow).toBe('hidden');
    rerender(view(false));
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('auto');
  } finally {
    document.body.style.overflow = original;
    if (descriptor)
      Object.defineProperty(
        HTMLDialogElement.prototype,
        'showModal',
        descriptor
      );
    else
      delete (HTMLDialogElement.prototype as { showModal?: unknown }).showModal;
  }
});
