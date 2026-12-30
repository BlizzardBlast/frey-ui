import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import Button from '../Button';
import { createMockRect } from '../utils/testUtils';
import DropdownMenu from './index';

function InkMenu({ onChange }: Readonly<{ onChange: (ink: string) => void }>) {
  const [ink, setInk] = useState('Black');
  return (
    <DropdownMenu initialFocus='selected'>
      <DropdownMenu.Trigger>Choose ink</DropdownMenu.Trigger>
      <DropdownMenu.Content aria-label='Poster ink'>
        <DropdownMenu.RadioGroup
          aria-label='Ink color'
          value={ink}
          onValueChange={(next) => {
            onChange(next);
            setInk(next);
          }}
        >
          {['Black', 'Cobalt', 'Vermilion'].map((color) => (
            <DropdownMenu.RadioItem key={color} value={color}>
              {color}
            </DropdownMenu.RadioItem>
          ))}
        </DropdownMenu.RadioGroup>
      </DropdownMenu.Content>
    </DropdownMenu>
  );
}

const choice = (name: string) => screen.getByRole('menuitemradio', { name });

describe('DropdownMenu radio choices', () => {
  it.each(['{Enter}', ' '])(
    'separates navigation from selection and activates once with %s',
    async (key) => {
      const user = userEvent.setup();
      const change = vi.fn();
      render(
        <StrictMode>
          <InkMenu onChange={change} />
        </StrictMode>
      );
      const trigger = screen.getByRole('button', { name: 'Choose ink' });
      await user.click(trigger);
      await user.click(choice('Vermilion'));
      expect(trigger).toHaveFocus();
      expect(change.mock.calls).toEqual([['Vermilion']]);

      await user.keyboard('{Enter}');
      expect(choice('Vermilion')).toHaveFocus();
      expect(choice('Vermilion')).toBeChecked();
      expect(choice('Black')).toHaveAttribute('aria-checked', 'false');
      await user.keyboard('{ArrowUp}');
      expect(choice('Cobalt')).toHaveFocus();
      expect(choice('Cobalt')).not.toBeChecked();
      expect(choice('Vermilion')).toBeChecked();
      await user.keyboard('{Escape}');
      expect(trigger).toHaveFocus();
      await user.keyboard(' ');
      expect(choice('Vermilion')).toHaveFocus();
      await user.keyboard(`{ArrowUp}${key}`);
      expect(trigger).toHaveFocus();
      await user.click(trigger);
      expect(choice('Cobalt')).toHaveFocus();
      expect(choice('Cobalt')).toBeChecked();
      await user.keyboard(key);
      expect(screen.queryByRole('menu')).toBeNull();
      expect(trigger).toHaveFocus();
      expect(change.mock.calls).toEqual([['Vermilion'], ['Cobalt']]);
    }
  );

  it('takes the latest controlled selection only at opening, scoped by group and DOM order', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onSelect = vi.fn();
    const onClick = vi.fn();
    const groupRef = createRef<HTMLDivElement>();
    const itemRef = createRef<HTMLButtonElement>();
    const menu = (
      open: boolean,
      value: string,
      initialFocus: 'first' | 'selected' = 'selected'
    ) => (
      <DropdownMenu open={open} initialFocus={initialFocus}>
        <DropdownMenu.Trigger>Options</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item>Reset</DropdownMenu.Item>
          <DropdownMenu.RadioGroup
            aria-label='Ink'
            ref={groupRef}
            value={value}
            onValueChange={onValueChange}
          >
            <DropdownMenu.RadioItem
              value='red'
              ref={itemRef}
              onSelect={onSelect}
              onClick={onClick}
            >
              Red ink
            </DropdownMenu.RadioItem>
            <DropdownMenu.RadioItem value='blue'>
              Blue ink
            </DropdownMenu.RadioItem>
          </DropdownMenu.RadioGroup>
          <DropdownMenu.RadioGroup
            aria-label='Paper'
            value='red'
            onValueChange={onValueChange}
          >
            <DropdownMenu.RadioItem value='red'>
              Red paper
            </DropdownMenu.RadioItem>
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu>
    );
    const { rerender } = render(menu(false, 'red'));
    rerender(menu(false, 'blue'));
    rerender(menu(true, 'blue'));
    await waitFor(() => expect(choice('Blue ink')).toHaveFocus());
    expect(groupRef.current).toBe(screen.getByRole('group', { name: 'Ink' }));
    expect(itemRef.current).toBe(choice('Red ink'));
    expect(choice('Red paper')).toBeChecked();
    await user.keyboard('{End}');
    rerender(menu(true, 'red', 'first'));
    expect(choice('Red paper')).toHaveFocus();
    expect(choice('Red ink')).toBeChecked();
    expect(choice('Blue ink')).not.toBeChecked();
    await user.click(choice('Red ink'));
    expect(onClick).toHaveBeenCalledOnce();
    expect(onSelect).toHaveBeenCalledOnce();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(choice('Red ink')).toHaveFocus();
    rerender(menu(false, 'red'));
    expect(screen.getByText('Options')).toHaveFocus();
  });

  it.each(['disabled', 'missing', 'default'])(
    'starts on an enabled action for the %s fallback',
    async (value) => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(
        <DropdownMenu
          defaultOpen
          initialFocus={value === 'default' ? undefined : 'selected'}
        >
          <DropdownMenu.Trigger>Options</DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.Item disabled>Unavailable</DropdownMenu.Item>
            <DropdownMenu.Item>Reset</DropdownMenu.Item>
            <DropdownMenu.RadioGroup
              aria-label='Color'
              value={value}
              onValueChange={onValueChange}
            >
              <DropdownMenu.RadioItem value='disabled' disabled>
                Disabled
              </DropdownMenu.RadioItem>
              <DropdownMenu.RadioItem value='default'>
                Default
              </DropdownMenu.RadioItem>
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Content>
        </DropdownMenu>
      );
      await waitFor(() => expect(screen.getByText('Reset')).toHaveFocus());
      await user.keyboard('{ArrowDown}');
      expect(choice('Default')).toHaveFocus();
      await user.keyboard('{Home}');
      expect(screen.getByText('Reset')).toHaveFocus();
      await user.click(choice('Disabled'));
      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByRole('menu')).toBeVisible();
    }
  );

  it('focuses an all-disabled menu so Escape still works', async () => {
    const user = userEvent.setup();
    render(
      <DropdownMenu defaultOpen initialFocus='selected'>
        <DropdownMenu.Trigger>Options</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.RadioGroup
            aria-label='Color'
            value='red'
            onValueChange={vi.fn()}
          >
            <DropdownMenu.RadioItem value='red' disabled>
              Red
            </DropdownMenu.RadioItem>
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu>
    );
    await waitFor(() => expect(screen.getByRole('menu')).toHaveFocus());
    await user.keyboard('{Escape}');
    expect(screen.getByText('Options')).toHaveFocus();
  });

  it('rejects ungrouped and duplicate radio values', () => {
    expect(() => render(<DropdownMenu.RadioItem value='one' />)).toThrow(
      /must be wrapped/
    );
    expect(() =>
      render(
        <DropdownMenu defaultOpen>
          <DropdownMenu.Content>
            <DropdownMenu.RadioGroup
              aria-label='Choices'
              value='one'
              onValueChange={vi.fn()}
            >
              <DropdownMenu.RadioItem value='one'>First</DropdownMenu.RadioItem>
              <DropdownMenu.RadioItem value='one'>
                Second
              </DropdownMenu.RadioItem>
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Content>
        </DropdownMenu>
      )
    ).toThrow(/must be unique/);
  });
});

