import type { TextInputProps } from 'frey-ui';
import { TextInput } from 'frey-ui';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import preview from '../../../.storybook/preview';

type TextInputStoryProps = Pick<
  TextInputProps,
  | 'label'
  | 'hideLabel'
  | 'error'
  | 'helperText'
  | 'disabled'
  | 'type'
  | 'placeholder'
  | 'value'
  | 'readOnly'
  | 'className'
  | 'style'
>;

/** Collect a short string with a label and optional help or validation feedback. */
const meta = preview.type<{ args: TextInputStoryProps }>().meta({
  component: TextInput,
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    label: {
      control: { type: 'text' },
      description: 'Accessible label for the input',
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
    error: {
      control: { type: 'text' },
      description: 'Error message to display',
      table: {
        type: {
          summary: 'string',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    helperText: {
      control: { type: 'text' },
      description: 'Helper text below the input',
      table: {
        type: {
          summary: 'string',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    disabled: {
      control: { type: 'boolean' },
      description: 'Whether the input is disabled',
      table: {
        type: {
          summary: 'boolean',
        },
        defaultValue: {
          summary: 'false',
        },
      },
    },
    type: {
      control: { type: 'select' },
      options: ['text', 'email', 'password', 'search', 'tel', 'url'],
      description: 'HTML input type',
      table: {
        type: {
          summary: "'text' | 'email' | 'password' | 'search' | 'tel' | 'url'",
        },
        defaultValue: {
          summary: "'text'",
        },
      },
    },
    placeholder: {
      control: { type: 'text' },
      description: 'Placeholder text',
      table: {
        type: {
          summary: 'string',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    value: {
      control: { type: 'text' },
      description: 'Controlled input value',
      table: {
        type: {
          summary: 'string',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    readOnly: {
      control: { type: 'boolean' },
      description: 'Whether the input is read-only',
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
      description: 'Additional class names applied to the input field wrapper',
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
      description: 'Inline styles applied to the input field wrapper',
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
  decorators: [
    (Story) => (
      <div style={{ width: 320 }}>
        <Story />
      </div>
    ),
  ],
});

/** Collect a short value such as a name or email address. */
export const basic_text_input = meta.story({
  args: {
    label: 'Full name',
    placeholder: 'Jane Doe',
  },
});

/** Explain the expected value before someone types it. */
export const with_helper_text = meta.story({
  args: {
    label: 'Email',
    type: 'email',
    placeholder: 'you@example.com',
    helperText: 'We will never share your email.',
  },
});

/** Show what must be corrected alongside the input. */
export const with_error = meta.story({
  args: {
    label: 'Email',
    type: 'email',
    value: 'not-an-email',
    error: 'Please enter a valid email address.',
  },
});

/** Show a field whose value cannot currently be edited. */
export const disabled = meta.story({
  args: {
    label: 'Disabled input',
    disabled: true,
    value: 'Cannot edit this',
  },
});

/** Display an immutable field value that can still be read or copied. */
export const read_only = meta.story({
  args: {
    label: 'Read-only input',
    readOnly: true,
    value: 'Fixed value',
  },
});

/** Give the input an accessible name when a visible label would duplicate nearby context. */
export const hidden_label = meta.story({
  args: {
    label: 'Search',
    hideLabel: true,
    placeholder: 'Search...',
    type: 'search',
  },
});

/** Use parent state to count characters and validate while someone types. */
export const controlled = meta.story({
  args: { label: 'Username' },
  render: function ControlledInput(args) {
    const [value, setValue] = useState('');
    return (
      <div style={{ width: 320 }}>
        <TextInput
          {...args}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          helperText={args.helperText ?? `${value.length}/20 characters`}
          error={value.length > 20 ? 'Too long!' : undefined}
        />
      </div>
    );
  },
});

/** Verify that typed text updates the visible input value. */
export const type_interaction = meta.story({
  args: {
    label: 'Interactive input',
    placeholder: 'Type here...',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText('Interactive input');

    await userEvent.type(input, 'Hello world');

    expect(input).toHaveValue('Hello world');
  },
});
