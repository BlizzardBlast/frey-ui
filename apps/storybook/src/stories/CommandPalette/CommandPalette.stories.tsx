import { Button, CommandPalette, type CommandPaletteProps } from 'frey-ui';
import { useEffect, useState } from 'react';
import { expect, fn, screen, userEvent } from 'storybook/test';
import preview from '../../../.storybook/preview';

type CommandPaletteStoryProps = Pick<
  CommandPaletteProps,
  'children' | 'open' | 'defaultOpen' | 'onOpenChange' | 'onSelect'
>;

function base_palette_items() {
  return (
    <>
      <CommandPalette.Group heading='General'>
        <CommandPalette.Item value='open-dashboard' keywords={['home']}>
          Open dashboard
          <CommandPalette.Shortcut>⌘D</CommandPalette.Shortcut>
        </CommandPalette.Item>
        <CommandPalette.Item value='invite-member' keywords={['team']}>
          Invite teammate
          <CommandPalette.Shortcut>⌘I</CommandPalette.Shortcut>
        </CommandPalette.Item>
      </CommandPalette.Group>
      <CommandPalette.Group heading='Project'>
        <CommandPalette.Item value='rename-project' disabled>
          Rename project
        </CommandPalette.Item>
        <CommandPalette.Item value='archive-project'>
          Archive project
          <CommandPalette.Shortcut>⌘A</CommandPalette.Shortcut>
        </CommandPalette.Item>
      </CommandPalette.Group>
      <CommandPalette.Empty>No commands found.</CommandPalette.Empty>
    </>
  );
}

