import { Button, Card, TextInput } from 'frey-ui';
import preview from '../../../.storybook/preview';

type CardStoryProps = Record<never, never>;

/** Group related information and actions into a distinct surface. */
const meta = preview.type<{ args: CardStoryProps }>().meta({
  component: Card,
  parameters: {
    layout: 'centered',
  },
  argTypes: {},
});

/** Use a card when a section needs a heading, body, and supporting actions. */
export const basic = meta.story({
  render: () => (
    <Card style={{ width: 350 }}>
      <Card.Header>
        <Card.Title>Create project</Card.Title>
      </Card.Header>
      <Card.Content>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <TextInput
            label='Project name'
            placeholder='Enter your project name'
          />
        </div>
      </Card.Content>
      <Card.Footer style={{ justifyContent: 'space-between' }}>
        <Button variant='secondary'>Cancel</Button>
        <Button>Deploy</Button>
      </Card.Footer>
    </Card>
  ),
});

/** Use only the content area when the surrounding page already provides the heading. */
export const content_only = meta.story({
  render: () => (
    <Card style={{ width: 350 }}>
      <Card.Content>
        <p style={{ margin: 0, color: 'var(--frey-color-text-muted)' }}>
          This card only has content. It does not have a header or footer.
        </p>
      </Card.Content>
    </Card>
  ),
});
