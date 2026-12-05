import { Breadcrumbs, type BreadcrumbsProps } from 'frey-ui';
import preview from '../../../.storybook/preview';

type BreadcrumbsStoryProps = Pick<BreadcrumbsProps, 'separator' | 'ariaLabel'>;

/** Show a page's place in a hierarchy and let readers return to parent pages. */
const meta = preview.type<{ args: BreadcrumbsStoryProps }>().meta({
  component: Breadcrumbs,
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    separator: {
      control: { type: 'text' },
      description: 'Separator string shown between breadcrumb items',
      table: {
        type: {
          summary: 'string',
        },
        defaultValue: {
          summary: "'/'",
        },
      },
    },
    ariaLabel: {
      control: { type: 'text' },
      description: 'Accessible label for the breadcrumb navigation',
      table: {
        type: {
          summary: 'string',
        },
        defaultValue: {
          summary: "'Breadcrumb'",
        },
      },
    },
  },
});

/** Provide links back to parent sections from a detail view. */
export const basic = meta.story({
  render: () => (
    <Breadcrumbs>
      <Breadcrumbs.List>
        <Breadcrumbs.Item>
          <Breadcrumbs.Link href='/'>Home</Breadcrumbs.Link>
        </Breadcrumbs.Item>
        <Breadcrumbs.Item>
          <Breadcrumbs.Link href='/projects'>Projects</Breadcrumbs.Link>
        </Breadcrumbs.Item>
        <Breadcrumbs.Item>
          <Breadcrumbs.Current>Frey UI</Breadcrumbs.Current>
        </Breadcrumbs.Item>
      </Breadcrumbs.List>
    </Breadcrumbs>
  ),
});

/** Match the separator used elsewhere in a navigation system. */
export const custom_separator = meta.story({
  render: () => (
    <Breadcrumbs separator='>'>
      <Breadcrumbs.List>
        <Breadcrumbs.Item>
          <Breadcrumbs.Link href='/'>Dashboard</Breadcrumbs.Link>
        </Breadcrumbs.Item>
        <Breadcrumbs.Item>
          <Breadcrumbs.Link href='/teams'>Teams</Breadcrumbs.Link>
        </Breadcrumbs.Item>
        <Breadcrumbs.Item>
          <Breadcrumbs.Current>Platform</Breadcrumbs.Current>
        </Breadcrumbs.Item>
      </Breadcrumbs.List>
    </Breadcrumbs>
  ),
});
