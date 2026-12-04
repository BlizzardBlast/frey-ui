import type { TextareaProps } from 'frey-ui';
import { Textarea } from 'frey-ui';
import { useState } from 'react';
import preview from '../../../.storybook/preview';

type TextareaStoryProps = Pick<
  TextareaProps,
  | 'label'
  | 'hideLabel'
  | 'helperText'
  | 'error'
  | 'disabled'
  | 'resize'
  | 'placeholder'
  | 'value'
  | 'className'
  | 'style'
>;

/** Collect text that needs more than one line in a form. */
const meta = preview.type<{ args: TextareaStoryProps }>().meta({
  component: Textarea,
  parameters: {
    layout: 'centered',
  },
  decorators: [
    (Story) => (
      <div style={{ width: 360 }}>
        <Story />
      </div>
    ),
  ],
  argTypes: {
    label: {
      control: { type: 'text' },
      description: 'Accessible label for the textarea',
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
      description: 'Whether to visually hide the label',
      table: {
        type: {
          summary: 'boolean',
        },
        defaultValue: {
          summary: 'false',
        },
      },
    },
    helperText: {
      control: { type: 'text' },
      description: 'Supporting helper copy shown below the textarea',
      table: {
        type: {
          summary: 'string',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    error: {
      control: { type: 'text' },
      description: 'Error message shown below the textarea',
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
      description: 'Whether the textarea is disabled',
      table: {
        type: {
          summary: 'boolean',
        },
        defaultValue: {
          summary: 'false',
        },
      },
    },
    resize: {
      control: { type: 'select' },
      options: ['none', 'vertical', 'horizontal', 'both'],
      description: 'Resize behavior of the textarea',
      table: {
        type: {
          summary: "'none' | 'vertical' | 'horizontal' | 'both'",
        },
        defaultValue: {
          summary: "'vertical'",
        },
      },
    },
    placeholder: {
      control: { type: 'text' },
      description: 'Placeholder text shown when the textarea is empty',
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
      description: 'Controlled textarea value',
      table: {
        type: {
          summary: 'string',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    className: {
      control: { type: 'text' },
      description:
        'Additional class names applied to the textarea field wrapper',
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
      description: 'Inline styles applied to the textarea field wrapper',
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

/** Give people enough room for feedback or notes. */
export const basic_textarea = meta.story({
  args: {
    label: 'Bio',
    placeholder: 'Tell us about yourself...',
  },
});

/** Explain the expected content or length before entry. */
export const with_helper_text = meta.story({
  args: {
    label: 'Product description',
    helperText: 'Markdown is not supported.',
    placeholder: 'Write a short description...',
  },
});

/** Show field-level feedback beside the text that needs revision. */
export const with_error = meta.story({
  args: {
    label: 'Comment',
    error: 'Comment is required.',
    placeholder: 'Leave a comment...',
  },
});

/** Show a field that is temporarily unavailable for editing. */
export const disabled = meta.story({
  args: {
    label: 'Disabled textarea',
    disabled: true,
    value: 'This field is disabled',
  },
});

/** Use parent state to count characters and validate the limit as someone types. */
export const controlled = meta.story({
  args: { label: 'Release notes' },
  render: function ControlledTextarea(args) {
    const [value, setValue] = useState('');

    return (
      <Textarea
        {...args}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        helperText={args.helperText ?? `${value.length}/280 characters`}
        error={value.length > 280 ? 'Maximum length exceeded.' : undefined}
      />
    );
  },
});
