import { Badge, type BadgeProps } from 'frey-ui';
import preview from '../../../.storybook/preview';

type BadgeStoryProps = Pick<BadgeProps, 'tone' | 'variant' | 'size'>;

/** Add a short, non-interactive label to describe the state or category of nearby content. */
const meta = preview.type<{ args: BadgeStoryProps }>().meta({
  component: Badge,
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    tone: {
      control: { type: 'select' },
      options: ['neutral', 'info', 'success', 'warning', 'error'],
      description: 'Semantic tone applied to the badge',
      table: {
        type: {
          summary: "'neutral' | 'info' | 'success' | 'warning' | 'error'",
        },
        defaultValue: {
          summary: "'neutral'",
        },
      },
    },
    variant: {
      control: { type: 'select' },
      options: ['subtle', 'solid'],
      description: 'Visual treatment of the badge',
      table: {
        type: {
          summary: "'subtle' | 'solid'",
        },
        defaultValue: {
          summary: "'subtle'",
        },
      },
    },
    size: {
      control: { type: 'select' },
      options: ['sm', 'md'],
      description: 'Badge size variant',
      table: {
        type: {
          summary: "'sm' | 'md'",
        },
        defaultValue: {
          summary: "'md'",
        },
      },
    },
  },
});

/** Label a state in a compact space such as a table cell. */
export const basic = meta.story({
  args: {
    tone: 'success',
    variant: 'subtle',
    size: 'md',
  },
  render: (args) => <Badge {...args}>Active</Badge>,
});

/** Compare tones before assigning them to product states. */
export const all_tones = meta.story({
  render: () => (
    <div className='flex flex-wrap gap-3'>
      <Badge tone='neutral'>Neutral</Badge>
      <Badge tone='info'>Info</Badge>
      <Badge tone='success'>Success</Badge>
      <Badge tone='warning'>Warning</Badge>
      <Badge tone='error'>Error</Badge>
    </div>
  ),
});

/** Choose subtle emphasis for common labels and solid emphasis for labels that need more attention. */
export const subtle_vs_solid = meta.story({
  render: () => (
    <div className='flex flex-col gap-3'>
      <div className='flex gap-3'>
        <Badge tone='info' variant='subtle'>
          Subtle info
        </Badge>
        <Badge tone='warning' variant='subtle'>
          Subtle warning
        </Badge>
      </div>
      <div className='flex gap-3'>
        <Badge tone='info' variant='solid'>
          Solid info
        </Badge>
        <Badge tone='warning' variant='solid'>
          Solid warning
        </Badge>
      </div>
    </div>
  ),
});
