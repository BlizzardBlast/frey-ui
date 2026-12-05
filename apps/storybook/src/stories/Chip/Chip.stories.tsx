import type { ChipElement, Variant } from 'frey-ui';
import { Chip } from 'frey-ui';
import type React from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';
import preview from '../../../.storybook/preview';

type ChipStoryProps = {
  label: string;
  variant?: Variant;
  as?: ChipElement;
  href?: string;
  onClick?: React.MouseEventHandler<HTMLElement>;
};

/** Display a compact label or offer a short action or link in a dense layout. */
const meta = preview.type<{ args: ChipStoryProps }>().meta({
  component: Chip,
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    label: {
      control: {
        type: 'text',
      },
      description: 'The text to display in the chip',
      table: {
        type: {
          summary: 'string',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    onClick: {
      description: 'The event handler for the click event',
      action: 'clicked',
      table: {
        type: {
          summary: 'MouseEventHandler<HTMLElement>',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    as: {
      description: 'The HTML element to render for the chip',
      table: {
        type: {
          summary: "'button' | 'div' | 'span' | 'a'",
        },
        defaultValue: {
          summary: "'span' (or 'button' when onClick is set)",
        },
      },
      control: {
        type: 'select',
      },
      options: ['button', 'div', 'span', 'a'],
    },
    href: {
      description: 'URL when rendering as an anchor chip',
      control: {
        type: 'text',
      },
      table: {
        type: {
          summary: 'string',
        },
        defaultValue: {
          summary: 'None',
        },
      },
    },
    variant: {
      description: 'The variant of the chip',
      table: {
        type: {
          summary: 'default | outlined',
        },
        defaultValue: {
          summary: "'default'",
        },
      },
      control: {
        type: 'select',
      },
      options: ['default', 'outlined'],
    },
  },
});

/** Compare the visual treatments for a static label. */
export const basic_chip = meta.story({
  args: {
    label: 'Chip',
    onClick: undefined,
  },
  render: (args) => (
    <div className='flex gap-4'>
      <Chip {...args} variant={'default'} />
      <Chip {...args} variant={'outlined'} />
    </div>
  ),
});

/** Offer a compact button inside a row of tags or actions. */
export const clickable_chip = meta.story({
  args: {
    label: 'Chip',
    onClick: fn(),
    as: 'button',
  },
  render: (args) => (
    <div className='flex gap-4'>
      <Chip {...args} variant={'default'} />
      <Chip {...args} variant={'outlined'} />
    </div>
  ),
  play: async ({ canvas, args, userEvent }) => {
    const chips = canvas.getAllByRole('button', { name: 'Chip' });
    await expect(chips).toHaveLength(2);
    const [filled, outlined] = chips;
    await userEvent.click(filled);
    await expect(args.onClick).toHaveBeenCalledTimes(1);
    await userEvent.click(outlined);
    await expect(args.onClick).toHaveBeenCalledTimes(2);
  },
});

/** Use a native link for a chip that navigates to more information. */
export const link_chip = meta.story({
  args: {
    label: 'Read docs',
    as: 'a',
    href: 'https://storybook.js.org',
    variant: 'outlined',
  },
  render: (args) => <Chip {...args} />,
});

/** Verify that activating a chip invokes its action once. */
export const interactive_flow = meta.story({
  args: {
    label: 'Click me',
    onClick: fn(),
  },
  render: (args) => <Chip {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const chip = canvas.getByRole('button', { name: 'Click me' });

    await userEvent.click(chip);

    expect(args.onClick).toHaveBeenCalledTimes(1);
  },
});

/** Verify keyboard activation for a chip rendered as a non-native element. */
export const keyboard_navigation = meta.story({
  args: {
    label: 'Keyboard chip',
    as: 'div',
    onClick: fn(),
  },
  render: (args) => <Chip {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const chip = canvas.getByRole('button', { name: 'Keyboard chip' });

    expect(chip).toHaveAttribute('tabindex', '0');

    chip.focus();
    await userEvent.keyboard('{Enter}');

    expect(args.onClick).toHaveBeenCalledTimes(1);
  },
});
