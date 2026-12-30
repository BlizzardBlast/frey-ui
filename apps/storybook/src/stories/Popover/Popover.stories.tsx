import { Button, Dialog, Popover, type PopoverProps, Select } from 'frey-ui';
import { useEffect, useState } from 'react';
import preview from '../../../.storybook/preview';

type PopoverStoryProps = Pick<
  PopoverProps,
  | 'children'
  | 'open'
  | 'defaultOpen'
  | 'onOpenChange'
  | 'placement'
  | 'offset'
  | 'closeOnEscape'
  | 'closeOnOutsideClick'
>;

/** Show a focused task next to its trigger and keep keyboard focus inside until dismissal. */
const meta = preview.type<{ args: PopoverStoryProps }>().meta({
  component: Popover,
  args: { children: null },
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    placement: {
      control: { type: 'select' },
      options: ['top', 'right', 'bottom', 'left'],
      description: 'Preferred placement of the popover content',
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
      description: 'Whether pressing Escape closes the popover',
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
      description: 'Whether clicking outside closes the popover',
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
      description: 'Controlled open state of the popover',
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
      description: 'Initial open state when the popover is uncontrolled',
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
      description: 'Called when the popover open state changes',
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
      description: 'Distance in pixels between the trigger and popover content',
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
      description: 'Composed trigger and popover content elements',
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

/** Show quick help or controls next to their entry point. */
export const basic_popover = meta.story({
  render: (args) => (
    <Popover {...args}>
      <Popover.Trigger asChild>
        <Button variant='secondary'>Open popover</Button>
      </Popover.Trigger>
      <Popover.Content>
        <div style={{ display: 'grid', gap: 6 }}>
          <strong>Team Access</strong>
          <p style={{ margin: 0, fontSize: 14 }}>
            Invite members and set their workspace permissions.
          </p>
        </div>
      </Popover.Content>
    </Popover>
  ),
  args: {
    placement: 'bottom',
    closeOnEscape: true,
    closeOnOutsideClick: true,
  },
});

/** Compare placements to see how the popup fits near its trigger. */
export const placement_variants = meta.story({
  render: () => (
    <div style={{ display: 'flex', gap: 10 }}>
      {(['top', 'right', 'bottom', 'left'] as const).map((placement) => (
        <Popover key={placement} placement={placement}>
          <Popover.Trigger asChild>
            <Button variant='ghost'>{placement}</Button>
          </Popover.Trigger>
          <Popover.Content>
            <p style={{ margin: 0, fontSize: 14 }}>Placement: {placement}</p>
          </Popover.Content>
        </Popover>
      ))}
    </div>
  ),
});

/** Synchronize popup visibility with state or an external control. */
export const controlled_popover = meta.story({
  render: function ControlledPopoverStory(args) {
    const [open, setOpen] = useState(Boolean(args.defaultOpen));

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
      <div style={{ display: 'grid', gap: 10 }}>
        <Popover
          {...args}
          open={resolvedOpen}
          onOpenChange={handleOpenChange}
          placement='right'
        >
          <Popover.Trigger asChild>
            <Button>Toggle settings</Button>
          </Popover.Trigger>
          <Popover.Content>
            <p style={{ margin: 0 }}>Controlled popover content.</p>
          </Popover.Content>
        </Popover>

        <small>Popover state: {resolvedOpen ? 'open' : 'closed'}</small>
      </div>
    );
  },
  args: {
    placement: 'bottom',
  },
});

/** Keep the parent overlay active while an action opens a child overlay. */
export const nested_overlays = meta.story({
  render: () => (
    <Popover>
      <Popover.Trigger asChild>
        <Button>Open parent overlay</Button>
      </Popover.Trigger>
      <Popover.Content>
        <div style={{ display: 'grid', gap: 8 }}>
          <strong>Parent overlay</strong>
          <Popover>
            <Popover.Trigger asChild>
              <Button variant='secondary'>Open child overlay</Button>
            </Popover.Trigger>
            <Popover.Content>
              <button type='button'>Child overlay action</button>
            </Popover.Content>
          </Popover>
        </div>
      </Popover.Content>
    </Popover>
  ),
});

/** Choose a team or open a confirmation while keeping the settings available. */
export const team_settings = meta.story({
  render: () => (
    <Popover>
      <Popover.Trigger asChild>
        <Button>Team settings</Button>
      </Popover.Trigger>
      <Popover.Content>
        <div style={{ display: 'grid', gap: 12 }}>
          <Select label='Team'>
            <option value='design'>Design</option>
            <option value='product'>Product</option>
          </Select>
          <Dialog>
            <Dialog.Trigger asChild>
              <Button variant='secondary'>Review access</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.Header>
                <Dialog.Title>Team access</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>All members can view shared projects.</Dialog.Body>
            </Dialog.Content>
          </Dialog>
        </div>
      </Popover.Content>
    </Popover>
  ),
});
