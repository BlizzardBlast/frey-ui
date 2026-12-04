import type { SwitchProps } from 'frey-ui';
import { Switch } from 'frey-ui';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import preview from '../../../.storybook/preview';

type SwitchStoryProps = Pick<
  SwitchProps,
  | 'label'
  | 'hideLabel'
  | 'checked'
  | 'disabled'
  | 'size'
  | 'className'
  | 'style'
>;

/** Let people turn a setting on or off when the change takes effect immediately. */
const meta = preview.type<{ args: SwitchStoryProps }>().meta({
  component: Switch,
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    label: {
      control: { type: 'text' },
      description: 'Accessible label for the switch',
      table: {
        type: {
          summary: 'string',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    hideLabel: {
      control: { type: 'boolean' },
      description:
        'Whether to visually hide the label (still accessible to screen readers)',
      table: {
        type: {
          summary: 'boolean',
        },
        defaultValue: {
          summary: 'false',
        },
      },
    },
    checked: {
      control: { type: 'boolean' },
      description: 'Controlled checked state',
      table: {
        type: {
          summary: 'boolean',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    disabled: {
      control: { type: 'boolean' },
      description: 'Whether the switch is disabled',
      table: {
        type: {
          summary: 'boolean',
        },
        defaultValue: {
          summary: 'false',
        },
      },
    },
    size: {
      control: { type: 'select' },
      options: ['sm', 'md', 'lg'],
      description: 'Size variant of the switch',
      table: {
        type: {
          summary: "'sm' | 'md' | 'lg'",
        },
        defaultValue: {
          summary: "'md'",
        },
      },
    },
    className: {
      control: { type: 'text' },
      description: 'Additional class names applied to the switch container',
      table: {
        type: {
          summary: 'string',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    style: {
      control: { type: 'object' },
      description: 'Inline styles applied to the switch container',
      table: {
        type: {
          summary: 'CSSProperties',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
  },
});

/** Toggle a setting that applies as soon as it changes. */
export const basic_switch = meta.story({
  args: {
    label: 'Enable notifications',
  },
  render: (args) => (
    <div className='flex gap-4'>
      <Switch {...args} />
    </div>
  ),
});

/** Keep an accessible name when the surrounding UI already identifies the setting. */
export const hidden_label = meta.story({
  args: {
    label: 'Toggle feature',
    hideLabel: true,
  },
  render: (args) => <Switch {...args} />,
});

/** Match the control size to the settings layout. */
export const sizes = meta.story({
  render: () => (
    <div className='flex flex-col gap-4'>
      <Switch label='Small' size='sm' />
      <Switch label='Medium (default)' size='md' />
      <Switch label='Large' size='lg' />
    </div>
  ),
});

/** Show a setting whose current value cannot be changed. */
export const disabled = meta.story({
  render: () => (
    <div className='flex flex-col gap-4'>
      <Switch label='Disabled unchecked' disabled />
      <Switch label='Disabled checked' disabled defaultChecked />
    </div>
  ),
});

/** Keep the setting synchronized with application state. */
export const controlled = meta.story({
  args: { label: 'Dark mode' },
  render: function ControlledSwitch(args) {
    const [checked, setChecked] = useState(false);
    return (
      <div className='flex flex-col gap-4 items-center'>
        <Switch
          {...args}
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
        />
        <p>Switch is: {checked ? 'ON' : 'OFF'}</p>
      </div>
    );
  },
});

/** Use scoped tokens when a themed settings surface needs different switch colors. */
export const custom_colors = meta.story({
  args: {
    label: 'Custom themed switch',
  },
  render: (args) => (
    <Switch
      {...args}
      style={
        {
          '--switch-track-inactive': '#94a3b8',
          '--switch-track-active': '#22c55e',
          '--switch-focus-ring': '#22c55e',
        } as NonNullable<SwitchProps['style']>
      }
    />
  ),
});

/** Verify that clicking the switch toggles its checked state. */
export const toggle_interaction = meta.story({
  args: {
    label: 'Interactive switch',
  },
  render: (args) => <Switch {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole('switch', { name: 'Interactive switch' });

    expect(toggle).not.toBeChecked();

    await userEvent.click(toggle);

    expect(toggle).toBeChecked();

    await userEvent.click(toggle);

    expect(toggle).not.toBeChecked();
  },
});

/** Verify that the focused switch can be toggled with the keyboard. */
export const keyboard_toggle = meta.story({
  args: {
    label: 'Keyboard switch',
  },
  render: (args) => <Switch {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole('switch', { name: 'Keyboard switch' });

    toggle.focus();
    await userEvent.keyboard('{Enter}');

    expect(toggle).toBeChecked();

    await userEvent.keyboard(' ');

    expect(toggle).not.toBeChecked();
  },
});

/** Verify that a disabled switch cannot change state. */
export const disabled_interaction = meta.story({
  args: {
    label: 'Disabled switch',
    disabled: true,
  },
  render: (args) => <Switch {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole('switch', { name: 'Disabled switch' });

    expect(toggle).toBeDisabled();

    await userEvent.click(toggle);

    expect(toggle).not.toBeChecked();
  },
});
