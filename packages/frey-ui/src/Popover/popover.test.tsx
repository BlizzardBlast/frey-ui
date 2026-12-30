import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { createRef, useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import Button from '../Button';
import Combobox from '../Combobox';
import ThemeProvider from '../ThemeProvider';
import { createMockRect } from '../utils/testUtils';
import Popover from './index';

function InitialFocusPopover(): React.JSX.Element {
  const initialFocusRef = useRef<HTMLButtonElement>(null);

  return (
    <Popover>
      <Popover.Trigger>Open focused popover</Popover.Trigger>
      <Popover.Content initialFocusRef={initialFocusRef}>
        <button type='button'>First action</button>
        <button ref={initialFocusRef} type='button'>
          Preferred action
        </button>
      </Popover.Content>
    </Popover>
  );
}

describe('Popover', () => {
  it('throws when a compound child is rendered outside Popover', () => {
    expect(() => {
      render(<Popover.Content>Invalid usage</Popover.Content>);
    }).toThrow('Popover components must be wrapped in <Popover>');
  });

  it('toggles content from default native trigger button', async () => {
    const user = userEvent.setup();

    render(
      <Popover>
        <Popover.Trigger>Open details</Popover.Trigger>
        <Popover.Content>
          <p>Popover body</p>
        </Popover.Content>
      </Popover>
    );

    await user.click(screen.getByRole('button', { name: 'Open details' }));

    expect(screen.getByText('Popover body')).toBeInTheDocument();
  });

  it('does not open when asChild trigger click is defaultPrevented', async () => {
    const user = userEvent.setup();

    render(
      <Popover>
        <Popover.Trigger asChild>
          <Button
            onClick={(event) => {
              event.preventDefault();
            }}
          >
            Prevent popover
          </Button>
        </Popover.Trigger>
        <Popover.Content>Content</Popover.Content>
      </Popover>
    );

    await user.click(screen.getByRole('button', { name: 'Prevent popover' }));

    expect(screen.queryByText('Content')).not.toBeInTheDocument();
  });

  it('does not open when native trigger click is defaultPrevented', async () => {
    const user = userEvent.setup();

    render(
      <Popover>
        <Popover.Trigger
          onClick={(event) => {
            event.preventDefault();
          }}
        >
          Prevent native open
        </Popover.Trigger>
        <Popover.Content>Native content</Popover.Content>
      </Popover>
    );

    await user.click(
      screen.getByRole('button', { name: 'Prevent native open' })
    );

    expect(screen.queryByText('Native content')).not.toBeInTheDocument();
  });

  it('throws when asChild trigger receives a non-element child', () => {
    expect(() => {
      render(
        <Popover>
          <Popover.Trigger asChild>Invalid trigger child</Popover.Trigger>
        </Popover>
      );
    }).toThrow(
      'Popover.Trigger with asChild expects a single valid React element child.'
    );
  });

  it('closes when clicking outside by default', async () => {
    const user = userEvent.setup();

    render(
      <div>
        <button type='button'>Outside</button>
        <Popover>
          <Popover.Trigger asChild>
            <Button>Open popover</Button>
          </Popover.Trigger>
          <Popover.Content>Content</Popover.Content>
        </Popover>
      </div>
    );

    await user.click(screen.getByRole('button', { name: 'Open popover' }));
    expect(screen.getByText('Content')).toBeInTheDocument();

    await user.click(screen.getByText('Outside'));
    expect(screen.queryByText('Content')).not.toBeInTheDocument();
  });

  it('does not close when clicking on content', async () => {
    const user = userEvent.setup();

    render(
      <Popover>
        <Popover.Trigger asChild>
          <Button>Open popover</Button>
        </Popover.Trigger>
        <Popover.Content>Content</Popover.Content>
      </Popover>
    );

    await user.click(screen.getByRole('button', { name: 'Open popover' }));
    await user.click(screen.getByText('Content'));

    expect(screen.getByText('Content')).toBeInTheDocument();
  });

  it('does not close on outside click when disabled', async () => {
    const user = userEvent.setup();

    render(
      <div>
        <button type='button'>Outside</button>
        <Popover closeOnOutsideClick={false}>
          <Popover.Trigger asChild>
            <Button>Persistent popover</Button>
          </Popover.Trigger>
          <Popover.Content>Content</Popover.Content>
        </Popover>
      </div>
    );

    await user.click(
      screen.getByRole('button', { name: 'Persistent popover' })
    );
    await user.click(screen.getByText('Outside'));

    expect(screen.getByText('Content')).toBeInTheDocument();
  });

  it('does not close on Escape when disabled', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    render(
      <Popover open onOpenChange={onOpenChange} closeOnEscape={false}>
        <Popover.Trigger>Persistent popover</Popover.Trigger>
        <Popover.Content>Content</Popover.Content>
      </Popover>
    );

    await user.keyboard('{Escape}');

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('closes on Escape key', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    render(
      <Popover open onOpenChange={onOpenChange}>
        <Popover.Trigger asChild>
          <Button>Open popover</Button>
        </Popover.Trigger>
        <Popover.Content>Content</Popover.Content>
      </Popover>
    );

    await user.keyboard('{Escape}');

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('traps keyboard focus within popover content when open', async () => {
    const user = userEvent.setup();

    render(
      <div>
        <button type='button'>Outside</button>
        <Popover>
          <Popover.Trigger>Open popover</Popover.Trigger>
          <Popover.Content>
            <button type='button'>First action</button>
            <button type='button'>Second action</button>
          </Popover.Content>
        </Popover>
      </div>
    );

    await user.click(screen.getByRole('button', { name: 'Open popover' }));

    const firstAction = screen.getByRole('button', { name: 'First action' });
    const secondAction = screen.getByRole('button', { name: 'Second action' });
    const outside = screen.getByText('Outside');

    await waitFor(() => {
      expect(firstAction).toHaveFocus();
    });

    await user.tab();
    expect(secondAction).toHaveFocus();

    await user.tab();
    expect(outside).not.toHaveFocus();
    expect(screen.getByText('First action')).toBeInTheDocument();
  });

  it('can move initial focus to a consumer-provided element ref', async () => {
    const user = userEvent.setup();
    render(<InitialFocusPopover />);

    await user.click(
      screen.getByRole('button', { name: 'Open focused popover' })
    );

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Preferred action' })
      ).toHaveFocus();
    });
  });

  it('applies ThemeProvider theme attributes to the portal container', async () => {
    const user = userEvent.setup();

    render(
      <ThemeProvider theme='dark' highContrast>
        <Popover>
          <Popover.Trigger>Open themed popover</Popover.Trigger>
          <Popover.Content>Themed content</Popover.Content>
        </Popover>
      </ThemeProvider>
    );

    await user.click(
      screen.getByRole('button', { name: 'Open themed popover' })
    );

    const content = screen.getByText('Themed content');
    const portalContainer = content.closest('[data-frey-portal="true"]');

    expect(portalContainer).toHaveClass('frey-theme-provider');
    expect(portalContainer).toHaveAttribute('data-frey-theme', 'dark');
    expect(portalContainer).toHaveAttribute('data-frey-high-contrast', 'true');
  });

  it('returns focus to trigger after closing with Escape', async () => {
    const user = userEvent.setup();

    render(
      <Popover>
        <Popover.Trigger>Open details</Popover.Trigger>
        <Popover.Content>
          <button type='button'>Focusable action</button>
        </Popover.Content>
      </Popover>
    );

    const trigger = screen.getByRole('button', { name: 'Open details' });

    await user.click(trigger);
    await user.keyboard('{Escape}');

    await waitFor(() => {
      expect(trigger).toHaveFocus();
    });
  });

  it('supports translated guard labels without forwarding them to the content', () => {
    vi.stubGlobal('CSS', { supports: () => true });
    const vendor = vi
      .spyOn(window.navigator, 'vendor', 'get')
      .mockReturnValue('Apple Computer, Inc.');
    try {
      render(
        <Popover defaultOpen>
          <Popover.Trigger>Details</Popover.Trigger>
          <Popover.Content
            firstControlLabel='Premier contrôle'
            lastControlLabel='Dernier contrôle'
          >
            Options
          </Popover.Content>
        </Popover>
      );
      expect(
        screen.getByRole('button', { name: 'Dernier contrôle' })
      ).toHaveAttribute('data-frey-focus-guard', 'before');
      expect(
        screen.getByRole('button', { name: 'Premier contrôle' })
      ).toHaveAttribute('data-frey-focus-guard', 'after');
      expect(screen.getByText('Options')).not.toHaveAttribute(
        'firstControlLabel'
      );
    } finally {
      vendor.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it('keeps controlled state source-of-truth with no local drift', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <Popover open={false} onOpenChange={onOpenChange}>
        <Popover.Trigger>Controlled trigger</Popover.Trigger>
        <Popover.Content>Controlled content</Popover.Content>
      </Popover>
    );

    await user.click(
      screen.getByRole('button', { name: 'Controlled trigger' })
    );
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByText('Controlled content')).not.toBeInTheDocument();

    rerender(
      <Popover open onOpenChange={onOpenChange}>
        <Popover.Trigger>Controlled trigger</Popover.Trigger>
        <Popover.Content>Controlled content</Popover.Content>
      </Popover>
    );
    expect(screen.getByText('Controlled content')).toBeInTheDocument();
  });

  it('forwards refs and preserves consumer content attributes and styles', async () => {
    const triggerRef = createRef<HTMLElement>();
    const contentRef = createRef<HTMLDivElement>();

    render(
      <Popover defaultOpen>
        <Popover.Trigger ref={triggerRef}>Ref trigger</Popover.Trigger>
        <Popover.Content
          ref={contentRef}
          data-consumer-attribute='preserved'
          style={{ left: 21, top: 42 }}
        >
          Ref content
        </Popover.Content>
      </Popover>
    );

    await waitFor(() => expect(contentRef.current).toHaveFocus());
    expect(contentRef.current).toBeInstanceOf(HTMLDivElement);
    expect(triggerRef.current).toBeInstanceOf(HTMLButtonElement);
    expect(triggerRef.current).toHaveTextContent('Ref trigger');
    expect(contentRef.current).toHaveAttribute(
      'data-consumer-attribute',
      'preserved'
    );
    expect(contentRef.current).toHaveAttribute('tabindex', '-1');
    expect(contentRef.current).toHaveStyle({ left: '21px', top: '42px' });
  });

  it('applies modal semantics only to dialog roles when the consumer sets a role', () => {
    const view = (role: 'alertdialog' | 'region') => (
      <Popover defaultOpen>
        <Popover.Trigger>Details</Popover.Trigger>
        <Popover.Content role={role}>Review the changes</Popover.Content>
      </Popover>
    );
    const { rerender } = render(view('alertdialog'));
    expect(
      screen.getByRole('alertdialog', { name: 'Details' })
    ).toHaveAttribute('aria-modal', 'true');
    rerender(view('region'));
    expect(screen.getByRole('region', { name: 'Details' })).not.toHaveAttribute(
      'aria-modal'
    );
  });

  it('hides outside content from assistive technology and restores prior state', async () => {
    const outside = document.createElement('button');
    outside.setAttribute('aria-hidden', 'false');
    outside.textContent = 'Outside';
    const liveRegion = document.createElement('div');
    liveRegion.setAttribute('aria-live', 'polite');
    liveRegion.textContent = 'Announcements';
    document.body.append(outside, liveRegion);
    const { rerender } = render(
      <Popover open>
        <Popover.Trigger>Open</Popover.Trigger>
        <Popover.Content>Modal content</Popover.Content>
      </Popover>
    );

    await waitFor(() => expect(outside).toHaveAttribute('inert'));
    expect(outside).toHaveAttribute(
      'aria-hidden',
      'inert' in document.body ? 'false' : 'true'
    );
    expect(liveRegion.closest('[inert], [aria-hidden="true"]')).toBeNull();

    rerender(
      <Popover open={false}>
        <Popover.Trigger>Open</Popover.Trigger>
        <Popover.Content>Modal content</Popover.Content>
      </Popover>
    );
    expect(outside).not.toHaveAttribute('inert');
    expect(outside).toHaveAttribute('aria-hidden', 'false');

    outside.remove();
    liveRegion.remove();
  });

  it('flips from bottom to top when there is not enough viewport space', async () => {
    const user = userEvent.setup();
    const triggerRect = createMockRect({
      x: 120,
      y: 190,
      width: 80,
      height: 24,
    });
    const contentRect = createMockRect({
      width: 180,
      height: 100,
    });
    const rectSpy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function getBoundingClientRectMock(
        this: HTMLElement
      ) {
        if (this.tagName === 'BUTTON' && this.textContent?.includes('Flip')) {
          return triggerRect;
        }

        const id = this.getAttribute('id');
        if (id?.endsWith('-content')) {
          return contentRect;
        }

        return createMockRect({});
      });
    const originalInnerHeight = globalThis.innerHeight;
    Object.defineProperty(globalThis, 'innerHeight', {
      configurable: true,
      value: 240,
    });

    try {
      render(
        <Popover placement='bottom' offset={8}>
          <Popover.Trigger>Flip</Popover.Trigger>
          <Popover.Content>Flipped content</Popover.Content>
        </Popover>
      );

      await user.click(screen.getByRole('button', { name: 'Flip' }));

      const content = screen.getByText('Flipped content');

      await waitFor(() => {
        const top = Number.parseFloat(content.style.top);
        expect(top).toBeCloseTo(82, 0);
      });
    } finally {
      rectSpy.mockRestore();
      Object.defineProperty(globalThis, 'innerHeight', {
        configurable: true,
        value: originalInnerHeight,
      });
    }
  });

  it('has no accessibility violations', async () => {
    const user = userEvent.setup();

    render(
      <Popover>
        <Popover.Trigger asChild>
          <Button>Open popover</Button>
        </Popover.Trigger>
        <Popover.Content>
          <button type='button'>A11y action</button>
        </Popover.Content>
      </Popover>
    );

    await user.click(screen.getByRole('button', { name: 'Open popover' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'A11y action' })).toHaveFocus();
    });

    const popoverContent = screen.getByRole('button', {
      name: 'A11y action',
    }).parentElement;

    expect(popoverContent).not.toBeNull();

    const results = await axe(popoverContent as HTMLElement);

    expect(results).toHaveNoViolations();
  });
});

