import { Button, DropdownMenu, type DropdownMenuProps } from 'frey-ui';
import { useEffect, useState } from 'react';
import { expect, screen } from 'storybook/test';
import preview from '../../../.storybook/preview';

type DropdownMenuStoryProps = Pick<
  DropdownMenuProps,
  | 'children'
  | 'open'
  | 'defaultOpen'
  | 'initialFocus'
  | 'onOpenChange'
  | 'placement'
  | 'offset'
  | 'closeOnEscape'
  | 'closeOnOutsideClick'
>;

/** Offer commands or a single choice from a compact menu. */
const meta = preview.type<{ args: DropdownMenuStoryProps }>().meta({
  component: DropdownMenu,
  args: { children: null },
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    initialFocus: {
      control: { type: 'select' },
      options: ['first', 'selected'],
      description:
        'On open, focus the first enabled item or prefer the first enabled checked radio item. With no enabled items, the menu receives focus.',
      table: {
        type: { summary: "'first' | 'selected'" },
        defaultValue: { summary: "'first'" },
      },
    },
    placement: {
      control: { type: 'select' },
      options: ['top', 'right', 'bottom', 'left'],
      description: 'Preferred placement of the dropdown content',
      table: {
        type: {
          summary: "'top' | 'right' | 'bottom' | 'left'",
        },
        defaultValue: {
          summary: "'bottom'",
        },
      },
    },
    closeOnEscape: {
      control: { type: 'boolean' },
      description: 'Whether pressing Escape closes the menu',
      table: {
        type: {
          summary: 'boolean',
        },
        defaultValue: {
          summary: 'true',
        },
      },
    },
    closeOnOutsideClick: {
      control: { type: 'boolean' },
      description: 'Whether clicking outside closes the menu',
      table: {
        type: {
          summary: 'boolean',
        },
        defaultValue: {
          summary: 'true',
        },
      },
    },
    open: {
      control: { type: 'boolean' },
      description: 'Controlled open state of the dropdown menu',
      table: {
        type: {
          summary: 'boolean',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    defaultOpen: {
      control: { type: 'boolean' },
      description: 'Initial open state when the menu is uncontrolled',
      table: {
        type: {
          summary: 'boolean',
        },
        defaultValue: {
          summary: 'false',
        },
      },
    },
    onOpenChange: {
      action: 'open changed',
      description: 'Called when the dropdown menu open state changes',
      table: {
        type: {
          summary: '(open: boolean) => void',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    offset: {
      control: { type: 'number' },
      description: 'Distance in pixels between the trigger and menu content',
      table: {
        type: {
          summary: 'number',
        },
        defaultValue: {
          summary: '8',
        },
      },
    },
    children: {
      control: false,
      description: 'Composed trigger and menu content elements',
      table: {
        type: {
          summary: 'ReactNode',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
  },
});

/** Move secondary row actions into an Actions menu. */
export const basic_menu = meta.story({
  render: (args) => (
    <DropdownMenu {...args}>
      <DropdownMenu.Trigger asChild>
        <Button variant='secondary'>Actions</Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <DropdownMenu.Item onSelect={() => console.log('Rename')}>
          Rename
        </DropdownMenu.Item>
        <DropdownMenu.Item onSelect={() => console.log('Duplicate')}>
          Duplicate
        </DropdownMenu.Item>
        <DropdownMenu.Item onSelect={() => console.log('Archive')}>
          Move to archive
        </DropdownMenu.Item>
        <DropdownMenu.Item destructive onSelect={() => console.log('Delete')}>
          Delete project
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu>
  ),
  args: {
    placement: 'bottom',
    closeOnEscape: true,
    closeOnOutsideClick: true,
  },
});

/** Keep unavailable commands discoverable while preventing selection. */
export const with_disabled_item = meta.story({
  render: () => (
    <DropdownMenu>
      <DropdownMenu.Trigger asChild>
        <Button variant='secondary'>File menu</Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <DropdownMenu.Item onSelect={() => console.log('New')}>
          New file
        </DropdownMenu.Item>
        <DropdownMenu.Item disabled onSelect={() => console.log('Rename')}>
          Rename file
        </DropdownMenu.Item>
        <DropdownMenu.Item destructive onSelect={() => console.log('Delete')}>
          Delete file
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu>
  ),
});

/** Coordinate menu visibility with other controls or application state. */
export const controlled_menu = meta.story({
  render: function ControlledDropdownStory(args) {
    const [open, setOpen] = useState(Boolean(args.defaultOpen));
    const [selection, setSelection] = useState<string | null>(null);

    useEffect(() => {
      if (args.open === undefined) {
        setOpen(Boolean(args.defaultOpen));
      }
    }, [args.defaultOpen, args.open]);

    const resolvedOpen = args.open ?? open;
    const handleOpenChange = (nextOpen: boolean) => {
      if (args.open === undefined) {
        setOpen(nextOpen);
      }

      args.onOpenChange?.(nextOpen);
    };

    return (
      <div style={{ display: 'grid', gap: 10, justifyItems: 'center' }}>
        <DropdownMenu
          {...args}
          open={resolvedOpen}
          onOpenChange={handleOpenChange}
          placement='left'
        >
          <DropdownMenu.Trigger asChild>
            <Button>Project options</Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.Item onSelect={() => setSelection('Rename')}>
              Rename
            </DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => setSelection('Duplicate')}>
              Duplicate
            </DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => setSelection('Archive')}>
              Move to archive
            </DropdownMenu.Item>
            <DropdownMenu.Item
              destructive
              onSelect={() => setSelection('Delete')}
            >
              Delete project
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu>

        <small>
          Last selection: {selection ?? 'none'} | Menu is{' '}
          {resolvedOpen ? 'open' : 'closed'}
        </small>
      </div>
    );
  },
  args: {
    placement: 'bottom',
  },
});

/**
 * Store the choice outside the menu. Give each RadioGroup an accessible name
 * and each RadioItem a unique value within its group. Arrows move focus,
 * Escape cancels, and Enter or Space commits the focused choice.
 */
export const controlled_radio_menu = meta.story({
  args: { initialFocus: 'selected' },
  render: function InkMenu(args) {
    const [ink, setInk] = useState('Black');
    return (
      <div style={{ display: 'grid', gap: 10, justifyItems: 'center' }}>
        <DropdownMenu {...args}>
          <DropdownMenu.Trigger asChild>
            <Button variant='secondary'>Choose ink</Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content aria-label='Poster ink'>
            <DropdownMenu.RadioGroup
              aria-label='Ink color'
              value={ink}
              onValueChange={setInk}
            >
              <DropdownMenu.RadioItem value='Black'>
                Black
              </DropdownMenu.RadioItem>
              <DropdownMenu.RadioItem value='Cobalt'>
                Cobalt
              </DropdownMenu.RadioItem>
              <DropdownMenu.RadioItem value='Vermilion'>
                Vermilion
              </DropdownMenu.RadioItem>
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Content>
        </DropdownMenu>
        <output aria-label='Current ink'>{ink}</output>
      </div>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Choose ink' });
    const ink = canvas.getByRole('status', { name: 'Current ink' });
    trigger.focus();
    await userEvent.keyboard('{Enter}{End}{Enter}');
    await expect(ink).toHaveTextContent('Vermilion');
    await expect(trigger).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    const selected = await screen.findByRole('menuitemradio', {
      name: 'Vermilion',
    });
    await expect(selected).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    await expect(
      screen.getByRole('menuitemradio', { name: 'Cobalt' })
    ).toHaveFocus();
    await expect(selected).toBeChecked();
    await userEvent.keyboard('{Escape}');
    await expect(trigger).toHaveFocus();
    await expect(ink).toHaveTextContent('Vermilion');
    await userEvent.keyboard('{Enter}{ArrowUp} ');
    await expect(ink).toHaveTextContent('Cobalt');
    await expect(trigger).toHaveFocus();
  },
});
