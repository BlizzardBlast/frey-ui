import type { AlertProps } from 'frey-ui';
import { Alert } from 'frey-ui';
import preview from '../../../.storybook/preview';

type AlertStoryProps = Pick<
  AlertProps,
  'variant' | 'title' | 'children' | 'className' | 'style'
>;

/** Show feedback inline where it remains visible alongside the affected content. */
const meta = preview.type<{ args: AlertStoryProps }>().meta({
  component: Alert,
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    variant: {
      control: { type: 'select' },
      options: ['error', 'success', 'warning', 'info'],
      description: 'Visual variant / severity',
      table: {
        type: {
          summary: "'error' | 'success' | 'warning' | 'info'",
        },
        defaultValue: {
          summary: "'info'",
        },
      },
    },
    title: {
      control: { type: 'text' },
      description: 'Optional bold title',
      table: {
        type: {
          summary: 'string',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    children: {
      control: { type: 'text' },
      description: 'Alert message content',
      table: {
        type: {
          summary: 'ReactNode',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    className: {
      control: { type: 'text' },
      description: 'Additional class names applied to the alert root',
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
      description: 'Inline styles applied to the alert root',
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
      <div style={{ width: 400 }}>
        <Story />
      </div>
    ),
  ],
});

/** Compare severity treatments before choosing how to communicate an outcome. */
export const all_variants = meta.story({
  render: () => (
    <div className='flex flex-col gap-4' style={{ width: 400 }}>
      <Alert variant='info'>This is an informational message.</Alert>
      <Alert variant='success'>Operation completed successfully.</Alert>
      <Alert variant='warning'>Please review before continuing.</Alert>
      <Alert variant='error'>Something went wrong. Please try again.</Alert>
    </div>
  ),
});

/** Add a short title when readers need to scan the outcome before reading the details. */
export const with_title = meta.story({
  render: () => (
    <div className='flex flex-col gap-4' style={{ width: 400 }}>
      <Alert variant='error' title='Submission Failed'>
        Please check the form for errors and try again.
      </Alert>
      <Alert variant='success' title='Saved'>
        Your changes have been saved successfully.
      </Alert>
    </div>
  ),
});

/** Call attention to a time-sensitive detail that does not require an immediate response. */
export const info = meta.story({
  args: {
    variant: 'info',
    children: 'Your session will expire in 5 minutes.',
  },
});

/** Confirm that a payment or other operation completed. */
export const success = meta.story({
  args: {
    variant: 'success',
    title: 'Payment received',
    children: 'Thank you for your purchase.',
  },
});

/** Warn people about the consequences before they proceed. */
export const warning = meta.story({
  args: {
    variant: 'warning',
    children: 'This action cannot be undone.',
  },
});

/** Explain a failed operation near the action that triggered it. */
export const error = meta.story({
  args: {
    variant: 'error',
    title: 'Error',
    children: 'Failed to save changes.',
  },
});
