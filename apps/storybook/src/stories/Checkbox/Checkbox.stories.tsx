import type { CheckboxProps } from 'frey-ui';
import { Checkbox } from 'frey-ui';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import preview from '../../../.storybook/preview';

type CheckboxStoryProps = Pick<
  CheckboxProps,
  | 'label'
  | 'hideLabel'
  | 'size'
  | 'disabled'
  | 'indeterminate'
  | 'className'
  | 'style'
>;

/** Capture an independent yes-or-no choice in a form. */
const meta = preview.type<{ args: CheckboxStoryProps }>().meta({
  component: Checkbox,
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    label: {
      control: { type: 'text' },
      description: 'Accessible label for the checkbox',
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
      description: 'Visually hide the label',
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
      description: 'Size variant',
      table: {
        type: {
          summary: "'sm' | 'md' | 'lg'",
        },
        defaultValue: {
          summary: "'md'",
        },
      },
    },
    disabled: {
      control: { type: 'boolean' },
      description: 'Whether the checkbox is disabled',
      table: {
        type: {
          summary: 'boolean',
        },
        defaultValue: {
          summary: 'false',
        },
      },
    },
    indeterminate: {
      control: { type: 'boolean' },
      description: 'Whether the checkbox is in an indeterminate state',
      table: {
        type: {
          summary: 'boolean',
        },
        defaultValue: {
          summary: 'false',
        },
      },
    },
    className: {
      control: { type: 'text' },
      description: 'Additional class names applied to the checkbox container',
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
      description: 'Inline styles applied to the checkbox container',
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

/** Let someone opt into a setting without selecting among other options. */
export const basic_checkbox = meta.story({
  args: {
    label: 'Accept terms and conditions',
  },
});

/** Match the checkbox to the form's control density. */
export const sizes = meta.story({
  render: () => (
    <div className='flex flex-col gap-4'>
      <Checkbox label='Small' size='sm' />
      <Checkbox label='Medium (default)' size='md' />
      <Checkbox label='Large' size='lg' />
    </div>
  ),
});

/** Show a choice that exists but cannot currently be changed. */
export const disabled_checkbox = meta.story({
  render: () => (
    <div className='flex flex-col gap-4'>
      <Checkbox label='Disabled unchecked' disabled />
      <Checkbox label='Disabled checked' disabled defaultChecked />
    </div>
  ),
});

/** Represent partial selection when a parent checkbox summarizes child choices. */
export const indeterminate = meta.story({
  render: function IndeterminateDemo() {
    const [items, setItems] = useState([
      { id: '1', checked: true },
      { id: '2', checked: false },
      { id: '3', checked: true },
    ]);
    const allChecked = items.every((item) => item.checked);
    const someChecked = items.some((item) => item.checked) && !allChecked;

    const handleSelectAll = () => {
      setItems(
        items.map((item) => ({
          ...item,
          checked: !allChecked,
        }))
      );
    };

    return (
      <div className='flex flex-col gap-2'>
        <Checkbox
          label='Select all'
          checked={allChecked}
          indeterminate={someChecked}
          onChange={handleSelectAll}
        />
        <div className='flex flex-col gap-1' style={{ paddingLeft: '1.5rem' }}>
          {items.map((item, i) => (
            <Checkbox
              key={item.id}
              label={`Item ${i + 1}`}
              checked={item.checked}
              onChange={() => {
                const next = [...items];
                next[i] = { ...next[i], checked: !next[i].checked };
                setItems(next);
              }}
            />
          ))}
        </div>
      </div>
    );
  },
});

/** Keep selection synchronized with application state. */
export const controlled = meta.story({
  render: function ControlledCheckbox() {
    const [checked, setChecked] = useState(false);
    return (
      <div className='flex flex-col gap-4 items-center'>
        <Checkbox
          label='Subscribe to newsletter'
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
        />
        <p>Checkbox is: {checked ? 'checked' : 'unchecked'}</p>
      </div>
    );
  },
});

/** Verify that clicking the control updates its checked state. */
export const toggle_interaction = meta.story({
  args: {
    label: 'Interactive checkbox',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const checkbox = canvas.getByRole('checkbox', {
      name: 'Interactive checkbox',
    });

    expect(checkbox).not.toBeChecked();

    await userEvent.click(checkbox);

    expect(checkbox).toBeChecked();

    await userEvent.click(checkbox);

    expect(checkbox).not.toBeChecked();
  },
});

/** Verify that clicking a disabled control leaves its state unchanged. */
export const disabled_interaction = meta.story({
  args: {
    label: 'Disabled checkbox',
    disabled: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const checkbox = canvas.getByRole('checkbox', {
      name: 'Disabled checkbox',
    });

    expect(checkbox).toBeDisabled();

    await userEvent.click(checkbox);

    expect(checkbox).not.toBeChecked();
  },
});