it('closes a no-results list and its containing popover on separate Escape presses', async () => {
  const user = userEvent.setup();
  render(
    <Popover defaultOpen>
      <Popover.Trigger>Search</Popover.Trigger>
      <Popover.Content aria-label='Picker'>
        <Combobox label='Find' options={[]} />
      </Popover.Content>
    </Popover>
  );
  const input = screen.getByRole('combobox');
  await user.click(input);
  expect(screen.getByText('No results found')).toBeInTheDocument();
  await user.keyboard('{Escape}');
  expect(screen.queryByText('No results found')).toBeNull();
  expect(input).toHaveFocus();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('combobox')).toBeNull();
  expect(screen.getByText('Search')).toHaveFocus();
});

it('links custom popup and slotted trigger IDs without overriding an explicit name', () => {
  const view = (name?: string) => (
    <Popover defaultOpen>
      <Popover.Trigger asChild>
        <button id='settings' type='button'>
          Settings
        </button>
      </Popover.Trigger>
      <Popover.Content id='panel' aria-label={name}>
        Preferences
      </Popover.Content>
    </Popover>
  );
  const { rerender } = render(view());
  const panel = screen.getByRole('dialog', { name: 'Settings' });
  expect(panel).toHaveAttribute('aria-modal', 'true');
  expect(screen.getByText('Settings')).toHaveAttribute(
    'aria-controls',
    'panel'
  );
  rerender(view('Workspace preferences'));
  expect(panel).toHaveAccessibleName('Workspace preferences');
});
