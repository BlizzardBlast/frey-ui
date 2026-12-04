import { Stack, type StackProps } from 'frey-ui';
import preview from '../../../.storybook/preview';

type StackStoryProps = Pick<
  StackProps,
  'as' | 'direction' | 'align' | 'justify' | 'wrap' | 'gap'
>;

/** Space a linear group of items consistently along one axis. */
const meta = preview.type<{ args: StackStoryProps }>().meta({
  component: Stack,
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    as: {
      control: { type: 'select' },
      options: ['div', 'section', 'article'],
      description: 'Element rendered by the stack container',
      table: {
        type: {
          summary: 'BoxElement',
        },
        defaultValue: {
          summary: "'div'",
        },
      },
    },
    direction: {
      control: { type: 'select' },
      options: ['vertical', 'horizontal'],
      description: 'Stack orientation',
      table: {
        type: {
          summary: "'vertical' | 'horizontal'",
        },
        defaultValue: {
          summary: "'vertical'",
        },
      },
    },
    align: {
      control: { type: 'select' },
      options: ['stretch', 'flex-start', 'center', 'flex-end', 'baseline'],
      description: 'Cross-axis alignment of stack children',
      table: {
        type: {
          summary: 'CSSProperties["alignItems"]',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    justify: {
      control: { type: 'select' },
      options: [
        'flex-start',
        'center',
        'flex-end',
        'space-between',
        'space-around',
        'space-evenly',
      ],
      description: 'Main-axis distribution of stack children',
      table: {
        type: {
          summary: 'CSSProperties["justifyContent"]',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    wrap: {
      control: { type: 'select' },
      options: ['nowrap', 'wrap', 'wrap-reverse'],
      description: 'Wrapping behavior for horizontal stacks',
      table: {
        type: {
          summary: 'CSSProperties["flexWrap"]',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    gap: {
      control: { type: 'text' },
      description: 'Gap between stack children',
      table: {
        type: {
          summary: 'string | number',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
  },
});

const panelStyle: React.CSSProperties = {
  padding: '0.625rem 0.75rem',
  border: '1px solid var(--frey-color-border-subtle)',
  borderRadius: 'var(--frey-radius-sm)',
  backgroundColor: 'var(--frey-color-surface-subtle)',
};

/** Keep settings sections evenly spaced in a column. */
export const vertical = meta.story({
  args: {
    gap: '3',
  },
  render: ({ as, direction, align, justify, wrap, gap }) => (
    <Stack
      {...{ as, direction, align, justify, wrap, gap }}
      style={{ minWidth: 280 }}
    >
      <div style={panelStyle}>Profile</div>
      <div style={panelStyle}>Notifications</div>
      <div style={panelStyle}>Security</div>
    </Stack>
  ),
});

/** Space neighboring items in a horizontal row. */
export const horizontal = meta.story({
  args: {
    direction: 'horizontal',
    gap: '2',
  },
  render: ({ as, direction, align, justify, wrap, gap }) => (
    <Stack {...{ as, direction, align, justify, wrap, gap }}>
      <div style={panelStyle}>Monthly</div>
      <div style={panelStyle}>Quarterly</div>
      <div style={panelStyle}>Yearly</div>
    </Stack>
  ),
});
