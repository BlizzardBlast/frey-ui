import type { ProgressProps } from 'frey-ui';
import { Progress } from 'frey-ui';
import preview from '../../../.storybook/preview';

type ProgressStoryProps = Pick<
  ProgressProps,
  | 'label'
  | 'value'
  | 'max'
  | 'indeterminate'
  | 'showValue'
  | 'size'
  | 'className'
  | 'style'
  | 'barClassName'
>;

/** Communicate the progress of a task with a visual and accessible indicator. */
const meta = preview.type<{ args: ProgressStoryProps }>().meta({
  component: Progress,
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
    size: {
      control: { type: 'select' },
      options: ['sm', 'md', 'lg'],
      description: 'Height variant for the progress indicator',
      table: {
        type: {
          summary: "'sm' | 'md' | 'lg'",
        },
        defaultValue: {
          summary: "'md'",
        },
      },
    },
    label: {
      control: { type: 'text' },
      description: 'Accessible label shown above the progress bar',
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
      control: { type: 'number' },
      description: 'Current progress value',
      table: {
        type: {
          summary: 'number',
        },
        defaultValue: {
          summary: '0',
        },
      },
    },
    max: {
      control: { type: 'number' },
      description: 'Maximum progress value',
      table: {
        type: {
          summary: 'number',
        },
        defaultValue: {
          summary: '100',
        },
      },
    },
    indeterminate: {
      control: { type: 'boolean' },
      description: 'Whether the progress is loading without a fixed value',
      table: {
        type: {
          summary: 'boolean',
        },
        defaultValue: {
          summary: 'false',
        },
      },
    },
    showValue: {
      control: { type: 'boolean' },
      description: 'Whether to display the computed percentage label',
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
      description: 'Additional class names applied to the progress root',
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
      description: 'Inline styles applied to the progress root',
      table: {
        type: {
          summary: 'CSSProperties',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    barClassName: {
      control: { type: 'text' },
      description: 'Additional class names applied to the native progress bar',
      table: {
        type: {
          summary: 'string',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
  },
});

/** Report how much of a measurable task is complete. */
export const basic_progress = meta.story({
  args: {
    label: 'Upload progress',
    value: 45,
    max: 100,
    size: 'md',
    showValue: true,
  },
});

/** Choose a progress indicator size that fits the available space. */
export const size_variants = meta.story({
  render: () => (
    <div style={{ display: 'grid', gap: 12 }}>
      <Progress label='Small progress' value={30} size='sm' />
      <Progress label='Medium progress' value={55} size='md' />
      <Progress label='Large progress' value={80} size='lg' />
    </div>
  ),
});

/** Show activity when the total work or completion percentage is unknown. */
export const indeterminate = meta.story({
  args: {
    label: 'Preparing report',
    indeterminate: true,
    size: 'md',
  },
});