describe('DropdownMenu', () => {
  it('throws when a compound child is rendered outside DropdownMenu', () => {
    expect(() => {
      render(<DropdownMenu.Item>Invalid</DropdownMenu.Item>);
    }).toThrow('DropdownMenu components must be wrapped in <DropdownMenu>');
  });

  it('opens from default native trigger button', async () => {
    const user = userEvent.setup();

    render(
      <DropdownMenu>
        <DropdownMenu.Trigger>Open menu</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item>Rename</DropdownMenu.Item>
          <DropdownMenu.Item>Delete</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    );

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    expect(
      screen.getByRole('menuitem', { name: 'Rename' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('menuitem', { name: 'Delete' })
    ).toBeInTheDocument();
  });

  it('does not open when asChild trigger click is defaultPrevented', async () => {
    const user = userEvent.setup();

    render(
      <DropdownMenu>
        <DropdownMenu.Trigger asChild>
          <Button
            onClick={(event) => {
              event.preventDefault();
            }}
          >
            Prevent menu
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item>Rename</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    );

    await user.click(screen.getByRole('button', { name: 'Prevent menu' }));

    expect(
      screen.queryByRole('menuitem', { name: 'Rename' })
    ).not.toBeInTheDocument();
  });

  it('does not open when native trigger click is defaultPrevented', async () => {
    const user = userEvent.setup();

    render(
      <DropdownMenu>
        <DropdownMenu.Trigger
          onClick={(event) => {
            event.preventDefault();
          }}
        >
          Prevent native menu
        </DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item>Rename</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    );

    await user.click(
      screen.getByRole('button', { name: 'Prevent native menu' })
    );

    expect(
      screen.queryByRole('menuitem', { name: 'Rename' })
    ).not.toBeInTheDocument();
  });

  it('throws when asChild trigger receives a non-element child', () => {
    expect(() => {
      render(
        <DropdownMenu>
          <DropdownMenu.Trigger asChild>
            Invalid trigger child
          </DropdownMenu.Trigger>
        </DropdownMenu>
      );
    }).toThrow(
      'DropdownMenu.Trigger with asChild expects a single valid React element child.'
    );
  });

  it('closes when clicking outside by default', async () => {
    const user = userEvent.setup();

    render(
      <div>
        <button type='button'>Outside</button>
        <DropdownMenu>
          <DropdownMenu.Trigger>Open menu</DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.Item>Rename</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu>
      </div>
    );

    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(
      screen.getByRole('menuitem', { name: 'Rename' })
    ).toBeInTheDocument();

    await user.click(screen.getByText('Outside'));
    expect(
      screen.queryByRole('menuitem', { name: 'Rename' })
    ).not.toBeInTheDocument();
  });

  it('does not close on outside click when disabled', async () => {
    const user = userEvent.setup();

    render(
      <div>
        <button type='button'>Outside</button>
        <DropdownMenu closeOnOutsideClick={false}>
          <DropdownMenu.Trigger>Open menu</DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.Item>Rename</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu>
      </div>
    );

    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    await user.click(screen.getByText('Outside'));

    expect(
      screen.getByRole('menuitem', { name: 'Rename' })
    ).toBeInTheDocument();
  });

  it('closes on Escape key', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    render(
      <DropdownMenu open onOpenChange={onOpenChange}>
        <DropdownMenu.Trigger>Open menu</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item>Rename</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    );

    await user.keyboard('{Escape}');

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('does not close on Escape when disabled', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    render(
      <DropdownMenu open onOpenChange={onOpenChange} closeOnEscape={false}>
        <DropdownMenu.Trigger>Open menu</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item>Rename</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    );

    await user.keyboard('{Escape}');

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('keeps controlled state source-of-truth with no local drift', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <DropdownMenu open={false} onOpenChange={onOpenChange}>
        <DropdownMenu.Trigger>Controlled menu</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item>Controlled item</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    );

    await user.click(screen.getByRole('button', { name: 'Controlled menu' }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(
      screen.queryByRole('menuitem', { name: 'Controlled item' })
    ).not.toBeInTheDocument();

    rerender(
      <DropdownMenu open onOpenChange={onOpenChange}>
        <DropdownMenu.Trigger>Controlled menu</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item>Controlled item</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    );
    expect(
      screen.getByRole('menuitem', { name: 'Controlled item' })
    ).toBeInTheDocument();
  });

  it('forwards refs and preserves consumer menu attributes and styles', async () => {
    const triggerRef = createRef<HTMLElement>();
    const contentRef = createRef<HTMLDivElement>();

    render(
      <DropdownMenu defaultOpen>
        <DropdownMenu.Trigger ref={triggerRef}>Ref menu</DropdownMenu.Trigger>
        <DropdownMenu.Content
          ref={contentRef}
          data-consumer-attribute='preserved'
          style={{ left: 17, top: 31 }}
        >
          <DropdownMenu.Item>Ref item</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    );

    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'Ref item' })).toHaveFocus()
    );
    expect(triggerRef.current).toBeInstanceOf(HTMLButtonElement);
    expect(triggerRef.current).toHaveTextContent('Ref menu');
    expect(contentRef.current).toHaveAttribute(
      'data-consumer-attribute',
      'preserved'
    );
    expect(contentRef.current).toHaveAttribute('tabindex', '-1');
    expect(contentRef.current).toHaveStyle({ left: '17px', top: '31px' });
  });

  it('calls onSelect and closes on item click', async () => {
    const user = userEvent.setup();
    const onSelectRename = vi.fn();
    const onSelectDuplicate = vi.fn();

    render(
      <DropdownMenu>
        <DropdownMenu.Trigger asChild>
          <Button>Actions</Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item onSelect={onSelectRename}>
            Rename
          </DropdownMenu.Item>
          <DropdownMenu.Item onSelect={onSelectDuplicate}>
            Duplicate
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    );

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Duplicate' }));

    expect(onSelectDuplicate).toHaveBeenCalled();
    expect(
      screen.queryByRole('menuitem', { name: 'Rename' })
    ).not.toBeInTheDocument();
  });

  it('does not select disabled items', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(
      <DropdownMenu>
        <DropdownMenu.Trigger asChild>
          <Button>Actions</Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item disabled onSelect={onSelect}>
            Disabled action
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    );

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Disabled action' }));

    expect(onSelect).not.toHaveBeenCalled();
  });

  it('lets a caller cancel navigation without disabling subsequent keys', async () => {
    const user = userEvent.setup();
    const onKeyDown = vi
      .fn()
      .mockImplementationOnce((event) => event.preventDefault());
    render(
      <DropdownMenu defaultOpen>
        <DropdownMenu.Trigger>Actions</DropdownMenu.Trigger>
        <DropdownMenu.Content onKeyDown={onKeyDown}>
          <DropdownMenu.Item>First</DropdownMenu.Item>
          <DropdownMenu.Item>Second</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    );
    const first = screen.getByRole('menuitem', { name: 'First' });
    await waitFor(() => expect(first).toHaveFocus());
    await user.keyboard('{ArrowDown}');
    expect(first).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Second' })).toHaveFocus();
    expect(onKeyDown).toHaveBeenCalledTimes(2);
  });

  it('supports arrow key navigation', async () => {
    const user = userEvent.setup();

    render(
      <DropdownMenu>
        <DropdownMenu.Trigger asChild>
          <Button>Open menu</Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item>Rename</DropdownMenu.Item>
          <DropdownMenu.Item>Duplicate</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    );

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    const rename = screen.getByRole('menuitem', { name: 'Rename' });
    const duplicate = screen.getByRole('menuitem', { name: 'Duplicate' });

    expect(rename).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(duplicate).toHaveFocus();
  });

  it('supports ArrowUp navigation from a focused menu item', async () => {
    const user = userEvent.setup();

    render(
      <DropdownMenu>
        <DropdownMenu.Trigger>Open menu</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item>Rename</DropdownMenu.Item>
          <DropdownMenu.Item>Duplicate</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    );

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    const rename = screen.getByRole('menuitem', { name: 'Rename' });
    const duplicate = screen.getByRole('menuitem', { name: 'Duplicate' });

    await user.keyboard('{ArrowDown}');
    expect(duplicate).toHaveFocus();

    await user.keyboard('{ArrowUp}');
    expect(rename).toHaveFocus();
  });

  it('supports ArrowUp and ArrowDown from menu container without focused item', async () => {
    const user = userEvent.setup();

    render(
      <DropdownMenu>
        <DropdownMenu.Trigger>Open menu</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item>Rename</DropdownMenu.Item>
          <DropdownMenu.Item>Duplicate</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    );

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    const menu = screen.getByRole('menu');
    const rename = screen.getByRole('menuitem', { name: 'Rename' });
    const duplicate = screen.getByRole('menuitem', { name: 'Duplicate' });

    fireEvent.keyDown(menu, { key: 'ArrowUp' });
    expect(duplicate).toHaveFocus();

    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(rename).toHaveFocus();
  });

  it('supports Home and End key navigation from menu container', async () => {
    const user = userEvent.setup();

    render(
      <DropdownMenu>
        <DropdownMenu.Trigger>Open menu</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item>Rename</DropdownMenu.Item>
          <DropdownMenu.Item>Duplicate</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    );

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    const menu = screen.getByRole('menu');
    const rename = screen.getByRole('menuitem', { name: 'Rename' });
    const duplicate = screen.getByRole('menuitem', { name: 'Duplicate' });

    fireEvent.keyDown(menu, { key: 'End' });
    expect(duplicate).toHaveFocus();

    fireEvent.keyDown(menu, { key: 'Home' });
    expect(rename).toHaveFocus();
  });

  it('handles keydown events that originate from non-HTMLElement targets', async () => {
    const user = userEvent.setup();

    render(
      <DropdownMenu>
        <DropdownMenu.Trigger>Open menu</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <svg data-testid='menu-icon' />
          <DropdownMenu.Item>Rename</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    );

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    const icon = screen.getByTestId('menu-icon');

    fireEvent.keyDown(icon, { key: 'ArrowDown' });

    expect(screen.getByRole('menuitem', { name: 'Rename' })).toHaveFocus();
  });

  it('traps keyboard focus within menu content when open', async () => {
    const user = userEvent.setup();

    render(
      <div>
        <button type='button'>Outside</button>
        <DropdownMenu>
          <DropdownMenu.Trigger>Open menu</DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.Item>Rename</DropdownMenu.Item>
            <DropdownMenu.Item>Duplicate</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu>
      </div>
    );

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    const rename = screen.getByRole('menuitem', { name: 'Rename' });
    const duplicate = screen.getByRole('menuitem', { name: 'Duplicate' });
    const outside = screen.getByText('Outside');

    expect(rename).toHaveFocus();

    await user.tab();
    expect(duplicate).toHaveFocus();

    await user.tab();
    expect(outside).not.toHaveFocus();
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('returns early from item click handler when disabled is true', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(
      <DropdownMenu>
        <DropdownMenu.Trigger>Open menu</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item disabled onSelect={onSelect}>
            Disabled action
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    );

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    const disabledItem = screen.getByRole('menuitem', {
      name: 'Disabled action',
    });
    const reactPropsKey = Object.keys(disabledItem).find((key) =>
      key.startsWith('__reactProps$')
    );
    const reactProps = reactPropsKey
      ? ((disabledItem as unknown as Record<string, unknown>)[
          reactPropsKey
        ] as {
          onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
        })
      : undefined;

    expect(typeof reactProps?.onClick).toBe('function');
    reactProps?.onClick?.({} as React.MouseEvent<HTMLButtonElement>);

    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('flips from right to left when there is not enough right-side space', async () => {
    const user = userEvent.setup();
    const triggerRect = createMockRect({
      x: 280,
      y: 100,
      width: 40,
      height: 24,
    });
    const menuRect = createMockRect({
      width: 160,
      height: 120,
    });
    const rectSpy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function getBoundingClientRectMock(
        this: HTMLElement
      ) {
        if (
          this.tagName === 'BUTTON' &&
          this.textContent?.includes('Open right menu')
        ) {
          return triggerRect;
        }

        const id = this.getAttribute('id');
        if (id?.endsWith('-menu')) {
          return menuRect;
        }

        return createMockRect({});
      });
    const originalInnerWidth = globalThis.innerWidth;
    Object.defineProperty(globalThis, 'innerWidth', {
      configurable: true,
      value: 360,
    });

    try {
      render(
        <DropdownMenu placement='right' offset={8}>
          <DropdownMenu.Trigger>Open right menu</DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.Item>One</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu>
      );

      await user.click(screen.getByRole('button', { name: 'Open right menu' }));

      const menu = screen.getByRole('menu');

      await waitFor(() => {
        const left = Number.parseFloat(menu.style.left);
        expect(left).toBeCloseTo(112, 0);
      });
    } finally {
      rectSpy.mockRestore();
      Object.defineProperty(globalThis, 'innerWidth', {
        configurable: true,
        value: originalInnerWidth,
      });
    }
  });

  it('has no accessibility violations', async () => {
    const user = userEvent.setup();

    render(
      <DropdownMenu>
        <DropdownMenu.Trigger asChild>
          <Button>A11y menu</Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item>Rename</DropdownMenu.Item>
          <DropdownMenu.Item destructive>Delete</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    );

    await user.click(screen.getByRole('button', { name: 'A11y menu' }));

    await waitFor(() => {
      expect(screen.getByRole('menuitem', { name: 'Rename' })).toHaveFocus();
    });

    const results = await axe(screen.getByRole('menu'));

    expect(results).toHaveNoViolations();
  });
});

it('skips a CSS hidden checked item and recovers after removing the focused item', async () => {
  const view = (include: boolean) => (
    <DropdownMenu defaultOpen initialFocus='selected'>
      <DropdownMenu.Trigger>Colors</DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <div style={{ display: 'none' }}>
          <DropdownMenu.Item role='menuitemradio' aria-checked>
            Hidden
          </DropdownMenu.Item>
        </div>
        {include && <DropdownMenu.Item>Blue</DropdownMenu.Item>}
        <DropdownMenu.Item>Red</DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu>
  );
  const { rerender } = render(view(true));
  await waitFor(() => expect(screen.getByText('Blue')).toHaveFocus());
  rerender(view(false));
  await waitFor(() => expect(screen.getByText('Red')).toHaveFocus());
});

it('does not steal external focus and recovers to the menu when the last option disappears', async () => {
  const view = (visible: boolean) => (
    <DropdownMenu defaultOpen>
      <DropdownMenu.Trigger>Tools</DropdownMenu.Trigger>
      <DropdownMenu.Content>
        {visible && <DropdownMenu.Item>Copy</DropdownMenu.Item>}
      </DropdownMenu.Content>
    </DropdownMenu>
  );
  const { rerender } = render(view(true));
  const button = screen.getByText('Copy');
  await waitFor(() => expect(button).toHaveFocus());
  const menu = screen.getByRole('menu');
  const other = document.createElement('button');
  menu.parentElement?.append(other);
  other.focus();
  menu.className = 'updated';
  await Promise.resolve();
  expect(other).toHaveFocus();
  other.remove();
  button.focus();
  rerender(view(false));
  await waitFor(() => expect(menu).toHaveFocus());
});

it('connects the open menu to its trigger and respects explicit names', () => {
  const view = (name?: string) => (
    <DropdownMenu defaultOpen>
      <DropdownMenu.Trigger>Actions</DropdownMenu.Trigger>
      <DropdownMenu.Content aria-label={name}>
        <DropdownMenu.Item>Move</DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu>
  );
  const { rerender } = render(view());
  const menu = screen.getByRole('menu', { name: 'Actions' });
  expect(screen.getByText('Actions')).toHaveAttribute('aria-controls', menu.id);
  rerender(view('File actions'));
  expect(menu).toHaveAccessibleName('File actions');
});