/** Provide searchable keyboard access to commands and destinations. */
const meta = preview.type<{ args: CommandPaletteStoryProps }>().meta({
  component: CommandPalette,
  args: { children: null },
  parameters: {
    layout: 'centered',
  },
  decorators: [
    (Story) => (
      <div style={{ width: 560, maxWidth: '100%' }}>
        <Story />
      </div>
    ),
  ],
  argTypes: {
    open: {
      control: { type: 'boolean' },
      description: 'Controlled open state of the command palette.',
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
      description:
        'Initial open state used when the command palette is uncontrolled.',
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
      description: 'Called whenever the open state changes.',
      table: {
        type: {
          summary: '(open: boolean) => void',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    onSelect: {
      action: 'command selected',
      description: 'Called when a command item is selected.',
      table: {
        type: {
          summary: '(value: string) => void',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    children: {
      control: false,
      description:
        'Composed trigger, content, input, list, group, item, empty and shortcut elements.',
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

/** Use one searchable entry point for common project actions. */
export const basic_command_palette = meta.story({
  args: {
    defaultOpen: false,
    onSelect: fn(),
  },
  render: (args) => (
    <CommandPalette {...args}>
      <CommandPalette.Trigger asChild>
        <Button>Open command palette</Button>
      </CommandPalette.Trigger>
      <CommandPalette.Content>
        <CommandPalette.Input label='Search commands' />
        <CommandPalette.List>{base_palette_items()}</CommandPalette.List>
      </CommandPalette.Content>
    </CommandPalette>
  ),
  play: async ({ canvas, args }) => {
    await userEvent.click(
      await canvas.findByRole('button', {
        name: 'Open command palette',
      })
    );

    const input = await screen.findByRole('combobox', {
      name: 'Search commands',
    });
    await userEvent.click(input);
    await userEvent.keyboard('{ArrowDown}{Enter}');

    await expect(args.onSelect).toHaveBeenCalledWith('invite-member');
  },
});

/** Group related commands so they remain scannable when no filter is applied. */
export const grouped_actions = meta.story({
  args: {
    defaultOpen: false,
  },
  render: (args) => (
    <CommandPalette {...args}>
      <CommandPalette.Trigger asChild>
        <Button>Command menu</Button>
      </CommandPalette.Trigger>
      <CommandPalette.Content>
        <CommandPalette.Input label='Filter actions' />
        <CommandPalette.List>{base_palette_items()}</CommandPalette.List>
      </CommandPalette.Content>
    </CommandPalette>
  ),
});

/** Explain why no commands are shown when a search has no matches. */
export const empty_results_state = meta.story({
  args: {
    defaultOpen: false,
  },
  render: (args) => (
    <CommandPalette {...args}>
      <CommandPalette.Trigger asChild>
        <Button>Search actions</Button>
      </CommandPalette.Trigger>
      <CommandPalette.Content>
        <CommandPalette.Input label='Search actions' />
        <CommandPalette.List>{base_palette_items()}</CommandPalette.List>
      </CommandPalette.Content>
    </CommandPalette>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole('button', {
        name: 'Search actions',
      })
    );

    const input = await screen.findByRole('combobox', {
      name: 'Search actions',
    });
    await userEvent.click(input);
    await userEvent.type(input, 'no-match-value');

    await expect(await screen.findByRole('status')).toHaveTextContent(
      'No commands found.'
    );
  },
});

/** Show an unavailable command without allowing it to execute. */
export const disabled_items = meta.story({
  args: {
    defaultOpen: false,
    onSelect: fn(),
  },
  render: (args) => (
    <CommandPalette {...args}>
      <CommandPalette.Trigger asChild>
        <Button>Open actions</Button>
      </CommandPalette.Trigger>
      <CommandPalette.Content>
        <CommandPalette.Input label='Find project action' />
        <CommandPalette.List>{base_palette_items()}</CommandPalette.List>
      </CommandPalette.Content>
    </CommandPalette>
  ),
  play: async ({ canvas, args }) => {
    await userEvent.click(
      await canvas.findByRole('button', {
        name: 'Open actions',
      })
    );

    const input = await screen.findByRole('combobox', {
      name: 'Find project action',
    });
    await userEvent.click(input);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');

    await expect(args.onSelect).toHaveBeenCalledWith('archive-project');
  },
});

/** Let application state own when the command palette opens and closes. */
export const controlled_open_state = meta.story({
  args: {
    defaultOpen: false,
  },
  render: function ControlledOpenStateStory(args) {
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
      <div style={{ display: 'grid', gap: 10, justifyItems: 'start' }}>
        <Button onClick={() => handleOpenChange(true)}>
          Open controlled palette
        </Button>
        <CommandPalette
          open={resolvedOpen}
          onOpenChange={handleOpenChange}
          onSelect={args.onSelect}
        >
          <CommandPalette.Content>
            <CommandPalette.Input label='Search workspace actions' />
            <CommandPalette.List>{base_palette_items()}</CommandPalette.List>
          </CommandPalette.Content>
        </CommandPalette>
      </div>
    );
  },
});

/** Use search to switch among workspaces when the list is too long to scan. */
export const search_driven_workspace_switcher = meta.story({
  args: {
    defaultOpen: false,
  },
  render: (args) => (
    <CommandPalette {...args}>
      <CommandPalette.Trigger asChild>
        <Button>Switch workspace</Button>
      </CommandPalette.Trigger>
      <CommandPalette.Content>
        <CommandPalette.Input label='Search workspace' />
        <CommandPalette.List>
          <CommandPalette.Group heading='Workspaces'>
            <CommandPalette.Item
              value='frey-ui-design-system'
              keywords={['design', 'components']}
              searchText='Frey UI design system'
            >
              Frey UI design system
              <CommandPalette.Shortcut>1</CommandPalette.Shortcut>
            </CommandPalette.Item>
            <CommandPalette.Item
              value='admin-portal'
              keywords={['ops', 'dashboard']}
              searchText='Admin portal'
            >
              Admin portal
              <CommandPalette.Shortcut>2</CommandPalette.Shortcut>
            </CommandPalette.Item>
            <CommandPalette.Item
              value='billing-console'
              keywords={['finance', 'invoice']}
              searchText='Billing console'
            >
              Billing console
              <CommandPalette.Shortcut>3</CommandPalette.Shortcut>
            </CommandPalette.Item>
          </CommandPalette.Group>
          <CommandPalette.Empty>
            No workspace matched your query.
          </CommandPalette.Empty>
        </CommandPalette.List>
      </CommandPalette.Content>
    </CommandPalette>
  ),
});
